const bcrypt = require('bcrypt');

const db = require('../models');
const AppError = require('../utils/appError');
const { buatIdBerikutnya } = require('../utils/idGenerator');
const { KONFIGURASI_ANGGOTA, petakanPeranPublik } = require('../utils/peran');
const {
  namaHariWIB,
  tanggalHariIniWIB,
  batasDuaBelasBulanLaluWIB,
  parseWaktuWIB
} = require('../utils/waktu');
const {
  DAFTAR_HARI,
  ambilTeks,
  wajibIsi,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  validasiIdTele,
  validasiStatus,
  validasiAtauLempar,
  buatPolaLike
} = require('../utils/validasi');

const {
  Person,
  PeriodeAkademik,
  Penugasan,
  PengambilanHarian,
  Perangkat,
  LogBroadcast,
  sequelize,
  Sequelize: { Op, literal }
} = db;

const PERAN_PENERIMA = ['Asisten Dosen', 'Instruktur'];

const lemparKonflikUnik = (err, petaPesan) => {
  if (err && err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors?.[0]?.path || '';
    throw new AppError(409, 'Data sudah digunakan', petaPesan(field));
  }
  throw err;
};

const cekKolomUnik = async (where, kecualikanPersonId = null) => {
  const kondisi = kecualikanPersonId
    ? { ...where, person_id: { [Op.ne]: kecualikanPersonId } }
    : where;
  return Boolean(await Person.findOne({ where: kondisi, attributes: ['person_id'] }));
};

const ambilPeriodeAktif = () => PeriodeAkademik.findOne({
  order: [
    ['tahun_ajaran', 'DESC'],
    [literal("CASE WHEN semester = 'Genap' THEN 0 ELSE 1 END"), 'ASC']
  ]
});

const daftarAdmin = async (qInput) => {
  const q = ambilTeks(qInput);
  const where = { jenis_personel: 'Admin' };
  if (q) {
    const pola = buatPolaLike(q);
    where[Op.or] = [
      { uname: { [Op.iLike]: pola } },
      { nama: { [Op.iLike]: pola } },
      { no_tlpn: { [Op.iLike]: pola } }
    ];
  }

  return Person.findAll({
    where,
    attributes: [
      'person_id',
      'uname',
      ['nama', 'nama_admin'],
      'no_tlpn',
      'alamat',
      ['jenis_personel', 'peran']
    ],
    order: [['nama', 'ASC']],
    raw: true
  });
};

const detailAdmin = async (unameInput) => {
  const admin = await Person.findOne({
    where: { uname: ambilTeks(unameInput), jenis_personel: 'Admin' },
    attributes: [
      'person_id',
      'uname',
      ['nama', 'nama_admin'],
      'no_tlpn',
      'alamat',
      ['jenis_personel', 'peran']
    ],
    raw: true
  });
  if (!admin) {
    throw new AppError(404, 'Admin tidak ditemukan');
  }
  return admin;
};

const tambahAdmin = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const password = typeof tubuh.password === 'string' ? tubuh.password : '';
  const namaAdmin = ambilTeks(tubuh.nama_admin);
  const noTlpn = ambilTeks(tubuh.no_tlpn);
  const alamat = ambilTeks(tubuh.alamat);

  validasiAtauLempar({
    uname: validasiUname(uname),
    password: validasiPassword(password),
    nama_admin: validasiNama(namaAdmin, 'Nama admin'),
    no_tlpn: validasiNoTlpn(noTlpn),
    alamat: validasiAlamat(alamat)
  });

  const [unameAda, teleponAda] = await Promise.all([
    cekKolomUnik({ uname }),
    cekKolomUnik({ no_tlpn: noTlpn })
  ]);

  const kesalahanDuplikat = {};
  if (unameAda) kesalahanDuplikat.uname = 'Uname sudah digunakan';
  if (teleponAda) kesalahanDuplikat.no_tlpn = 'Nomor telepon sudah digunakan';
  if (Object.keys(kesalahanDuplikat).length > 0) {
    throw new AppError(409, 'Data sudah digunakan', kesalahanDuplikat);
  }

  const hashPassword = await bcrypt.hash(password, 10);
  let personId;

  try {
    await sequelize.transaction(async (transaction) => {
      personId = await buatIdBerikutnya(Person, 'person_id', 'PS-', transaction);
      await Person.create({
        person_id: personId,
        uname,
        pass: hashPassword,
        nama: namaAdmin,
        jenis_personel: 'Admin',
        no_tlpn: noTlpn,
        alamat,
        id_tele: null,
        status: 'Aktif'
      }, { transaction });
    });
  } catch (err) {
    lemparKonflikUnik(err, (field) => (
      field === 'no_tlpn'
        ? { no_tlpn: 'Nomor telepon sudah digunakan' }
        : { uname: 'Uname sudah digunakan' }
    ));
  }

  return {
    person_id: personId,
    uname,
    nama_admin: namaAdmin,
    no_tlpn: noTlpn,
    alamat,
    peran: 'Admin'
  };
};

