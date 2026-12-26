const db = require('../models');
const AppError = require('../utils/appError');
const { buatIdBerikutnya } = require('../utils/idGenerator');
const { petakanPeranPublik } = require('../utils/peran');
const {
  namaHariWIB,
  waktuSekarangWIB,
  parseWaktuWIB,
  keStringWIB,
  sudahBerusiaDuaBelasBulan
} = require('../utils/waktu');
const {
  DAFTAR_HARI,
  ambilTeks,
  validasiUname,
  validasiHari,
  validasiKodeMk,
  validasiPeriodeId,
  validasiSemester,
  validasiTahunAjaran,
  validasiAtauLempar,
  buatPolaLike
} = require('../utils/validasi');

const {
  Person,
  Matakuliah,
  PeriodeAkademik,
  Penugasan,
  sequelize,
  Sequelize: { Op, literal }
} = db;

const PERAN_PENERIMA = ['Asisten Dosen', 'Instruktur'];

const formatBarisJadwal = (baris) => ({
  penugasan_id: baris.penugasan_id,
  person_id: baris.person_id,
  uname: baris.person.uname,
  nama: baris.person.nama,
  jenis: petakanPeranPublik(baris.person.jenis_personel),
  kode_mk: baris.kode_mk,
  nama_matakuliah: baris.matakuliah.nama_matakuliah,
  hari: baris.hari,
  periode_id: baris.periode_id,
  tahun_ajaran: baris.periode.tahun_ajaran,
  semester: baris.periode.semester,
  created_at: keStringWIB(baris.created_at)
});

const includeJadwal = (wherePerson) => [
  {
    model: Person,
    as: 'person',
    attributes: ['uname', 'nama', 'jenis_personel'],
    ...(wherePerson ? { where: wherePerson } : {})
  },
  { model: Matakuliah, as: 'matakuliah', attributes: ['nama_matakuliah'] },
  { model: PeriodeAkademik, as: 'periode', attributes: ['tahun_ajaran', 'semester'] }
];

const ambilPeriodeAktif = (transaction) => PeriodeAkademik.findOne({
  order: [
    ['tahun_ajaran', 'DESC'],
    [literal("CASE WHEN semester = 'Genap' THEN 0 ELSE 1 END"), 'ASC']
  ],
  transaction
});

const cariPeriode = (transaction, { periodeId, semester, tahunAjaran }) => {
  if (periodeId) {
    return PeriodeAkademik.findByPk(periodeId, { transaction });
  }
  if (semester && tahunAjaran) {
    return PeriodeAkademik.findOne({
      where: { semester, tahun_ajaran: tahunAjaran },
      transaction
    });
  }
  return ambilPeriodeAktif(transaction);
};

const cekDuplikatJadwal = async (
  { personId, kodeMk, hari, periodeId, kecualikanPenugasanId = null },
  transaction
) => {
  const where = {
    person_id: personId,
    kode_mk: kodeMk,
    hari,
    periode_id: periodeId
  };
  if (kecualikanPenugasanId) {
    where.penugasan_id = { [Op.ne]: kecualikanPenugasanId };
  }
  return Boolean(await Penugasan.findOne({ where, attributes: ['penugasan_id'], transaction }));
};

