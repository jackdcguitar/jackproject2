/**
 * 錯誤處理中介軟體
 *
 * 技術：Express 錯誤處理機制
 * 用途：統一處理應用程式中的錯誤
 * 位置：Express 應用程式的最後一個中介軟體
 *
 * 功能：
 * - 捕獲所有未處理的錯誤
 * - 記錄錯誤日誌
 * - 返回友善的錯誤訊息
 * - 避免洩露敏感資訊
 */

/**
 * 404 錯誤處理器
 * 處理找不到路由的請求
 *
 * @param {Object} req - Express 請求物件
 * @param {Object} res - Express 回應物件
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: '找不到請求的資源',
    path: req.originalUrl
  });
}

/**
 * 全域錯誤處理器
 * 捕獲並處理所有應用程式錯誤
 *
 * @param {Error} err - 錯誤物件
 * @param {Object} req - Express 請求物件
 * @param {Object} res - Express 回應物件
 * @param {Function} next - 下一個中介軟體函數
 */
function errorHandler(err, req, res, next) {
  // 記錄錯誤到控制台（生產環境應該使用專業的日誌系統）
  console.error('❌ 錯誤發生:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // 判斷錯誤類型並設定適當的狀態碼
  let statusCode = err.statusCode || 500;
  let message = err.message || '伺服器內部錯誤';

  // 資料庫錯誤
  if (err.code === 'SQLITE_CONSTRAINT') {
    statusCode = 400;
    message = '資料衝突：該記錄可能已存在';
  }

  // JWT 錯誤
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = '無效的驗證令牌';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = '驗證令牌已過期';
  }

  // 建立錯誤回應
  const errorResponse = {
    success: false,
    message: message,
    timestamp: new Date().toISOString()
  };

  // 開發環境下提供詳細錯誤資訊
  if (process.env.NODE_ENV === 'development') {
    errorResponse.error = {
      stack: err.stack,
      details: err
    };
  }

  // 返回錯誤回應
  res.status(statusCode).json(errorResponse);
}

/**
 * 非同步錯誤包裝器
 * 用於包裝非同步路由處理器，自動捕獲錯誤
 *
 * @param {Function} fn - 非同步函數
 * @returns {Function} Express 路由處理器
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  notFoundHandler,
  errorHandler,
  asyncHandler
};