const ubahAdmin = async (unameInput, tubuh = {}) => {
  const adminAda = await Person.findOne({
    where: { uname: ambilTeks(unameInput), jenis_personel: 'Admin' }
  });
  if (!adminAda) {
    throw new AppError(404, 'Admin tidak ditemukan');
  }

  const namaAdmin = ambilTeks(tubuh.nama_admin);
  const noTlpn = ambilTeks(tubuh.no_tlpn);
  const alamat = ambilTeks(tubuh.alamat);

  validasiAtauLempar({
    nama_admin: validasiNama(namaAdmin, 'Nama admin'),
    no_tlpn: validasiNoTlpn(noTlpn),
    alamat: validasiAlamat(alamat)
  });

  if (noTlpn !== adminAda.no_tlpn && await cekKolomUnik({ no_tlpn: noTlpn }, adminAda.person_id)) {
    throw new AppError(409, 'Data sudah digunakan', {
      no_tlpn: 'Nomor telepon sudah digunakan'
    });
  }

  try {
    await adminAda.update({ nama: namaAdmin, no_tlpn: noTlpn, alamat });
  } catch (err) {
    lemparKonflikUnik(err, () => ({ no_tlpn: 'Nomor telepon sudah digunakan' }));
  }

  return {
    person_id: adminAda.person_id,
    uname: adminAda.uname,
    nama_admin: namaAdmin,
    no_tlpn: noTlpn,
    alamat,
    peran: 'Admin'
  };
};

const hapusAdmin = async (unameInput) => {
  const unameParam = ambilTeks(unameInput);

  await sequelize.transaction(async (transaction) => {
    const adminAda = await Person.findOne({
      where: { uname: unameParam, jenis_personel: 'Admin' },
      transaction
    });
    if (!adminAda) {
      throw new AppError(404, 'Admin tidak ditemukan');
    }

    const batas12 = parseWaktuWIB(batasDuaBelasBulanLaluWIB());
    const adaLogBaru = await LogBroadcast.findOne({
      where: { person_id: adminAda.person_id, waktu_kirim: { [Op.gt]: batas12 } },
      attributes: ['id_log'],
      transaction
    });

    if (adaLogBaru) {
      throw new AppError(
        422,
        'Akun masih memiliki data transaksi berusia kurang dari 12 bulan dan tidak dapat dihapus'
      );
    }

    await Perangkat.destroy({ where: { person_id: adminAda.person_id }, transaction });
    await LogBroadcast.destroy({ where: { person_id: adminAda.person_id }, transaction });
    await adminAda.destroy({ transaction });
  });
};

const daftarAnggota = async (jenis, qInput) => {
  const { peranDb } = KONFIGURASI_ANGGOTA[jenis];
  const q = ambilTeks(qInput);
  const where = { jenis_personel: peranDb };
  if (q) {
    const pola = buatPolaLike(q);
    where[Op.or] = [
      { uname: { [Op.iLike]: pola } },
      { nama: { [Op.iLike]: pola } },
      { id_tele: { [Op.iLike]: pola } }
    ];
  }

  return Person.findAll({
    where,
    attributes: ['person_id', 'uname', 'nama', 'id_tele', 'status'],
    order: [['nama', 'ASC']],
    raw: true
  });
};

const detailAnggota = async (jenis, unameInput) => {
  const { peranDb, label } = KONFIGURASI_ANGGOTA[jenis];
  const anggota = await Person.findOne({
    where: { uname: ambilTeks(unameInput), jenis_personel: peranDb },
    attributes: ['person_id', 'uname', 'nama', 'id_tele', 'status'],
    raw: true
  });
  if (!anggota) {
    throw new AppError(404, `${label} tidak ditemukan`);
  }
  return anggota;
};

