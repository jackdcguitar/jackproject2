/**
 * 權限管理路由
 *
 * 技術：Express Router
 * 用途：定義權限管理相關的 API 端點
 * 位置：掛載於 /api/permissions 路徑
 */

const express = require('express');
const router = express.Router();
const permissionController = require('../controllers/permissionController');
const { authenticateToken, requireOperator } = require('../middleware/auth');
const { validatePermission } = require('../middleware/validator');

// 所有路由都需要操作員權限
router.use(authenticateToken, requireOperator);

/**
 * @route   GET /api/permissions
 * @desc    取得所有權限列表
 * @access  需要操作員權限
 * @query   personnel_id, access_point_id
 */
router.get('/', permissionController.getAllPermissions);

/**
 * @route   POST /api/permissions
 * @desc    授予權限
 * @access  需要操作員權限
 * @body    { personnel_id, access_point_id, valid_from, valid_until }
 */
router.post('/', validatePermission, permissionController.grantPermission);

/**
 * @route   POST /api/permissions/batch
 * @desc    批次授予權限
 * @access  需要操作員權限
 * @body    { personnel_ids, access_point_ids, valid_from, valid_until }
 */
router.post('/batch', permissionController.batchGrantPermissions);

/**
 * @route   DELETE /api/permissions/:id
 * @desc    撤銷權限
 * @access  需要操作員權限
 */
router.delete('/:id', permissionController.revokePermission);

module.exports = router;
