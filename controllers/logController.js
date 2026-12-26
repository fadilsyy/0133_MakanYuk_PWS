const logService = require('../services/logService');
const { sukses } = require('../utils/respons');

const daftarLog = async (req, res) => {
  const data = await logService.daftarLog(req.query);
  return sukses(res, 200, 'Daftar log broadcast berhasil diambil', data);
};

const detailLog = async (req, res) => {
  const data = await logService.detailLog(req.params.id);
  return sukses(res, 200, 'Detail log broadcast berhasil diambil', data);
};

const tambahLog = async (req, res) => {
  const data = await logService.tambahLog(req.body);
  return sukses(res, 201, 'Log broadcast berhasil ditambahkan', data);
};

const ubahLog = async (req, res) => {
  const data = await logService.ubahLog(req.params.id, req.body);
  return sukses(res, 200, 'Log broadcast berhasil diperbarui', data);
};

const hapusLog = async (req, res) => {
  await logService.hapusLog(req.params.id);
  return sukses(res, 200, 'Log broadcast berhasil dihapus');
};

const hapusLogLama = async (req, res) => {
  const { batasWaktu, jumlahTerhapus } = await logService.hapusLogLamaOtomatis();
  return sukses(res, 200, 'Pembersihan log lama selesai', {
    batas_waktu: batasWaktu,
    jumlah_terhapus: jumlahTerhapus
  });
};

module.exports = {
  daftarLog,
  detailLog,
  tambahLog,
  ubahLog,
  hapusLog,
  hapusLogLama
};