const tambahAnggota = async (jenis, tubuh = {}) => {
  const { peranDb } = KONFIGURASI_ANGGOTA[jenis];
  const uname = ambilTeks(tubuh.uname);
  const password = typeof tubuh.password === 'string' ? tubuh.password : '';
  const nama = ambilTeks(tubuh.nama);
  const idTele = ambilTeks(tubuh.id_tele);

  validasiAtauLempar({
    uname: validasiUname(uname),
    password: validasiPassword(password),
    nama: validasiNama(nama),
    id_tele: validasiIdTele(idTele)
  });

  const [unameAda, teleAda] = await Promise.all([
    cekKolomUnik({ uname }),
    cekKolomUnik({ id_tele: idTele })
  ]);

  const kesalahanDuplikat = {};
  if (unameAda) kesalahanDuplikat.uname = 'Uname sudah digunakan';
  if (teleAda) kesalahanDuplikat.id_tele = 'ID Telegram sudah digunakan';
  if (Object.keys(kesalahanDuplikat).length > 0) {
    throw new AppError(409, 'Data sudah digunakan', kesalahanDuplikat);
  }

  const hashPassword = await bcrypt.hash(password, 10);
  let personId;

  try {
    await sequelize.transaction(async (transaction) => {
      personId = await buatIdBerikutnya(Person, 'person_id', 'PS-', transaction);
      await Person.create({
        person_id: personId,
        uname,
        pass: hashPassword,
        nama,
        jenis_personel: peranDb,
        no_tlpn: null,
        alamat: null,
        id_tele: idTele,
        status: 'Aktif'
      }, { transaction });
    });
  } catch (err) {
    lemparKonflikUnik(err, (field) => (
      field === 'id_tele'
        ? { id_tele: 'ID Telegram sudah digunakan' }
        : { uname: 'Uname sudah digunakan' }
    ));
  }

  return {
    person_id: personId,
    uname,
    nama,
    id_tele: idTele,
    status: 'Aktif'
  };
};

const ubahAnggota = async (jenis, unameInput, tubuh = {}) => {
  const { peranDb, label } = KONFIGURASI_ANGGOTA[jenis];
  const anggotaAda = await Person.findOne({
    where: { uname: ambilTeks(unameInput), jenis_personel: peranDb }
  });
  if (!anggotaAda) {
    throw new AppError(404, `${label} tidak ditemukan`);
  }

  const nama = ambilTeks(tubuh.nama);
  const idTele = ambilTeks(tubuh.id_tele);
  const statusInput =
    tubuh.status !== undefined && tubuh.status !== null
      ? ambilTeks(tubuh.status)
      : '';

  validasiAtauLempar({
    nama: validasiNama(nama),
    id_tele: validasiIdTele(idTele),
    status:
      tubuh.status !== undefined && tubuh.status !== null && statusInput === ''
        ? 'Status harus bernilai Aktif atau Nonaktif'
        : validasiStatus(statusInput)
  });

  const statusFinal = statusInput || anggotaAda.status;
  if (idTele !== anggotaAda.id_tele && await cekKolomUnik({ id_tele: idTele }, anggotaAda.person_id)) {
    throw new AppError(409, 'Data sudah digunakan', {
      id_tele: 'ID Telegram sudah digunakan'
    });
  }

  try {
    await anggotaAda.update({ nama, id_tele: idTele, status: statusFinal });
  } catch (err) {
    lemparKonflikUnik(err, () => ({ id_tele: 'ID Telegram sudah digunakan' }));
  }

  return {
    person_id: anggotaAda.person_id,
    uname: anggotaAda.uname,
    nama,
    id_tele: idTele,
    status: statusFinal
  };
};

const hapusAnggota = async (jenis, unameInput) => {
  const { peranDb, label } = KONFIGURASI_ANGGOTA[jenis];
  const unameParam = ambilTeks(unameInput);

  await sequelize.transaction(async (transaction) => {
    const anggotaAda = await Person.findOne({
      where: { uname: unameParam, jenis_personel: peranDb },
      transaction
    });
    if (!anggotaAda) {
      throw new AppError(404, `${label} tidak ditemukan`);
    }

    const personId = anggotaAda.person_id;
    const batas12Str = batasDuaBelasBulanLaluWIB();
    const batas12 = parseWaktuWIB(batas12Str);
    const batasTanggal12 = batas12Str.slice(0, 10);

    const [jumlahPeriode, adaPenugasanBaru, adaPengambilanBaru, adaLogBaru] = await Promise.all([
      Penugasan.count({
        distinct: true,
        col: 'periode_id',
        where: { person_id: personId },
        transaction
      }),
      Penugasan.findOne({
        where: { person_id: personId, created_at: { [Op.gt]: batas12 } },
        attributes: ['penugasan_id'],
        transaction
      }),
      PengambilanHarian.findOne({
        where: { person_id: personId, tanggal: { [Op.gt]: batasTanggal12 } },
        attributes: ['pengambilan_id'],
        transaction
      }),
      LogBroadcast.findOne({
        where: { person_id: personId, waktu_kirim: { [Op.gt]: batas12 } },
        attributes: ['id_log'],
        transaction
      })
    ]);

    if (jumlahPeriode >= 2) {
      throw new AppError(
        422,
        'Data penerima sudah memiliki riwayat 2 semester atau lebih dan tidak dapat dihapus'
      );
    }

    if (adaPenugasanBaru || adaPengambilanBaru || adaLogBaru) {
      throw new AppError(
        422,
        'Akun masih memiliki data transaksi berusia kurang dari 12 bulan dan tidak dapat dihapus'
      );
    }

    await PengambilanHarian.destroy({ where: { person_id: personId }, transaction });
    await Penugasan.destroy({ where: { person_id: personId }, transaction });
    await Perangkat.destroy({ where: { person_id: personId }, transaction });
    await LogBroadcast.destroy({ where: { person_id: personId }, transaction });
    await anggotaAda.destroy({ transaction });
  });
};

