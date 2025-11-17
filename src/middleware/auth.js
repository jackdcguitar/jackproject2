/**
 * 身份驗證中介軟體
 *
 * 技術：JSON Web Token (JWT)
 * 用途：驗證使用者身份和權限
 * 位置：所有需要登入驗證的 API 路由
 *
 * JWT 優點：
 * - 無狀態驗證（伺服器不需儲存 session）
 * - 可攜帶使用者資訊
 * - 支援跨域驗證
 */

const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

/**
 * 驗證 JWT Token 中介軟體
 * 用途：確認使用者已登入
 *
 * @param {Object} req - Express 請求物件
 * @param {Object} res - Express 回應物件
 * @param {Function} next - 下一個中介軟體函數
 */
function authenticateToken(req, res, next) {
  // 從 Header 取得 Token
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  // 檢查 Token 是否存在
  if (!token) {
    return res.status(401).json({
      success: false,
      message: '未提供驗證令牌，請先登入'
    });
  }

  // 驗證 Token
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      // Token 無效或已過期
      return res.status(403).json({
        success: false,
        message: '驗證令牌無效或已過期'
      });
    }

    // Token 有效，將使用者資訊附加到請求物件
    req.user = user;
    next();
  });
}

/**
 * 驗證管理員權限中介軟體
 * 用途：確認使用者為管理員角色
 *
 * @param {Object} req - Express 請求物件
 * @param {Object} res - Express 回應物件
 * @param {Function} next - 下一個中介軟體函數
 */
function requireAdmin(req, res, next) {
  // 必須先通過 authenticateToken 中介軟體
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: '未經授權'
    });
  }

  // 檢查使用者角色
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: '需要管理員權限'
    });
  }

  next();
}

/**
 * 驗證管理員或操作員權限中介軟體
 * 用途：確認使用者為管理員或操作員角色
 *
 * @param {Object} req - Express 請求物件
 * @param {Object} res - Express 回應物件
 * @param {Function} next - 下一個中介軟體函數
 */
function requireOperator(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: '未經授權'
    });
  }

  // 允許 admin 和 operator 角色
  if (req.user.role !== 'admin' && req.user.role !== 'operator') {
    return res.status(403).json({
      success: false,
      message: '需要操作員或管理員權限'
    });
  }

  next();
}

/**
 * 產生 JWT Token
 * 用途：使用者登入成功後產生驗證令牌
 *
 * @param {Object} payload - 要包含在 Token 中的資料
 * @returns {string} JWT Token
 */
function generateToken(payload) {
  return jwt.sign(
    payload,
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
}

module.exports = {
  authenticateToken,
  requireAdmin,
  requireOperator,
  generateToken
};
