const express = require('express');
const router = express.Router();

const { login } = require('../controllers/authController');
const { validateLoginInput } = require('../middleware/validateAuthInput');
const { authLimiter } = require('../middleware/rateLimiters');

router.post('/login', authLimiter, validateLoginInput, login);

module.exports = router;