const daftarJadwal = async (query = {}) => {
  const q = ambilTeks(query.q);
  const unameParam = ambilTeks(query.uname);
  const periodeIdParam = ambilTeks(query.periode_id);

  validasiAtauLempar({
    uname: unameParam ? validasiUname(unameParam) : null,
    periode_id: validasiPeriodeId(periodeIdParam)
  });

  let periodeIdTarget = periodeIdParam;
  if (!periodeIdTarget) {
    const periodeAktif = await ambilPeriodeAktif();
    if (!periodeAktif) return [];
    periodeIdTarget = periodeAktif.periode_id;
  }

  const where = { periode_id: periodeIdTarget };
  const wherePerson = unameParam ? { uname: unameParam } : undefined;

  if (q) {
    const pola = buatPolaLike(q);
    where[Op.or] = [
      { kode_mk: { [Op.iLike]: pola } },
      { '$person.uname$': { [Op.iLike]: pola } },
      { '$person.nama$': { [Op.iLike]: pola } },
      { '$matakuliah.nama_matakuliah$': { [Op.iLike]: pola } },
      literal(`"Penugasan"."hari"::text ILIKE ${sequelize.escape(pola)}`)
    ];
  }

  const daftar = await Penugasan.findAll({
    where,
    include: includeJadwal(wherePerson)
  });

  return daftar
    .map(formatBarisJadwal)
    .sort((a, b) => (
      DAFTAR_HARI.indexOf(a.hari) - DAFTAR_HARI.indexOf(b.hari) ||
      a.nama.localeCompare(b.nama) ||
      a.kode_mk.localeCompare(b.kode_mk)
    ));
};

const detailJadwal = async (penugasanIdInput) => {
  const baris = await Penugasan.findByPk(ambilTeks(penugasanIdInput), {
    include: includeJadwal()
  });
  if (!baris) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }
  return formatBarisJadwal(baris);
};

const tambahJadwal = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const hari = ambilTeks(tubuh.hari);
  const kodeMk = ambilTeks(tubuh.kode_mk);
  const periodeIdInput = ambilTeks(tubuh.periode_id);
  const semesterInput = ambilTeks(tubuh.semester);
  const tahunAjaranInput = ambilTeks(tubuh.tahun_ajaran);

  const petaKesalahan = {
    uname: validasiUname(uname),
    hari: validasiHari(hari),
    kode_mk: validasiKodeMk(kodeMk),
    periode_id: validasiPeriodeId(periodeIdInput),
    semester: validasiSemester(semesterInput),
    tahun_ajaran: validasiTahunAjaran(tahunAjaranInput)
  };

  if (!periodeIdInput && (semesterInput || tahunAjaranInput)) {
    if (!semesterInput && !petaKesalahan.semester) {
      petaKesalahan.semester = 'Semester wajib diisi bersama tahun ajaran';
    }
    if (!tahunAjaranInput && !petaKesalahan.tahun_ajaran) {
      petaKesalahan.tahun_ajaran = 'Tahun ajaran wajib diisi bersama semester';
    }
  }

  validasiAtauLempar(petaKesalahan);

  const [anggota, matakuliah] = await Promise.all([
    Person.findOne({
      where: { uname, jenis_personel: { [Op.in]: PERAN_PENERIMA } },
      attributes: ['person_id', 'uname', 'nama', 'jenis_personel', 'status']
    }),
    Matakuliah.findByPk(kodeMk)
  ]);

  if (!anggota) {
    throw new AppError(400, 'Data tidak valid', {
      uname: 'Uname bukan Asisten atau Instruktur yang terdaftar'
    });
  }
  if (anggota.status !== 'Aktif') {
    throw new AppError(400, 'Data tidak valid', {
      uname: 'Akun Asisten atau Instruktur tidak aktif'
    });
  }
  if (!matakuliah) {
    throw new AppError(400, 'Data tidak valid', {
      kode_mk: 'Mata kuliah tidak ditemukan'
    });
  }

  let penugasanId;
  let periode;
  const createdAtStr = waktuSekarangWIB();

  try {
    await sequelize.transaction(async (transaction) => {
      periode = await cariPeriode(transaction, {
        periodeId: periodeIdInput,
        semester: semesterInput,
        tahunAjaran: tahunAjaranInput
      });

      if (!periode) {
        const kesalahanPeriode = periodeIdInput
          ? { periode_id: 'Periode akademik tidak ditemukan' }
          : semesterInput && tahunAjaranInput
            ? {
                semester: 'Periode akademik untuk semester dan tahun ajaran tersebut tidak ditemukan',
                tahun_ajaran: 'Periode akademik untuk semester dan tahun ajaran tersebut tidak ditemukan'
              }
            : { periode_id: 'Periode akademik aktif belum tersedia' };

        throw new AppError(400, 'Data tidak valid', kesalahanPeriode);
      }

      const duplikat = await cekDuplikatJadwal(
        { personId: anggota.person_id, kodeMk: matakuliah.kode_mk, hari, periodeId: periode.periode_id },
        transaction
      );
      if (duplikat) {
        throw new AppError(409, 'Jadwal sudah ada', {
          hari: 'Jadwal untuk mata kuliah dan hari tersebut sudah ada'
        });
      }

      penugasanId = await buatIdBerikutnya(Penugasan, 'penugasan_id', 'PN-', transaction);

      await Penugasan.create({
        penugasan_id: penugasanId,
        person_id: anggota.person_id,
        kode_mk: matakuliah.kode_mk,
        periode_id: periode.periode_id,
        hari,
        created_at: parseWaktuWIB(createdAtStr)
      }, { transaction });
    });
  } catch (err) {
    if (err && err.name === 'SequelizeUniqueConstraintError') {
      throw new AppError(409, 'Jadwal sudah ada', {
        hari: 'Jadwal untuk mata kuliah dan hari tersebut sudah ada'
      });
    }
    throw err;
  }

  return {
    penugasan_id: penugasanId,
    person_id: anggota.person_id,
    uname: anggota.uname,
    nama: anggota.nama,
    jenis: petakanPeranPublik(anggota.jenis_personel),
    kode_mk: matakuliah.kode_mk,
    nama_matakuliah: matakuliah.nama_matakuliah,
    hari,
    periode_id: periode.periode_id,
    tahun_ajaran: periode.tahun_ajaran,
    semester: periode.semester,
    created_at: createdAtStr
  };
};

