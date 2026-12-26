const db = require('../models');
const AppError = require('../utils/appError');
const { buatIdBerikutnya } = require('../utils/idGenerator');
const {
  ambilTeks,
  wajibIsi,
  validasiKodeMk,
  validasiNamaMatakuliah,
  validasiSemester,
  validasiTahunAjaran,
  validasiAtauLempar,
  buatPolaLike
} = require('../utils/validasi');

const {
  Matakuliah,
  PeriodeAkademik,
  Penugasan,
  PengambilanHarian,
  sequelize,
  Sequelize: { Op, literal }
} = db;

// --- Mata Kuliah ---
const daftarMatakuliah = async (qInput) => {
  const q = ambilTeks(qInput);
  const where = q
    ? {
        [Op.or]: [
          { kode_mk: { [Op.iLike]: buatPolaLike(q) } },
          { nama_matakuliah: { [Op.iLike]: buatPolaLike(q) } }
        ]
      }
    : {};

  return Matakuliah.findAll({
    where,
    attributes: ['kode_mk', 'nama_matakuliah'],
    order: [['kode_mk', 'ASC']],
    raw: true
  });
};

const detailMatakuliah = async (kodeInput) => {
  const data = await Matakuliah.findByPk(ambilTeks(kodeInput), { raw: true });
  if (!data) {
    throw new AppError(404, 'Mata kuliah tidak ditemukan');
  }
  return data;
};

const tambahMatakuliah = async (tubuh = {}) => {
  const kodeMk = ambilTeks(tubuh.kode_mk);
  const namaMatakuliah = ambilTeks(tubuh.nama_matakuliah);

  validasiAtauLempar({
    kode_mk: validasiKodeMk(kodeMk),
    nama_matakuliah: validasiNamaMatakuliah(namaMatakuliah)
  });

  if (await Matakuliah.findByPk(kodeMk, { attributes: ['kode_mk'] })) {
    throw new AppError(409, 'Data sudah digunakan', {
      kode_mk: 'Kode mata kuliah sudah digunakan'
    });
  }

  await Matakuliah.create({ kode_mk: kodeMk, nama_matakuliah: namaMatakuliah });
  return { kode_mk: kodeMk, nama_matakuliah: namaMatakuliah };
};

const ubahMatakuliah = async (kodeInput, tubuh = {}) => {
  const existing = await Matakuliah.findByPk(ambilTeks(kodeInput));
  if (!existing) {
    throw new AppError(404, 'Mata kuliah tidak ditemukan');
  }

  const namaMatakuliah = ambilTeks(tubuh.nama_matakuliah);
  validasiAtauLempar({
    nama_matakuliah: validasiNamaMatakuliah(namaMatakuliah)
  });

  await existing.update({ nama_matakuliah: namaMatakuliah });
  return { kode_mk: existing.kode_mk, nama_matakuliah: namaMatakuliah };
};

const hapusMatakuliah = async (kodeInput) => {
  const existing = await Matakuliah.findByPk(ambilTeks(kodeInput));
  if (!existing) {
    throw new AppError(404, 'Mata kuliah tidak ditemukan');
  }

  const dipakai = await Penugasan.findOne({
    where: { kode_mk: existing.kode_mk },
    attributes: ['penugasan_id']
  });
  if (dipakai) {
    throw new AppError(422, 'Mata kuliah masih digunakan pada data penugasan dan tidak dapat dihapus');
  }

  await existing.destroy();
};

// --- Periode Akademik ---
const daftarPeriode = async (qInput) => {
  const q = ambilTeks(qInput);
  const where = {};
  if (q) {
    const pola = buatPolaLike(q);
    where[Op.or] = [
      { periode_id: { [Op.iLike]: pola } },
      { tahun_ajaran: { [Op.iLike]: pola } },
      literal(`"PeriodeAkademik"."semester"::text ILIKE ${sequelize.escape(pola)}`)
    ];
  }

  return PeriodeAkademik.findAll({
    where,
    attributes: ['periode_id', 'tahun_ajaran', 'semester'],
    order: [
      ['tahun_ajaran', 'DESC'],
      [literal("CASE WHEN semester = 'Genap' THEN 0 ELSE 1 END"), 'ASC']
    ],
    raw: true
  });
};

