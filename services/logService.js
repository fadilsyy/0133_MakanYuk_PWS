const db = require('../models');
const AppError = require('../utils/appError');
const {
  batasBulanLaluWIB,
  batasDuaPuluhEmpatBulanLaluWIB,
  parseWaktuWIB,
  keStringWIB,
  sudahBerusiaDuaBelasBulan
} = require('../utils/waktu');
const {
  ambilTeks,
  validasiUname,
  validasiWaktuKirim,
  validasiKeterangan,
  validasiAtauLempar,
  buatPolaLike
} = require('../utils/validasi');

const {
  Person,
  LogBroadcast,
  sequelize,
  Sequelize: { Op, literal }
} = db;

const PERAN_PENERIMA = ['Asisten Dosen', 'Instruktur'];

const EKSPRESI_HARI_PG = `CASE EXTRACT(DOW FROM ("LogBroadcast"."waktu_kirim" AT TIME ZONE 'Asia/Jakarta'))
  WHEN 0 THEN 'Minggu'
  WHEN 1 THEN 'Senin'
  WHEN 2 THEN 'Selasa'
  WHEN 3 THEN 'Rabu'
  WHEN 4 THEN 'Kamis'
  WHEN 5 THEN 'Jumat'
  WHEN 6 THEN 'Sabtu'
END`;

const formatBarisLog = (baris) => ({
  id_log: baris.id_log,
  person_id: baris.person_id,
  uname: baris.person ? baris.person.uname : null,
  nama: baris.person ? baris.person.nama : null,
  waktu_kirim: keStringWIB(baris.waktu_kirim),
  keterangan: baris.keterangan
});

const parseIdPositif = (nilai) => {
  const teks = ambilTeks(nilai);
  if (!/^\d+$/.test(teks)) return null;
  const angka = Number(teks);
  return angka > 0 ? angka : null;
};

const daftarLog = async (query = {}) => {
  const { bulan } = query;
  const where = {};

  if (bulan !== undefined && bulan !== '') {
    const teksBulan = typeof bulan === 'string' ? bulan.trim() : '';
    const angkaBulan = /^\d+$/.test(teksBulan) ? Number(teksBulan) : 0;
    if (angkaBulan < 1 || angkaBulan > 24) {
      throw new AppError(400, 'Data tidak valid', {
        bulan: 'Parameter bulan harus berupa angka antara 1 sampai 24'
      });
    }

    where.waktu_kirim = { [Op.gte]: parseWaktuWIB(batasBulanLaluWIB(angkaBulan)) };
  }

  const q = ambilTeks(query.q);
  if (q) {
    const pola = buatPolaLike(q);
    where[Op.or] = [
      { '$person.uname$': { [Op.iLike]: pola } },
      { '$person.nama$': { [Op.iLike]: pola } },
      literal(`(${EKSPRESI_HARI_PG}) ILIKE ${sequelize.escape(pola)}`)
    ];
  }

  const baris = await LogBroadcast.findAll({
    where,
    include: [{ model: Person, as: 'person', attributes: ['uname', 'nama'], required: false }],
    order: [['waktu_kirim', 'DESC'], ['id_log', 'DESC']]
  });

  return baris.map(formatBarisLog);
};

const detailLog = async (idInput) => {
  const idLog = parseIdPositif(idInput);
  if (!idLog) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  const logAda = await LogBroadcast.findByPk(idLog, {
    include: [{ model: Person, as: 'person', attributes: ['uname', 'nama'], required: false }]
  });
  if (!logAda) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  return formatBarisLog(logAda);
};

const tambahLog = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const waktuKirim = ambilTeks(tubuh.waktu_kirim);
  const hasilKet = validasiKeterangan(tubuh.keterangan);

  validasiAtauLempar({
    uname: validasiUname(uname),
    waktu_kirim: validasiWaktuKirim(waktuKirim),
    keterangan: hasilKet.pesan
  });

  const anggota = await Person.findOne({
    where: { uname, jenis_personel: { [Op.in]: PERAN_PENERIMA } },
    attributes: ['person_id', 'uname', 'nama', 'status']
  });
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

  const baru = await LogBroadcast.create({
    person_id: anggota.person_id,
    waktu_kirim: parseWaktuWIB(waktuKirim),
    keterangan: hasilKet.nilai
  });

  return {
    id_log: baru.id_log,
    person_id: anggota.person_id,
    uname: anggota.uname,
    nama: anggota.nama,
    waktu_kirim: waktuKirim,
    keterangan: hasilKet.nilai
  };
};

const ubahLog = async (idInput, tubuh = {}) => {
  const idLog = parseIdPositif(idInput);
  if (!idLog) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  const logAda = await LogBroadcast.findByPk(idLog, {
    include: [{ model: Person, as: 'person', attributes: ['uname', 'nama'], required: false }]
  });
  if (!logAda) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  const hasilKet = validasiKeterangan(tubuh.keterangan);
  if (hasilKet.pesan) {
    throw new AppError(400, 'Data tidak valid', {
      keterangan: hasilKet.pesan
    });
  }

  await logAda.update({ keterangan: hasilKet.nilai });
  return formatBarisLog(logAda);
};

const hapusLog = async (idInput) => {
  const idLog = parseIdPositif(idInput);
  if (!idLog) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  const logAda = await LogBroadcast.findByPk(idLog, { attributes: ['id_log', 'waktu_kirim'] });
  if (!logAda) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  if (!sudahBerusiaDuaBelasBulan(logAda.waktu_kirim)) {
    throw new AppError(422, 'Log berusia kurang dari 12 bulan tidak dapat dihapus');
  }

  await logAda.destroy();
};

const hapusLogLamaOtomatis = async () => {
  const batasWaktu = batasDuaPuluhEmpatBulanLaluWIB();
  const jumlahTerhapus = await LogBroadcast.destroy({
    where: { waktu_kirim: { [Op.lt]: parseWaktuWIB(batasWaktu) } }
  });
  return { batasWaktu, jumlahTerhapus };
};

module.exports = {
  daftarLog,
  detailLog,
  tambahLog,
  ubahLog,
  hapusLog,
  hapusLogLamaOtomatis
};
