const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const {
  daftarJadwal,
  detailJadwal,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  ringkasanHariIni
} = require('../controllers/jadwalController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/jadwal', ...aksesPengelola, daftarJadwal);
router.get('/jadwal/:penugasan_id', ...aksesPengelola, detailJadwal);
router.post('/jadwal', ...aksesPengelola, tambahJadwal);
router.put('/jadwal/:uname/:hari', ...aksesPengelola, ubahJadwal);
router.delete('/jadwal/:uname/:hari', ...aksesPengelola, hapusJadwal);
router.get('/ringkasan', ...aksesPengelola, ringkasanHariIni);

module.exports = router;
