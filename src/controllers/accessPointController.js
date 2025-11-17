/**
 * 門禁點管理控制器
 *
 * 技術：SQLite + Express
 * 用途：處理門禁點的 CRUD 操作
 * 位置：處理 /api/access-points 路由的請求
 */

const { query, queryOne, run } = require('../config/database');

/**
 * 取得所有門禁點列表
 * GET /api/access-points
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function getAllAccessPoints(req, res) {
  try {
    const { is_active } = req.query;

    let sql = 'SELECT * FROM access_points';
    let params = [];

    if (is_active !== undefined) {
      sql += ' WHERE is_active = ?';
      params.push(is_active);
    }

    sql += ' ORDER BY name';

    const accessPoints = await query(sql, params);

    res.json({
      success: true,
      data: accessPoints
    });
  } catch (error) {
    console.error('取得門禁點列表錯誤:', error);
    res.status(500).json({
      success: false,
      message: '取得門禁點列表失敗',
      error: error.message
    });
  }
}

/**
 * 取得單一門禁點資訊
 * GET /api/access-points/:id
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function getAccessPointById(req, res) {
  try {
    const { id } = req.params;

    const accessPoint = await queryOne(
      'SELECT * FROM access_points WHERE id = ?',
      [id]
    );

    if (!accessPoint) {
      return res.status(404).json({
        success: false,
        message: '找不到該門禁點'
      });
    }

    // 查詢該門禁點的權限設定
    const permissions = await query(
      `SELECT p.*, per.full_name, per.card_number, per.department
       FROM permissions p
       JOIN personnel per ON p.personnel_id = per.id
       WHERE p.access_point_id = ?`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...accessPoint,
        permissions
      }
    });
  } catch (error) {
    console.error('取得門禁點資訊錯誤:', error);
    res.status(500).json({
      success: false,
      message: '取得門禁點資訊失敗',
      error: error.message
    });
  }
}

/**
 * 新增門禁點
 * POST /api/access-points
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function createAccessPoint(req, res) {
  try {
    const { name, location, device_id, description } = req.body;

    // 檢查設備ID是否已存在
    if (device_id) {
      const existing = await queryOne(
        'SELECT id FROM access_points WHERE device_id = ?',
        [device_id]
      );

      if (existing) {
        return res.status(400).json({
          success: false,
          message: '該設備ID已存在'
        });
      }
    }

    // 插入新門禁點
    const result = await run(
      `INSERT INTO access_points (name, location, device_id, description)
       VALUES (?, ?, ?, ?)`,
      [name, location, device_id, description]
    );

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, '新增門禁點', 'access_point', result.lastID, `新增門禁點：${name}`]
    );

    res.status(201).json({
      success: true,
      message: '門禁點新增成功',
      data: {
        id: result.lastID
      }
    });
  } catch (error) {
    console.error('新增門禁點錯誤:', error);
    res.status(500).json({
      success: false,
      message: '新增門禁點失敗',
      error: error.message
    });
  }
}

/**
 * 更新門禁點資訊
 * PUT /api/access-points/:id
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function updateAccessPoint(req, res) {
  try {
    const { id } = req.params;
    const { name, location, device_id, description, is_active } = req.body;

    // 檢查門禁點是否存在
    const existing = await queryOne(
      'SELECT * FROM access_points WHERE id = ?',
      [id]
    );

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: '找不到該門禁點'
      });
    }

    // 如果修改設備ID，檢查新ID是否已被使用
    if (device_id && device_id !== existing.device_id) {
      const duplicate = await queryOne(
        'SELECT id FROM access_points WHERE device_id = ? AND id != ?',
        [device_id, id]
      );

      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: '該設備ID已被其他門禁點使用'
        });
      }
    }

    // 更新門禁點資訊
    await run(
      `UPDATE access_points SET
       name = ?, location = ?, device_id = ?, description = ?, is_active = ?,
       updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, location, device_id, description, is_active, id]
    );

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, '更新門禁點', 'access_point', id, `更新門禁點：${name}`]
    );

    res.json({
      success: true,
      message: '門禁點資訊更新成功'
    });
  } catch (error) {
    console.error('更新門禁點錯誤:', error);
    res.status(500).json({
      success: false,
      message: '更新門禁點失敗',
      error: error.message
    });
  }
}

/**
 * 刪除門禁點
 * DELETE /api/access-points/:id
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function deleteAccessPoint(req, res) {
  try {
    const { id } = req.params;

    // 檢查門禁點是否存在
    const existing = await queryOne(
      'SELECT * FROM access_points WHERE id = ?',
      [id]
    );

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: '找不到該門禁點'
      });
    }

    // 刪除門禁點（會級聯刪除相關的權限記錄）
    await run('DELETE FROM access_points WHERE id = ?', [id]);

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, '刪除門禁點', 'access_point', id, `刪除門禁點：${existing.name}`]
    );

    res.json({
      success: true,
      message: '門禁點刪除成功'
    });
  } catch (error) {
    console.error('刪除門禁點錯誤:', error);
    res.status(500).json({
      success: false,
      message: '刪除門禁點失敗',
      error: error.message
    });
  }
}

module.exports = {
  getAllAccessPoints,
  getAccessPointById,
  createAccessPoint,
  updateAccessPoint,
  deleteAccessPoint
};
