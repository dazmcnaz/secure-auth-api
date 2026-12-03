const express = require('express');
const router = express.Router();

const { login, register } = require('../controllers/authController');
const { validateLoginInput, validateRegisterInput } = require('../middleware/validateAuthInput');
const { authLimiter } = require('../middleware/rateLimiters');

router.post('/login', authLimiter, validateLoginInput, login);
router.post('/register', authLimiter, validateRegisterInput, register);

module.exports = router;