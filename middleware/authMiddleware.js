const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const { gagal } = require('../utils/respons');

const bandingkanRahasia = (nilai, target) => {
  if (!nilai || !target) return false;
  const a = Buffer.from(String(nilai), 'utf8');
  const b = Buffer.from(String(target), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const autentikasi = (req, res, next) => {
  const headerOtorisasi = req.headers.authorization;
  if (typeof headerOtorisasi !== 'string' || !headerOtorisasi.startsWith('Bearer ')) {
    return gagal(res, 401, 'Token tidak ditemukan');
  }

  const token = headerOtorisasi.slice(7).trim();
  if (!token) {
    return gagal(res, 401, 'Token tidak ditemukan');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return gagal(res, 401, 'Token telah kedaluwarsa');
    }

    return gagal(res, 401, 'Token tidak valid');
  }

  // Tolak selain access token (misalnya refresh token yang dipakai sebagai access token)
  if (!payload || payload.tipe !== 'access' || !payload.uname || !payload.peran) {
    return gagal(res, 401, 'Token tidak valid');
  }

  req.pengguna = {
    uname: payload.uname,
    peran: payload.peran
  };

  return next();
};

const izinkanPeran = (...peranDiizinkan) => {
  const daftarPeran = peranDiizinkan.flat();

  return (req, res, next) => {
    if (!req.pengguna || !req.pengguna.peran) {
      return gagal(res, 401, 'Autentikasi diperlukan');
    }

    if (!daftarPeran.includes(req.pengguna.peran)) {
      return gagal(res, 403, 'Anda tidak memiliki hak akses untuk fitur ini');
    }

    return next();
  };
};

const izinkanSuperAdminAtauCron = (req, res, next) => {
  const headerOtorisasi = req.headers.authorization;
  if (typeof headerOtorisasi === 'string' && headerOtorisasi.startsWith('Bearer ')) {
    const token = headerOtorisasi.slice(7).trim();
    if (bandingkanRahasia(token, process.env.CRON_SECRET)) {
      return next();
    }
  }

  return autentikasi(req, res, () => izinkanPeran('Super Admin')(req, res, next));
};

module.exports = {
  autentikasi,
  izinkanPeran,
  izinkanSuperAdminAtauCron
};
