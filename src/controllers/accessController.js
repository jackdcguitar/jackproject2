/**
 * 門禁控制器
 *
 * 技術：SQLite + 業務邏輯處理
 * 用途：處理門禁驗證、記錄和查詢
 * 位置：處理 /api/access 路由的請求
 */

const { query, queryOne, run } = require('../config/database');

/**
 * 驗證門禁權限
 * POST /api/access/verify
 *
 * 這是門禁系統的核心功能
 * 驗證流程：
 * 1. 檢查人員是否存在且啟用
 * 2. 檢查門禁點是否存在且啟用
 * 3. 檢查是否有訪問權限
 * 4. 檢查權限是否在有效期內
 * 5. 記錄訊問記錄
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function verifyAccess(req, res) {
  try {
    const { card_number, access_point_id } = req.body;

    // 1. 查詢人員資訊
    const person = await queryOne(
      'SELECT * FROM personnel WHERE card_number = ?',
      [card_number]
    );

    // 人員不存在
    if (!person) {
      await logAccess(null, access_point_id, card_number, 'denied', '無效卡號');
      return res.json({
        success: false,
        result: 'denied',
        message: '無效卡號',
        timestamp: new Date().toISOString()
      });
    }

    // 人員未啟用
    if (!person.is_active) {
      await logAccess(person.id, access_point_id, card_number, 'denied', '卡號已停用');
      return res.json({
        success: false,
        result: 'denied',
        message: '卡號已停用',
        timestamp: new Date().toISOString()
      });
    }

    // 檢查人員有效期
    const now = new Date().toISOString().split('T')[0];
    if (person.valid_from && person.valid_from > now) {
      await logAccess(person.id, access_point_id, card_number, 'denied', '卡號尚未生效');
      return res.json({
        success: false,
        result: 'denied',
        message: '卡號尚未生效',
        timestamp: new Date().toISOString()
      });
    }

    if (person.valid_until && person.valid_until < now) {
      await logAccess(person.id, access_point_id, card_number, 'denied', '卡號已過期');
      return res.json({
        success: false,
        result: 'denied',
        message: '卡號已過期',
        timestamp: new Date().toISOString()
      });
    }

    // 2. 查詢門禁點資訊
    const accessPoint = await queryOne(
      'SELECT * FROM access_points WHERE id = ?',
      [access_point_id]
    );

    if (!accessPoint || !accessPoint.is_active) {
      await logAccess(person.id, access_point_id, card_number, 'denied', '門禁點未啟用');
      return res.json({
        success: false,
        result: 'denied',
        message: '門禁點未啟用',
        timestamp: new Date().toISOString()
      });
    }

    // 3. 查詢訪問權限
    const permission = await queryOne(
      `SELECT * FROM permissions
       WHERE personnel_id = ? AND access_point_id = ?`,
      [person.id, access_point_id]
    );

    // 沒有權限
    if (!permission) {
      await logAccess(person.id, access_point_id, card_number, 'denied', '無訪問權限');
      return res.json({
        success: false,
        result: 'denied',
        message: '無訪問權限',
        timestamp: new Date().toISOString()
      });
    }

    // 檢查權限有效期
    if (permission.valid_from && permission.valid_from > now) {
      await logAccess(person.id, access_point_id, card_number, 'denied', '權限尚未生效');
      return res.json({
        success: false,
        result: 'denied',
        message: '權限尚未生效',
        timestamp: new Date().toISOString()
      });
    }

    if (permission.valid_until && permission.valid_until < now) {
      await logAccess(person.id, access_point_id, card_number, 'denied', '權限已過期');
      return res.json({
        success: false,
        result: 'denied',
        message: '權限已過期',
        timestamp: new Date().toISOString()
      });
    }

    // 4. 驗證通過，記錄並返回成功
    await logAccess(person.id, access_point_id, card_number, 'granted', '驗證通過');

    res.json({
      success: true,
      result: 'granted',
      message: '通行許可',
      data: {
        personnel: {
          name: person.full_name,
          department: person.department,
          position: person.position
        },
        access_point: {
          name: accessPoint.name,
          location: accessPoint.location
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('門禁驗證錯誤:', error);
    res.status(500).json({
      success: false,
      result: 'error',
      message: '系統錯誤',
      error: error.message
    });
  }
}

/**
 * 記錄訪問日誌
 * 內部輔助函數
 *
 * @param {number|null} personnel_id - 人員ID
 * @param {number} access_point_id - 門禁點ID
 * @param {string} card_number - 卡號
 * @param {string} result - 結果（granted/denied）
 * @param {string} reason - 原因
 */