const ubahJadwal = async (unameInput, hariLamaInput, tubuh = {}, query = {}) => {
  const unameParam = ambilTeks(unameInput);
  const hariLamaParam = ambilTeks(hariLamaInput);
  const hariBaru = ambilTeks(tubuh.hari);
  const kodeMkFilter = ambilTeks(tubuh.kode_mk || query.kode_mk);
  const kodeMkBaru = ambilTeks(tubuh.kode_mk_baru);
  const periodeIdFilter = ambilTeks(tubuh.periode_id || query.periode_id);

  if (!DAFTAR_HARI.includes(hariLamaParam)) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  validasiAtauLempar({
    hari: validasiHari(hariBaru),
    kode_mk: kodeMkFilter ? validasiKodeMk(kodeMkFilter) : null,
    kode_mk_baru: kodeMkBaru ? validasiKodeMk(kodeMkBaru, 'Kode mata kuliah baru') : null,
    periode_id: validasiPeriodeId(periodeIdFilter)
  });

  const where = { hari: hariLamaParam };
  if (kodeMkFilter) where.kode_mk = kodeMkFilter;
  if (periodeIdFilter) where.periode_id = periodeIdFilter;

  const kandidat = await Penugasan.findAll({
    where,
    include: includeJadwal({ uname: unameParam })
  });

  kandidat.sort((a, b) => (
    b.periode.tahun_ajaran.localeCompare(a.periode.tahun_ajaran) ||
    (a.periode.semester === 'Genap' ? -1 : 1) - (b.periode.semester === 'Genap' ? -1 : 1) ||
    b.penugasan_id.localeCompare(a.penugasan_id)
  ));

  const jadwalLama = kandidat[0];
  if (!jadwalLama) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  let targetMk = {
    kode_mk: jadwalLama.kode_mk,
    nama_matakuliah: jadwalLama.matakuliah.nama_matakuliah
  };

  if (kodeMkBaru && kodeMkBaru !== jadwalLama.kode_mk) {
    const mkBaru = await Matakuliah.findByPk(kodeMkBaru);
    if (!mkBaru) {
      throw new AppError(400, 'Data tidak valid', {
        kode_mk_baru: 'Mata kuliah baru tidak ditemukan'
      });
    }
    targetMk = mkBaru;
  }

  if (hariBaru !== jadwalLama.hari || targetMk.kode_mk !== jadwalLama.kode_mk) {
    const duplikat = await cekDuplikatJadwal({
      personId: jadwalLama.person_id,
      kodeMk: targetMk.kode_mk,
      hari: hariBaru,
      periodeId: jadwalLama.periode_id,
      kecualikanPenugasanId: jadwalLama.penugasan_id
    });
    if (duplikat) {
      throw new AppError(409, 'Jadwal sudah ada', {
        hari: 'Pengguna sudah memiliki jadwal mata kuliah pada hari tersebut'
      });
    }

    try {
      await jadwalLama.update({ hari: hariBaru, kode_mk: targetMk.kode_mk });
    } catch (err) {
      if (err && err.name === 'SequelizeUniqueConstraintError') {
        throw new AppError(409, 'Jadwal sudah ada', {
          hari: 'Pengguna sudah memiliki jadwal mata kuliah pada hari tersebut'
        });
      }
      throw err;
    }
  }

  return {
    penugasan_id: jadwalLama.penugasan_id,
    person_id: jadwalLama.person_id,
    uname: jadwalLama.person.uname,
    nama: jadwalLama.person.nama,
    jenis: petakanPeranPublik(jadwalLama.person.jenis_personel),
    kode_mk: targetMk.kode_mk,
    nama_matakuliah: targetMk.nama_matakuliah,
    hari: hariBaru,
    periode_id: jadwalLama.periode_id,
    tahun_ajaran: jadwalLama.periode.tahun_ajaran,
    semester: jadwalLama.periode.semester
  };
};