const detailPeriode = async (idInput) => {
  const data = await PeriodeAkademik.findByPk(ambilTeks(idInput), { raw: true });
  if (!data) {
    throw new AppError(404, 'Periode akademik tidak ditemukan');
  }
  return data;
};

const validasiDataPeriode = (tubuh = {}) => {
  const tahunAjaran = ambilTeks(tubuh.tahun_ajaran);
  const semester = ambilTeks(tubuh.semester);

  validasiAtauLempar({
    tahun_ajaran: wajibIsi(tahunAjaran, 'Tahun ajaran') || validasiTahunAjaran(tahunAjaran),
    semester: wajibIsi(semester, 'Semester') || validasiSemester(semester)
  });

  return { tahunAjaran, semester };
};

const tambahPeriode = async (tubuh = {}) => {
  const { tahunAjaran, semester } = validasiDataPeriode(tubuh);

  const duplikat = await PeriodeAkademik.findOne({
    where: { tahun_ajaran: tahunAjaran, semester },
    attributes: ['periode_id']
  });
  if (duplikat) {
    throw new AppError(409, 'Data sudah digunakan', {
      tahun_ajaran: 'Periode akademik untuk tahun ajaran dan semester tersebut sudah ada'
    });
  }

  let periodeId;
  await sequelize.transaction(async (transaction) => {
    periodeId = await buatIdBerikutnya(PeriodeAkademik, 'periode_id', 'PR-', transaction);
    await PeriodeAkademik.create({
      periode_id: periodeId,
      tahun_ajaran: tahunAjaran,
      semester
    }, { transaction });
  });

  return { periode_id: periodeId, tahun_ajaran: tahunAjaran, semester };
};

const ubahPeriode = async (idInput, tubuh = {}) => {
  const existing = await PeriodeAkademik.findByPk(ambilTeks(idInput));
  if (!existing) {
    throw new AppError(404, 'Periode akademik tidak ditemukan');
  }

  const { tahunAjaran, semester } = validasiDataPeriode(tubuh);
  const duplikat = await PeriodeAkademik.findOne({
    where: {
      tahun_ajaran: tahunAjaran,
      semester,
      periode_id: { [Op.ne]: existing.periode_id }
    },
    attributes: ['periode_id']
  });
  if (duplikat) {
    throw new AppError(409, 'Data sudah digunakan', {
      tahun_ajaran: 'Periode akademik untuk tahun ajaran dan semester tersebut sudah ada'
    });
  }

  await existing.update({ tahun_ajaran: tahunAjaran, semester });
  return { periode_id: existing.periode_id, tahun_ajaran: tahunAjaran, semester };
};

const hapusPeriode = async (idInput) => {
  const existing = await PeriodeAkademik.findByPk(ambilTeks(idInput));
  if (!existing) {
    throw new AppError(404, 'Periode akademik tidak ditemukan');
  }

  const [adaPenugasan, adaPengambilan] = await Promise.all([
    Penugasan.findOne({ where: { periode_id: existing.periode_id }, attributes: ['penugasan_id'] }),
    PengambilanHarian.findOne({ where: { periode_id: existing.periode_id }, attributes: ['pengambilan_id'] })
  ]);
  if (adaPenugasan || adaPengambilan) {
    throw new AppError(422, 'Periode akademik masih digunakan pada data transaksi dan tidak dapat dihapus');
  }

  await existing.destroy();
};

module.exports = {
  daftarMatakuliah,
  detailMatakuliah,
  tambahMatakuliah,
  ubahMatakuliah,
  hapusMatakuliah,
  daftarPeriode,
  detailPeriode,
  tambahPeriode,
  ubahPeriode,
  hapusPeriode
};
