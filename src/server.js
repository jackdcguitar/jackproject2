/**
 * 門禁系統主伺服器
 *
 * 技術棧：
 * - Express.js: Web 應用框架
 * - SQLite3: 資料庫
 * - JWT: 身份驗證
 * - bcryptjs: 密碼加密
 * - helmet: 安全性中介軟體
 * - cors: 跨域資源共享
 * - express-rate-limit: API 速率限制
 *
 * 功能：
 * - RESTful API 服務
 * - 身份驗證與授權
 * - 人員管理
 * - 門禁點管理
 * - 權限管理
 * - 門禁驗證
 * - 訪問記錄與統計
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// 引入路由模組
const authRoutes = require('./routes/auth');
const personnelRoutes = require('./routes/personnel');
const accessPointRoutes = require('./routes/accessPoints');
const permissionRoutes = require('./routes/permissions');
const accessRoutes = require('./routes/access');

// 引入錯誤處理中介軟體
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

// 建立 Express 應用程式
const app = express();
const PORT = process.env.PORT || 3000;

// ==================== 安全性中介軟體 ====================

/**
 * helmet - 設定各種 HTTP 標頭以增強安全性
 * 功能：
 * - 防止 XSS 攻擊
 * - 防止點擊劫持
 * - 強制 HTTPS
 * - 隱藏伺服器資訊
 */
app.use(helmet());

/**
 * cors - 處理跨域資源共享
 * 允許前端應用程式從不同網域存取 API
 */
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

/**
 * rate-limit - API 速率限制
 * 防止暴力破解和 DDoS 攻擊
 * 限制：每個 IP 每 15 分鐘最多 100 次請求
 */
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分鐘
  max: 100, // 最多 100 次請求
  message: {
    success: false,
    message: '請求過於頻繁，請稍後再試'
  }
});

app.use('/api/', limiter);

// ==================== 基本中介軟體 ====================

/**
 * express.json() - 解析 JSON 請求本體
 * 限制請求大小為 10MB
 */
app.use(express.json({ limit: '10mb' }));

/**
 * express.urlencoded() - 解析 URL 編碼的請求本體
 */
app.use(express.urlencoded({ extended: true }));

/**
 * 請求日誌中介軟體
 * 記錄所有 API 請求
 */
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.path} - ${req.ip} - ${new Date().toISOString()}`);
  next();
});

// ==================== 靜態檔案服務 ====================

/**
 * 提供靜態前端檔案
 * 位置：public 目錄
 */
app.use(express.static('public'));

// ==================== API 路由 ====================

/**
 * 健康檢查端點
 * 用於監控系統狀態
 */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '門禁系統運行正常',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

/**
 * API 文件端點
 * 返回 API 使用說明
 */
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: '門禁系統 API',
    version: '1.0.0',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me',
        changePassword: 'PUT /api/auth/change-password'
      },
      personnel: {
        list: 'GET /api/personnel',
        get: 'GET /api/personnel/:id',
        create: 'POST /api/personnel',
        update: 'PUT /api/personnel/:id',
        delete: 'DELETE /api/personnel/:id'
      },
      accessPoints: {
        list: 'GET /api/access-points',
        get: 'GET /api/access-points/:id',
        create: 'POST /api/access-points',
        update: 'PUT /api/access-points/:id',
        delete: 'DELETE /api/access-points/:id'
      },
      permissions: {
        list: 'GET /api/permissions',
        grant: 'POST /api/permissions',
        batchGrant: 'POST /api/permissions/batch',
        revoke: 'DELETE /api/permissions/:id'
      },
      access: {
        verify: 'POST /api/access/verify',
        logs: 'GET /api/access/logs',
        statistics: 'GET /api/access/statistics'
      }
    }
  });
});

// 掛載路由模組
app.use('/api/auth', authRoutes);
app.use('/api/personnel', personnelRoutes);
app.use('/api/access-points', accessPointRoutes);
app.use('/api/permissions', permissionRoutes);
app.use('/api/access', accessRoutes);

// ==================== 錯誤處理 ====================

/**
 * 404 錯誤處理
 * 處理找不到的路由
 */
app.use(notFoundHandler);

/**
 * 全域錯誤處理
 * 捕獲並處理所有錯誤
 */
app.use(errorHandler);

// ==================== 啟動伺服器 ====================

/**
 * 啟動 HTTP 伺服器
 * 監聽指定埠號
 */
app.listen(PORT, () => {
  console.log('╔════════════════════════════════════════╗');
  console.log('║     🚪 門禁管理系統已啟動              ║');
  console.log('╠════════════════════════════════════════╣');
  console.log(`║  📡 伺服器地址: http://localhost:${PORT}  ║`);
  console.log(`║  🌍 環境: ${process.env.NODE_ENV || 'development'}               ║`);
  console.log(`║  ⏰ 啟動時間: ${new Date().toLocaleString('zh-TW')} ║`);
  console.log('╠════════════════════════════════════════╣');
  console.log('║  📚 API 文件: http://localhost:3000/api ║');
  console.log('║  💚 健康檢查: http://localhost:3000/api/health ║');
  console.log('╚════════════════════════════════════════╝');
});

// ==================== 優雅關閉 ====================

/**
 * 處理程序終止信號
 * 確保資料庫連接正確關閉
 */
process.on('SIGINT', () => {
  console.log('\n🛑 收到中斷信號，正在關閉伺服器...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 收到終止信號，正在關閉伺服器...');
  process.exit(0);
});

module.exports = app;
