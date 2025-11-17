/**
 * 門禁驗證與記錄路由
 *
 * 技術：Express Router
 * 用途：定義門禁驗證和訪問記錄相關的 API 端點
 * 位置：掛載於 /api/access 路徑
 */

const express = require('express');
const router = express.Router();
const accessController = require('../controllers/accessController');
const { authenticateToken, requireOperator } = require('../middleware/auth');
const { validateAccessCheck } = require('../middleware/validator');

/**
 * @route   POST /api/access/verify
 * @desc    驗證門禁權限（門禁設備呼叫此 API）
 * @access  公開（實際應用中可能需要設備驗證機制）
 * @body    { card_number, access_point_id }
 */
router.post('/verify', validateAccessCheck, accessController.verifyAccess);

/**
 * @route   GET /api/access/logs
 * @desc    取得訪問記錄
 * @access  需要操作員權限
 * @query   start_date, end_date, personnel_id, access_point_id, result, page, limit
 */
router.get('/logs', authenticateToken, requireOperator, accessController.getAccessLogs);

/**
 * @route   GET /api/access/statistics
 * @desc    取得訪問統計資訊
 * @access  需要操作員權限
 */
router.get('/statistics', authenticateToken, requireOperator, accessController.getAccessStatistics);

module.exports = router;
