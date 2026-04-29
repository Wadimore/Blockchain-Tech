// [DEPRECATED] File ini tidak di-mount dan tidak aktif. Route aktif ada di routes/index.js.
const express = require('express');
const router = express.Router();
const authController = require('../controllers/website/authController');
const { authMiddleware } = require('../middleware/auth');

router.post('/login', authController.login);
router.get('/me', authMiddleware, authController.getMe);
router.post('/register', authController.register);

module.exports = router;