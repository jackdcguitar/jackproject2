/**
 * 門禁點管理路由
 *
 * 技術：Express Router
 * 用途：定義門禁點管理相關的 API 端點
 * 位置：掛載於 /api/access-points 路徑
 */

const express = require('express');
const router = express.Router();
const accessPointController = require('../controllers/accessPointController');
const { authenticateToken, requireOperator } = require('../middleware/auth');
const { validateAccessPoint } = require('../middleware/validator');

// 所有路由都需要操作員權限
router.use(authenticateToken, requireOperator);

/**
 * @route   GET /api/access-points
 * @desc    取得所有門禁點列表
 * @access  需要操作員權限
 * @query   is_active
 */
router.get('/', accessPointController.getAllAccessPoints);

/**
 * @route   GET /api/access-points/:id
 * @desc    取得單一門禁點詳細資訊
 * @access  需要操作員權限
 */
router.get('/:id', accessPointController.getAccessPointById);

/**
 * @route   POST /api/access-points
 * @desc    新增門禁點
 * @access  需要操作員權限
 * @body    { name, location, device_id, description }
 */
router.post('/', validateAccessPoint, accessPointController.createAccessPoint);

/**
 * @route   PUT /api/access-points/:id
 * @desc    更新門禁點資訊
 * @access  需要操作員權限
 * @body    { name, location, device_id, description, is_active }
 */
router.put('/:id', validateAccessPoint, accessPointController.updateAccessPoint);

/**
 * @route   DELETE /api/access-points/:id
 * @desc    刪除門禁點
 * @access  需要操作員權限
 */
router.delete('/:id', accessPointController.deleteAccessPoint);

module.exports = router;
