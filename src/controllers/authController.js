/**
 * 身份驗證控制器
 *
 * 技術：bcryptjs (密碼加密) + JWT (令牌驗證)
 * 用途：處理使用者登入、登出、驗證等功能
 * 位置：處理 /api/auth 路由的請求
 */

const bcrypt = require('bcryptjs');
const { query, queryOne, run } = require('../config/database');
const { generateToken } = require('../middleware/auth');

/**
 * 使用者登入
 * POST /api/auth/login
 *
 * 流程：
 * 1. 驗證使用者名稱和密碼
 * 2. 檢查帳號是否啟用
 * 3. 產生 JWT Token
 * 4. 記錄登入日誌
 *
 * @param {Object} req - 請求物件，包含 username 和 password
 * @param {Object} res - 回應物件
 */
async function login(req, res) {
  try {
    const { username, password } = req.body;

    // 查詢使用者
    const user = await queryOne(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );

    // 檢查使用者是否存在
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '使用者名稱或密碼錯誤'
      });
    }

    // 檢查帳號是否啟用
    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: '帳號已被停用，請聯繫管理員'
      });
    }

    // 驗證密碼
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: '使用者名稱或密碼錯誤'
      });
    }

    // 產生 JWT Token
    const token = generateToken({
      id: user.id,
      username: user.username,
      role: user.role
    });

    // 記錄登入日誌
    await run(
      'INSERT INTO system_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)',
      [user.id, '使用者登入', `使用者 ${username} 登入系統`, req.ip]
    );

    // 返回成功回應（不包含密碼）
    res.json({
      success: true,
      message: '登入成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          full_name: user.full_name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error('登入錯誤:', error);
    res.status(500).json({
      success: false,
      message: '登入失敗',
      error: error.message
    });
  }
}

/**
 * 取得當前使用者資訊
 * GET /api/auth/me
 *
 * @param {Object} req - 請求物件，包含已驗證的使用者資訊
 * @param {Object} res - 回應物件
 */
async function getCurrentUser(req, res) {
  try {
    // 從 JWT Token 中取得使用者 ID
    const userId = req.user.id;

    // 查詢使用者完整資訊
    const user = await queryOne(
      'SELECT id, username, full_name, email, role, is_active, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '找不到使用者'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('取得使用者資訊錯誤:', error);
    res.status(500).json({
      success: false,
      message: '取得使用者資訊失敗',
      error: error.message
    });
  }
}

/**
 * 修改密碼
 * PUT /api/auth/change-password
 *
 * @param {Object} req - 請求物件，包含 old_password 和 new_password
 * @param {Object} res - 回應物件
 */
async function changePassword(req, res) {
  try {
    const { old_password, new_password } = req.body;
    const userId = req.user.id;

    // 驗證新密碼長度
    if (new_password.length < 6) {
      return res.status(400).json({
        success: false,
        message: '新密碼長度至少需要 6 個字元'
      });
    }

    // 查詢使用者
    const user = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);

    // 驗證舊密碼
    const isOldPasswordValid = await bcrypt.compare(old_password, user.password);

    if (!isOldPasswordValid) {
      return res.status(401).json({
        success: false,
        message: '舊密碼不正確'
      });
    }

    // 加密新密碼
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // 更新密碼
    await run(
      'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [hashedPassword, userId]
    );

    // 記錄操作日誌
    await run(
      'INSERT INTO system_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)',
      [userId, '修改密碼', `使用者 ${user.username} 修改密碼`, req.ip]
    );

    res.json({
      success: true,
      message: '密碼修改成功'
    });
  } catch (error) {
    console.error('修改密碼錯誤:', error);
    res.status(500).json({
      success: false,
      message: '修改密碼失敗',
      error: error.message
    });
  }
}

module.exports = {
  login,
  getCurrentUser,
  changePassword
};
