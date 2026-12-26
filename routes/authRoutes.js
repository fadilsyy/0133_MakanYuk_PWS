const express = require('express');

const { autentikasi } = require('../middleware/authMiddleware');
const { register, login, refresh } = require('../controllers/authController');

const router = express.Router();

router.post('/register', autentikasi, register);
router.post('/login', login);
router.post('/refresh', refresh);

module.exports = router;
