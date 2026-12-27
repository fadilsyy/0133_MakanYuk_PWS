const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const { buatRateLimiter } = require('../middleware/rateLimitMiddleware');
const { tanya } = require('../controllers/chatbotController');

const router = express.Router();
const batasChatbot = buatRateLimiter({
  jendelaMs: 60000,
  maksPermintaan: 15,
  pesan: 'Terlalu banyak permintaan chatbot, coba lagi dalam 1 menit'
});

router.post('/chatbot', autentikasi, izinkanPeran('Super Admin', 'Admin'), batasChatbot, tanya);

module.exports = router;
