/**
 * 人員管理路由
 *
 * 技術：Express Router
 * 用途：定義人員管理相關的 API 端點
 * 位置：掛載於 /api/personnel 路徑
 */

const express = require('express');
const router = express.Router();
const personnelController = require('../controllers/personnelController');
const { authenticateToken, requireOperator } = require('../middleware/auth');
const { validatePersonnel } = require('../middleware/validator');

// 所有路由都需要操作員權限
router.use(authenticateToken, requireOperator);

/**
 * @route   GET /api/personnel
 * @desc    取得所有人員列表（支援分頁和搜尋）
 * @access  需要操作員權限
 * @query   search, is_active, page, limit
 */
router.get('/', personnelController.getAllPersonnel);

/**
 * @route   GET /api/personnel/:id
 * @desc    取得單一人員詳細資訊
 * @access  需要操作員權限
 */
router.get('/:id', personnelController.getPersonnelById);

/**
 * @route   POST /api/personnel
 * @desc    新增人員
 * @access  需要操作員權限
 * @body    { card_number, full_name, department, position, phone, email, ... }
 */
router.post('/', validatePersonnel, personnelController.createPersonnel);

/**
 * @route   PUT /api/personnel/:id
 * @desc    更新人員資訊
 * @access  需要操作員權限
 * @body    { card_number, full_name, department, position, phone, email, ... }
 */
router.put('/:id', validatePersonnel, personnelController.updatePersonnel);

/**
 * @route   DELETE /api/personnel/:id
 * @desc    刪除人員
 * @access  需要操作員權限
 */
router.delete('/:id', personnelController.deletePersonnel);

module.exports = router;
