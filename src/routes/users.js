const express = require('express');
const router = express.Router();

const { protect, requireRole } = require('../middleware/authMiddleware');
const { getProfile, deleteUser } = require('../controllers/userController');

router.get('/me', protect, getProfile);
router.delete('/:id', protect, requireRole('admin'), deleteUser);

module.exports = router;
