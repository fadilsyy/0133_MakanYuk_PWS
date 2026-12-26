const masterService = require('../services/masterService');
const { sukses } = require('../utils/respons');

const matakuliah = {
  daftar: async (req, res) => (
    sukses(res, 200, 'Daftar mata kuliah berhasil diambil', await masterService.daftarMatakuliah(req.query.q))
  ),
  detail: async (req, res) => (
    sukses(res, 200, 'Detail mata kuliah berhasil diambil', await masterService.detailMatakuliah(req.params.kode_mk))
  ),
  tambah: async (req, res) => (
    sukses(res, 201, 'Mata kuliah berhasil ditambahkan', await masterService.tambahMatakuliah(req.body))
  ),
  ubah: async (req, res) => (
    sukses(res, 200, 'Mata kuliah berhasil diperbarui', await masterService.ubahMatakuliah(req.params.kode_mk, req.body))
  ),
  hapus: async (req, res) => {
    await masterService.hapusMatakuliah(req.params.kode_mk);
    return sukses(res, 200, 'Mata kuliah berhasil dihapus');
  }
};

const periode = {
  daftar: async (req, res) => (
    sukses(res, 200, 'Daftar periode akademik berhasil diambil', await masterService.daftarPeriode(req.query.q))
  ),
  detail: async (req, res) => (
    sukses(res, 200, 'Detail periode akademik berhasil diambil', await masterService.detailPeriode(req.params.periode_id))
  ),
  tambah: async (req, res) => (
    sukses(res, 201, 'Periode akademik berhasil ditambahkan', await masterService.tambahPeriode(req.body))
  ),
  ubah: async (req, res) => (
    sukses(res, 200, 'Periode akademik berhasil diperbarui', await masterService.ubahPeriode(req.params.periode_id, req.body))
  ),
  hapus: async (req, res) => {
    await masterService.hapusPeriode(req.params.periode_id);
    return sukses(res, 200, 'Periode akademik berhasil dihapus');
  }
};

module.exports = {
  matakuliah,
  periode
};
