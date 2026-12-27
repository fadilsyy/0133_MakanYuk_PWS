const { gagal } = require('../utils/respons');

const buatRateLimiter = ({
  jendelaMs = 60000,
  maksPermintaan = 15,
  pesan = 'Terlalu banyak permintaan, silakan coba lagi nanti',
  kunciFn
} = {}) => {
  const penyimpanan = new Map();

  return (req, res, next) => {
    const sekarang = Date.now();
    if (penyimpanan.size > 1000) {
      for (const [k, v] of penyimpanan) {
        if (sekarang >= v.resetAt) penyimpanan.delete(k);
      }
    }

    const kunci = kunciFn ? kunciFn(req) : (req.pengguna?.uname || req.ip || 'anon');
    let catatan = penyimpanan.get(kunci);
    if (!catatan || sekarang >= catatan.resetAt) {
      catatan = { jumlah: 0, resetAt: sekarang + jendelaMs };
      penyimpanan.set(kunci, catatan);
    }

    catatan.jumlah += 1;
    if (catatan.jumlah > maksPermintaan) {
      const sisaDetik = Math.max(1, Math.ceil((catatan.resetAt - sekarang) / 1000));
      res.setHeader('Retry-After', String(sisaDetik));
      return gagal(res, 429, pesan);
    }

    return next();
  };
};

module.exports = { buatRateLimiter };
