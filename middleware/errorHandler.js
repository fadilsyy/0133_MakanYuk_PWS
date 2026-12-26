const AppError = require('../utils/appError');
const { gagal } = require('../utils/respons');

const ruteTidakDitemukan = (req, res) => gagal(res, 404, 'Rute tidak ditemukan');

const penanganError = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return gagal(res, err.statusCode, err.message, err.kesalahan);
  }

  if (err && err.type === 'entity.too.large') {
    return gagal(res, 413, 'Ukuran data permintaan terlalu besar');
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return gagal(res, 400, 'Format JSON tidak valid');
  }

  if (err && err.name === 'SequelizeUniqueConstraintError') {
    return gagal(res, 409, 'Data sudah digunakan');
  }

  if (err && err.name === 'SequelizeValidationError') {
    return gagal(res, 400, 'Data tidak memenuhi aturan format');
  }

  if (err && err.name === 'SequelizeForeignKeyConstraintError') {
    return gagal(res, 400, 'Referensi data tidak valid atau masih digunakan');
  }

  console.error(err);
  return gagal(res, 500, 'Terjadi kesalahan pada server');
};

module.exports = {
  ruteTidakDitemukan,
  penanganError
};