async function logAccess(personnel_id, access_point_id, card_number, result, reason) {
  try {
    await run(
      `INSERT INTO access_logs
       (personnel_id, access_point_id, card_number, access_result, reason)
       VALUES (?, ?, ?, ?, ?)`,
      [personnel_id, access_point_id, card_number, result, reason]
    );
  } catch (error) {
    console.error('記錄訪問日誌錯誤:', error);
  }
}

/**
 * 取得訪問記錄
 * GET /api/access/logs
 *
 * 支援查詢參數：
 * - start_date: 開始日期
 * - end_date: 結束日期
 * - personnel_id: 人員ID
 * - access_point_id: 門禁點ID
 * - result: 結果（granted/denied）
 * - page: 頁碼
 * - limit: 每頁筆數
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function getAccessLogs(req, res) {
  try {
    const {
      start_date,
      end_date,
      personnel_id,
      access_point_id,
      result,
      page = 1,
      limit = 50
    } = req.query;

    const offset = (page - 1) * limit;

    // 建立查詢條件
    let whereClauses = [];
    let params = [];

    if (start_date) {
      whereClauses.push('DATE(al.access_time) >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereClauses.push('DATE(al.access_time) <= ?');
      params.push(end_date);
    }

    if (personnel_id) {
      whereClauses.push('al.personnel_id = ?');
      params.push(personnel_id);
    }

    if (access_point_id) {
      whereClauses.push('al.access_point_id = ?');
      params.push(access_point_id);
    }

    if (result) {
      whereClauses.push('al.access_result = ?');
      params.push(result);
    }

    const whereSQL = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    // 查詢訪問記錄
    const logs = await query(
      `SELECT
         al.*,
         p.full_name as personnel_name,
         p.department,
         ap.name as access_point_name,
         ap.location
       FROM access_logs al
       LEFT JOIN personnel p ON al.personnel_id = p.id
       LEFT JOIN access_points ap ON al.access_point_id = ap.id
       ${whereSQL}
       ORDER BY al.access_time DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    // 查詢總筆數
    const countResult = await queryOne(
      `SELECT COUNT(*) as total FROM access_logs al ${whereSQL}`,
      params
    );

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          total: countResult.total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(countResult.total / limit)
        }
      }
    });
  } catch (error) {
    console.error('取得訪問記錄錯誤:', error);
    res.status(500).json({
      success: false,
      message: '取得訪問記錄失敗',
      error: error.message
    });
  }
}

/**
 * 取得訪問統計
 * GET /api/access/statistics
 *
 * 統計資訊：
 * - 今日通行次數
 * - 今日拒絕次數
 * - 本週通行趨勢
 * - 熱門門禁點
 *
 * @param {Object} req - 請求物件
 * @param {Object} res - 回應物件
 */
async function getAccessStatistics(req, res) {
  try {
    // 今日統計
    const todayStats = await query(
      `SELECT
         access_result,
         COUNT(*) as count
       FROM access_logs
       WHERE DATE(access_time) = DATE('now')
       GROUP BY access_result`
    );

    // 本週統計（按日期分組）
    const weeklyStats = await query(
      `SELECT
         DATE(access_time) as date,
         access_result,
         COUNT(*) as count
       FROM access_logs
       WHERE DATE(access_time) >= DATE('now', '-7 days')
       GROUP BY DATE(access_time), access_result
       ORDER BY date DESC`
    );

    // 熱門門禁點（本週）
    const topAccessPoints = await query(
      `SELECT
         ap.name,
         ap.location,
         COUNT(*) as access_count
       FROM access_logs al
       JOIN access_points ap ON al.access_point_id = ap.id
       WHERE DATE(al.access_time) >= DATE('now', '-7 days')
         AND al.access_result = 'granted'
       GROUP BY al.access_point_id
       ORDER BY access_count DESC
       LIMIT 10`
    );

    // 活躍人員（本週）
    const activePersonnel = await query(
      `SELECT
         p.full_name,
         p.department,
         COUNT(*) as access_count
       FROM access_logs al
       JOIN personnel p ON al.personnel_id = p.id
       WHERE DATE(al.access_time) >= DATE('now', '-7 days')
         AND al.access_result = 'granted'
       GROUP BY al.personnel_id
       ORDER BY access_count DESC
       LIMIT 10`
    );

    res.json({
      success: true,
      data: {
        today: todayStats,
        weekly: weeklyStats,
        topAccessPoints,
        activePersonnel
      }
    });
  } catch (error) {
    console.error('取得訪問統計錯誤:', error);
    res.status(500).json({
      success: false,
      message: '取得訪問統計失敗',
      error: error.message
    });
  }
}

module.exports = {
  verifyAccess,
  getAccessLogs,
  getAccessStatistics
};
