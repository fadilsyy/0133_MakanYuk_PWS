const express = require('express');

const { autentikasi, izinkanPeran, izinkanSuperAdminAtauCron } = require('../middleware/authMiddleware');
const {
  daftarLog,
  detailLog,
  tambahLog,
  ubahLog,
  hapusLog,
  hapusLogLama
} = require('../controllers/logController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/log', ...aksesPengelola, daftarLog);
router.get('/log/hapus-lama', izinkanSuperAdminAtauCron, hapusLogLama);
router.get('/log/:id', ...aksesPengelola, detailLog);
router.post('/log', ...aksesPengelola, tambahLog);
router.put('/log/:id', ...aksesPengelola, ubahLog);
router.delete('/log/:id', ...aksesPengelola, hapusLog);

module.exports = router;
