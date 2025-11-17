/**
 * 身份驗證路由
 *
 * 技術：Express Router
 * 用途：定義身份驗證相關的 API 端點
 * 位置：掛載於 /api/auth 路徑
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { validateLogin } = require('../middleware/validator');

/**
 * @route   POST /api/auth/login
 * @desc    使用者登入
 * @access  公開
 * @body    { username, password }
 */
router.post('/login', validateLogin, authController.login);

/**
 * @route   GET /api/auth/me
 * @desc    取得當前使用者資訊
 * @access  需要驗證
 * @header  Authorization: Bearer {token}
 */
router.get('/me', authenticateToken, authController.getCurrentUser);

/**
 * @route   PUT /api/auth/change-password
 * @desc    修改密碼
 * @access  需要驗證
 * @header  Authorization: Bearer {token}
 * @body    { old_password, new_password }
 */
router.put('/change-password', authenticateToken, authController.changePassword);

module.exports = router;
