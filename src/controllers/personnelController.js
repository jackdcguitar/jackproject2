/**
 * 人員管理控制器
 *
 * 技術：SQLite + Express
 * 用途：處理人員的 CRUD 操作
 * 位置：處理 /api/personnel 路由的請求
 */

const { query, queryOne, run } = require('../config/database');

/**
 * 取得所有人員列表
 * GET /api/personnel
 *
 * 支援查詢參數：
 * - search: 搜尋關鍵字（姓名、卡號、部門）
 * - is_active: 是否啟用（0/1）
 * - page: 頁碼
 * - limit: 每頁筆數
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function getAllPersonnel(req, res) {
  try {
    const {
      search = '',
      is_active = '',
      page = 1,
      limit = 10
    } = req.query;

    // 計算分頁偏移量
    const offset = (page - 1) * limit;

    // 建立查詢條件
    let whereClauses = [];
    let params = [];

    if (search) {
      whereClauses.push('(full_name LIKE ? OR card_number LIKE ? OR department LIKE ?)');
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    if (is_active !== '') {
      whereClauses.push('is_active = ?');
      params.push(is_active);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    // 查詢人員列表
    const personnel = await query(
      `SELECT * FROM personnel ${whereSQL}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    // 查詢總筆數
    const countResult = await queryOne(
      `SELECT COUNT(*) as total FROM personnel ${whereSQL}`,
      params
    );

    res.json({
      success: true,
      data: {
        personnel,
        pagination: {
          total: countResult.total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(countResult.total / limit)
        }
      }
    });
  } catch (error) {
    console.error('取得人員列表錯誤:', error);
    res.status(500).json({
      success: false,
      message: '取得人員列表失敗',
      error: error.message
    });
  }
}

/**
 * 取得單一人員資訊
 * GET /api/personnel/:id
 *
 * @param {Object} req - 請求物件，包含人員 ID
 * @param {Object} res - 回應物件
 */
async function getPersonnelById(req, res) {
  try {
    const { id } = req.params;

    const person = await queryOne(
      'SELECT * FROM personnel WHERE id = ?',
      [id]
    );

    if (!person) {
      return res.status(404).json({
        success: false,
        message: '找不到該人員'
      });
    }

    // 查詢該人員的權限
    const permissions = await query(
      `SELECT p.*, ap.name as access_point_name, ap.location
       FROM permissions p
       JOIN access_points ap ON p.access_point_id = ap.id
       WHERE p.personnel_id = ?`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...person,
        permissions
      }
    });
  } catch (error) {
    console.error('取得人員資訊錯誤:', error);
    res.status(500).json({
      success: false,
      message: '取得人員資訊失敗',
      error: error.message
    });
  }
}

/**
 * 新增人員
 * POST /api/personnel
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function createPersonnel(req, res) {
  try {
    const {
      card_number,
      full_name,
      department,
      position,
      phone,
      email,
      photo_url,
      valid_from,
      valid_until
    } = req.body;

    // 檢查卡號是否已存在
    const existing = await queryOne(
      'SELECT id FROM personnel WHERE card_number = ?',
      [card_number]
    );

    if (existing) {
      return res.status(400).json({
        success: false,
        message: '該卡號已存在'
      });
    }

    // 插入新人員
    const result = await run(
      `INSERT INTO personnel
       (card_number, full_name, department, position, phone, email, photo_url, valid_from, valid_until)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [card_number, full_name, department, position, phone, email, photo_url, valid_from, valid_until]
    );

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, '新增人員', 'personnel', result.lastID, `新增人員：${full_name} (${card_number})`]
    );

    res.status(201).json({
      success: true,
      message: '人員新增成功',
      data: {
        id: result.lastID
      }
    });
  } catch (error) {
    console.error('新增人員錯誤:', error);
    res.status(500).json({
      success: false,
      message: '新增人員失敗',
      error: error.message
    });
  }
}

/**
 * 更新人員資訊
 * PUT /api/personnel/:id
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function updatePersonnel(req, res) {
  try {
    const { id } = req.params;
    const {
      card_number,
      full_name,
      department,
      position,
      phone,
      email,
      photo_url,
      is_active,
      valid_from,
      valid_until
    } = req.body;

    // 檢查人員是否存在
    const existing = await queryOne('SELECT * FROM personnel WHERE id = ?', [id]);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: '找不到該人員'
      });
    }

    // 如果修改卡號，檢查新卡號是否已被使用
    if (card_number && card_number !== existing.card_number) {
      const duplicate = await queryOne(
        'SELECT id FROM personnel WHERE card_number = ? AND id != ?',
        [card_number, id]
      );

      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: '該卡號已被其他人員使用'
        });
      }
    }

    // 更新人員資訊
    await run(
      `UPDATE personnel SET
       card_number = ?, full_name = ?, department = ?, position = ?,
       phone = ?, email = ?, photo_url = ?, is_active = ?,
       valid_from = ?, valid_until = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [card_number, full_name, department, position, phone, email, photo_url, is_active, valid_from, valid_until, id]
    );

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, '更新人員', 'personnel', id, `更新人員：${full_name} (${card_number})`]
    );

    res.json({
      success: true,
      message: '人員資訊更新成功'
    });
  } catch (error) {
    console.error('更新人員錯誤:', error);
    res.status(500).json({
      success: false,
      message: '更新人員失敗',
      error: error.message
    });
  }
}

/**
 * 刪除人員
 * DELETE /api/personnel/:id
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function deletePersonnel(req, res) {
  try {
    const { id } = req.params;

    // 檢查人員是否存在
    const existing = await queryOne('SELECT * FROM personnel WHERE id = ?', [id]);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: '找不到該人員'
      });
    }

    // 刪除人員（會級聯刪除相關的權限記錄）
    await run('DELETE FROM personnel WHERE id = ?', [id]);

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, '刪除人員', 'personnel', id, `刪除人員：${existing.full_name} (${existing.card_number})`]
    );

    res.json({
      success: true,
      message: '人員刪除成功'
    });
  } catch (error) {
    console.error('刪除人員錯誤:', error);
    res.status(500).json({
      success: false,
      message: '刪除人員失敗',
      error: error.message
    });
  }
}

module.exports = {
  getAllPersonnel,
  getPersonnelById,
  createPersonnel,
  updatePersonnel,
  deletePersonnel
};