const resetPasswordAnggota = async (jenis, unameInput, tubuh = {}) => {
  const { peranDb, label } = KONFIGURASI_ANGGOTA[jenis];
  const anggotaAda = await Person.findOne({
    where: { uname: ambilTeks(unameInput), jenis_personel: peranDb }
  });
  if (!anggotaAda) {
    throw new AppError(404, `${label} tidak ditemukan`);
  }

  const passwordBaru = typeof tubuh.password_baru === 'string' ? tubuh.password_baru : '';
  validasiAtauLempar({
    password_baru: validasiPassword(passwordBaru, 'Password baru')
  });

  await anggotaAda.update({ pass: await bcrypt.hash(passwordBaru, 10) });
};

const informasiSaya = async (uname) => {
  const hariIni = namaHariWIB();
  const tanggalHariIni = tanggalHariIniWIB();

  const [profil, periodeAktif] = await Promise.all([
    Person.findOne({
      where: { uname, jenis_personel: { [Op.in]: PERAN_PENERIMA } },
      attributes: ['person_id', 'uname', 'nama', 'id_tele', 'jenis_personel', 'status']
    }),
    ambilPeriodeAktif()
  ]);

  if (!profil || profil.status !== 'Aktif') {
    throw new AppError(404, 'Akun tidak ditemukan');
  }

  const [barisHari, sudahAmbil] = await Promise.all([
    periodeAktif
      ? Penugasan.findAll({
          where: { person_id: profil.person_id, periode_id: periodeAktif.periode_id },
          attributes: ['hari'],
          group: ['hari'],
          raw: true
        })
      : Promise.resolve([]),
    PengambilanHarian.findOne({
      where: { person_id: profil.person_id, tanggal: tanggalHariIni },
      attributes: ['pengambilan_id']
    })
  ]);

  const daftarHari = barisHari
    .map((item) => item.hari)
    .sort((a, b) => DAFTAR_HARI.indexOf(a) - DAFTAR_HARI.indexOf(b));

  return {
    person_id: profil.person_id,
    uname: profil.uname,
    nama: profil.nama,
    jenis: petakanPeranPublik(profil.jenis_personel),
    id_tele: profil.id_tele,
    hari: daftarHari,
    hari_ini: hariIni,
    berjadwal_hari_ini: daftarHari.includes(hariIni),
    sudah_mengambil: Boolean(sudahAmbil)
  };
};

const gantiPasswordSaya = async (uname, tubuh = {}) => {
  const passwordLama = typeof tubuh.password_lama === 'string' ? tubuh.password_lama : '';
  const passwordBaru = typeof tubuh.password_baru === 'string' ? tubuh.password_baru : '';

  validasiAtauLempar({
    password_lama: wajibIsi(passwordLama, 'Password lama'),
    password_baru: validasiPassword(passwordBaru, 'Password baru')
  });

  const akun = await Person.findOne({ where: { uname }, attributes: ['person_id', 'pass'] });
  if (!akun) {
    throw new AppError(404, 'Akun tidak ditemukan');
  }

  if (!(await bcrypt.compare(passwordLama, akun.pass))) {
    throw new AppError(400, 'Data tidak valid', {
      password_lama: 'Password lama salah'
    });
  }

  await akun.update({ pass: await bcrypt.hash(passwordBaru, 10) });
};

module.exports = {
  daftarAdmin,
  detailAdmin,
  tambahAdmin,
  ubahAdmin,
  hapusAdmin,
  daftarAnggota,
  detailAnggota,
  tambahAnggota,
  ubahAnggota,
  hapusAnggota,
  resetPasswordAnggota,
  informasiSaya,
  gantiPasswordSaya
};
