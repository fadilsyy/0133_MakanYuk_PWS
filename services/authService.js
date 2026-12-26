const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const { Person } = require('../models');
const userService = require('./userService');
const AppError = require('../utils/appError');
const { petakanPeranPublik } = require('../utils/peran');
const {
  ambilTeks,
  ambilPassword,
  wajibIsi,
  validasiAtauLempar
} = require('../utils/validasi');

const ambilProfilDariBaris = (baris) => {
  if (!baris || baris.status !== 'Aktif') {
    return null;
  }

  return {
    person_id: baris.person_id,
    uname: baris.uname,
    nama: baris.nama,
    peran: petakanPeranPublik(baris.jenis_personel)
  };
};

const buatToken = ({ uname, peran }, tipe, rahasia, masaBerlaku) => (
  jwt.sign({ uname, peran, tipe }, rahasia, { expiresIn: masaBerlaku })
);

const login = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);

  validasiAtauLempar({
    uname: wajibIsi(uname, 'Uname'),
    password: wajibIsi(password, 'Password')
  });

  const baris = await Person.findOne({
    where: { uname },
    attributes: ['person_id', 'uname', 'pass', 'nama', 'jenis_personel', 'status']
  });
  const profil = ambilProfilDariBaris(baris);
  if (!profil || !(await bcrypt.compare(password, baris.pass))) {
    throw new AppError(401, 'Uname atau password salah');
  }

  return {
    access_token: buatToken(profil, 'access', process.env.JWT_SECRET, process.env.JWT_ACCESS_EXPIRES),
    refresh_token: buatToken(profil, 'refresh', process.env.JWT_REFRESH_SECRET, process.env.JWT_REFRESH_EXPIRES),
    uname: profil.uname,
    nama: profil.nama,
    peran: profil.peran
  };
};

const refresh = async (tubuh = {}) => {
  const teksToken = ambilTeks(tubuh.refresh_token);

  validasiAtauLempar({
    refresh_token: wajibIsi(teksToken, 'Refresh token')
  });

  let payload;
  try {
    payload = jwt.verify(teksToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError(401, 'Refresh token telah kedaluwarsa');
    }

    throw new AppError(401, 'Refresh token tidak valid');
  }

  if (!payload || payload.tipe !== 'refresh' || !payload.uname) {
    throw new AppError(401, 'Refresh token tidak valid');
  }

  const baris = await Person.findOne({
    where: { uname: payload.uname },
    attributes: ['person_id', 'uname', 'nama', 'jenis_personel', 'status']
  });
  const profil = ambilProfilDariBaris(baris);
  if (!profil) {
    throw new AppError(401, 'Akun tidak ditemukan atau tidak aktif');
  }

  return {
    access_token: buatToken(profil, 'access', process.env.JWT_SECRET, process.env.JWT_ACCESS_EXPIRES)
  };
};

const register = async (pengguna, tubuh = {}) => {
  const peran = ambilTeks(tubuh.peran || tubuh.jenis_personel);

  if (peran === 'Super Admin') {
    throw new AppError(403, 'Akun Super Admin tidak dapat didaftarkan melalui endpoint ini');
  }

  if (peran === 'Admin') {
    if (pengguna?.peran !== 'Super Admin') {
      throw new AppError(403, 'Hanya Super Admin yang dapat mendaftarkan Admin');
    }

    return userService.tambahAdmin({
      ...tubuh,
      nama_admin: tubuh.nama_admin || tubuh.nama
    });
  }

  if (peran === 'Asisten' || peran === 'Asisten Dosen') {
    if (!['Super Admin', 'Admin'].includes(pengguna?.peran)) {
      throw new AppError(403, 'Anda tidak memiliki hak akses untuk mendaftarkan Asisten Dosen');
    }

    return userService.tambahAnggota('asisten', tubuh);
  }

  if (peran === 'Instruktur') {
    if (!['Super Admin', 'Admin'].includes(pengguna?.peran)) {
      throw new AppError(403, 'Anda tidak memiliki hak akses untuk mendaftarkan Instruktur');
    }

    return userService.tambahAnggota('instruktur', tubuh);
  }

  throw new AppError(400, 'Data tidak valid', {
    peran: 'Peran harus bernilai Admin, Asisten Dosen, atau Instruktur'
  });
};

module.exports = {
  register,
  login,
  refresh
};
