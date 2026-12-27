const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const { buatRateLimiter } = require('../middleware/rateLimitMiddleware');
const { register, login, refresh } = require('../controllers/authController');

const router = express.Router();
const batasLogin = buatRateLimiter({
  jendelaMs: 60000,
  maksPermintaan: 10,
  pesan: 'Terlalu banyak percobaan login, coba lagi dalam 1 menit'
});

router.post('/register', autentikasi, izinkanPeran('Super Admin', 'Admin'), register);
router.post('/login', batasLogin, login);
router.post('/refresh', refresh);

module.exports = router;
