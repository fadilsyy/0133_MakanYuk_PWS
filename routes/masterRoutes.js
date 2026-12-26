const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const { matakuliah, periode } = require('../controllers/masterController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/matakuliah', ...aksesPengelola, matakuliah.daftar);
router.get('/matakuliah/:kode_mk', ...aksesPengelola, matakuliah.detail);
router.post('/matakuliah', ...aksesPengelola, matakuliah.tambah);
router.put('/matakuliah/:kode_mk', ...aksesPengelola, matakuliah.ubah);
router.delete('/matakuliah/:kode_mk', ...aksesPengelola, matakuliah.hapus);

router.get('/periode', ...aksesPengelola, periode.daftar);
router.get('/periode/:periode_id', ...aksesPengelola, periode.detail);
router.post('/periode', ...aksesPengelola, periode.tambah);
router.put('/periode/:periode_id', ...aksesPengelola, periode.ubah);
router.delete('/periode/:periode_id', ...aksesPengelola, periode.hapus);

module.exports = router;
