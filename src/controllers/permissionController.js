/**
 * 權限管理控制器
 *
 * 技術：SQLite + Express
 * 用途：處理人員門禁權限的管理
 * 位置：處理 /api/permissions 路由的請求
 */

const { query, queryOne, run } = require('../config/database');

/**
 * 授予權限
 * POST /api/permissions
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function grantPermission(req, res) {
  try {
    const { personnel_id, access_point_id, valid_from, valid_until } = req.body;

    // 檢查人員是否存在
    const person = await queryOne(
      'SELECT * FROM personnel WHERE id = ?',
      [personnel_id]
    );

    if (!person) {
      return res.status(404).json({
        success: false,
        message: '找不到該人員'
      });
    }

    // 檢查門禁點是否存在
    const accessPoint = await queryOne(
      'SELECT * FROM access_points WHERE id = ?',
      [access_point_id]
    );

    if (!accessPoint) {
      return res.status(404).json({
        success: false,
        message: '找不到該門禁點'
      });
    }

    // 檢查權限是否已存在
    const existing = await queryOne(
      'SELECT * FROM permissions WHERE personnel_id = ? AND access_point_id = ?',
      [personnel_id, access_point_id]
    );

    if (existing) {
      // 如果已存在，更新權限
      await run(
        `UPDATE permissions SET
         valid_from = ?, valid_until = ?
         WHERE id = ?`,
        [valid_from, valid_until, existing.id]
      );

      // 記錄操作日誌
      await run(
        'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [req.user.id, '更新權限', 'permission', existing.id,
         `更新權限：${person.full_name} -> ${accessPoint.name}`]
      );

      return res.json({
        success: true,
        message: '權限更新成功'
      });
    }

    // 新增權限
    const result = await run(
      `INSERT INTO permissions (personnel_id, access_point_id, valid_from, valid_until)
       VALUES (?, ?, ?, ?)`,
      [personnel_id, access_point_id, valid_from, valid_until]
    );

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, '授予權限', 'permission', result.lastID,
       `授予權限：${person.full_name} -> ${accessPoint.name}`]
    );

    res.status(201).json({
      success: true,
      message: '權限授予成功',
      data: {
        id: result.lastID
      }
    });
  } catch (error) {
    console.error('授予權限錯誤:', error);
    res.status(500).json({
      success: false,
      message: '授予權限失敗',
      error: error.message
    });
  }
}

/**
 * 批次授予權限
 * POST /api/permissions/batch
 *
 * 用途：一次為多個人員授予同一門禁點的權限，或為一個人員授予多個門禁點的權限
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function batchGrantPermissions(req, res) {
  try {
    const { personnel_ids, access_point_ids, valid_from, valid_until } = req.body;

    if (!personnel_ids || !access_point_ids) {
      return res.status(400).json({
        success: false,
        message: '必須提供人員ID和門禁點ID'
      });
    }

    let successCount = 0;
    let failCount = 0;
    const errors = [];

    // 為每個人員授予每個門禁點的權限
    for (const personnel_id of personnel_ids) {
      for (const access_point_id of access_point_ids) {
        try {
          // 檢查權限是否已存在
          const existing = await queryOne(
            'SELECT id FROM permissions WHERE personnel_id = ? AND access_point_id = ?',
            [personnel_id, access_point_id]
          );

          if (existing) {
            // 更新現有權限
            await run(
              'UPDATE permissions SET valid_from = ?, valid_until = ? WHERE id = ?',
              [valid_from, valid_until, existing.id]
            );
          } else {
            // 新增權限
            await run(
              `INSERT INTO permissions (personnel_id, access_point_id, valid_from, valid_until)
               VALUES (?, ?, ?, ?)`,
              [personnel_id, access_point_id, valid_from, valid_until]
            );
          }

          successCount++;
        } catch (error) {
          failCount++;
          errors.push({
            personnel_id,
            access_point_id,
            error: error.message
          });
        }
      }
    }

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, '批次授予權限',
       `批次授予權限：成功 ${successCount} 筆，失敗 ${failCount} 筆`]
    );

    res.json({
      success: true,
      message: `批次授予權限完成：成功 ${successCount} 筆，失敗 ${failCount} 筆`,
      data: {
        successCount,
        failCount,
        errors: errors.length > 0 ? errors : undefined
      }
    });
  } catch (error) {
    console.error('批次授予權限錯誤:', error);
    res.status(500).json({
      success: false,
      message: '批次授予權限失敗',
      error: error.message
    });
  }
}

/**
 * 撤銷權限
 * DELETE /api/permissions/:id
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function revokePermission(req, res) {
  try {
    const { id } = req.params;

    // 檢查權限是否存在
    const permission = await queryOne(
      `SELECT p.*, per.full_name, ap.name as access_point_name
       FROM permissions p
       JOIN personnel per ON p.personnel_id = per.id
       JOIN access_points ap ON p.access_point_id = ap.id
       WHERE p.id = ?`,
      [id]
    );

    if (!permission) {
      return res.status(404).json({
        success: false,
        message: '找不到該權限'
      });
    }

    // 刪除權限
    await run('DELETE FROM permissions WHERE id = ?', [id]);

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, '撤銷權限', 'permission', id,
       `撤銷權限：${permission.full_name} -> ${permission.access_point_name}`]
    );

    res.json({
      success: true,
      message: '權限撤銷成功'
    });
  } catch (error) {
    console.error('撤銷權限錯誤:', error);
    res.status(500).json({
      success: false,
      message: '撤銷權限失敗',
      error: error.message
    });
  }
}

/**
 * 取得所有權限列表
 * GET /api/permissions
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function getAllPermissions(req, res) {
  try {
    const { personnel_id, access_point_id } = req.query;

    let whereClauses = [];
    let params = [];

    if (personnel_id) {
      whereClauses.push('p.personnel_id = ?');
      params.push(personnel_id);
    }

    if (access_point_id) {
      whereClauses.push('p.access_point_id = ?');
      params.push(access_point_id);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const permissions = await query(
      `SELECT
         p.*,
         per.full_name,
         per.card_number,
         per.department,
         ap.name as access_point_name,
         ap.location
       FROM permissions p
       JOIN personnel per ON p.personnel_id = per.id
       JOIN access_points ap ON p.access_point_id = ap.id
       ${whereSQL}
       ORDER BY p.created_at DESC`,
      params
    );

    res.json({
      success: true,
      data: permissions
    });
  } catch (error) {
    console.error('取得權限列表錯誤:', error);
    res.status(500).json({
      success: false,
      message: '取得權限列表失敗',
      error: error.message
    });
  }
}

module.exports = {
  grantPermission,
  batchGrantPermissions,
  revokePermission,
  getAllPermissions
};