const hapusJadwal = async (unameInput, hariInput, tubuh = {}, query = {}) => {
  const unameParam = ambilTeks(unameInput);
  const hariParam = ambilTeks(hariInput);
  const kodeMk = ambilTeks(query.kode_mk || tubuh.kode_mk);
  const periodeIdParam = ambilTeks(query.periode_id || tubuh.periode_id);

  if (!DAFTAR_HARI.includes(hariParam)) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  validasiAtauLempar({
    kode_mk: kodeMk ? validasiKodeMk(kodeMk) : null,
    periode_id: validasiPeriodeId(periodeIdParam)
  });

  let periodeIdTarget = periodeIdParam;
  if (!periodeIdTarget) {
    const periodeAktif = await ambilPeriodeAktif();
    periodeIdTarget = periodeAktif ? periodeAktif.periode_id : '';
  }

  const where = { hari: hariParam };
  if (kodeMk) where.kode_mk = kodeMk;
  if (periodeIdTarget) where.periode_id = periodeIdTarget;

  const daftarTarget = await Penugasan.findAll({
    where,
    attributes: ['penugasan_id', 'created_at'],
    include: [{ model: Person, as: 'person', where: { uname: unameParam }, attributes: [] }]
  });

  if (daftarTarget.length === 0) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  if (daftarTarget.some((item) => !sudahBerusiaDuaBelasBulan(item.created_at))) {
    throw new AppError(
      422,
      'Data penugasan berusia kurang dari 12 bulan tidak dapat dihapus'
    );
  }

  const terhapus = await Penugasan.destroy({
    where: { penugasan_id: { [Op.in]: daftarTarget.map((item) => item.penugasan_id) } }
  });
  if (terhapus === 0) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }
};

const ringkasanHariIni = async () => {
  const hari = namaHariWIB();
  if (hari === 'Minggu') {
    return { hari: 'Minggu', jumlah_makan_siang: 0 };
  }

  const periodeAktif = await ambilPeriodeAktif();
  if (!periodeAktif) {
    return { hari, jumlah_makan_siang: 0 };
  }

  const jumlahMakanSiang = await Penugasan.count({
    distinct: true,
    col: 'person_id',
    where: { hari, periode_id: periodeAktif.periode_id },
    include: [{ model: Person, as: 'person', where: { status: 'Aktif' }, attributes: [] }]
  });

  return { hari, jumlah_makan_siang: jumlahMakanSiang };
};

module.exports = {
  daftarJadwal,
  detailJadwal,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  ringkasanHariIni
};
