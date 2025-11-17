# 🚪 門禁管理系統

> 企業級智能門禁控制解決方案

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.18-blue.svg)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-3-lightgrey.svg)](https://www.sqlite.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## 📖 簡介

門禁管理系統是一個功能完整的企業級門禁控制平台，提供人員管理、權限控制、訪問記錄和統計分析等功能。系統採用現代化技術棧，具有高安全性、易部署、可擴展等特點。

### ✨ 主要特色

- 🔐 **安全可靠**：JWT 身份驗證 + bcrypt 密碼加密 + 多層安全防護
- 👥 **人員管理**：完整的人員資訊管理，支援卡號、有效期設定
- 🚪 **門禁控制**：靈活的門禁點管理和權限配置
- 📊 **數據統計**：實時訪問記錄和多維度統計分析
- 🎨 **現代化界面**：響應式設計，支援各種設備
- 🚀 **易於部署**：支援傳統部署、Docker、雲端平台等多種方式
- 📝 **完整文檔**：詳細的技術文檔和部署指南

## 🏗️ 技術架構

### 後端技術棧

```
Node.js (18+)
├── Express.js      # Web 應用框架
├── SQLite3         # 輕量級資料庫
├── JWT             # 身份驗證
├── bcryptjs        # 密碼加密
├── helmet          # 安全標頭
├── cors            # 跨域支援
└── express-validator  # 輸入驗證
```

### 前端技術棧

```
原生開發（無框架依賴）
├── HTML5           # 頁面結構
├── CSS3            # 樣式設計
├── JavaScript ES6+ # 互動邏輯
└── Fetch API       # HTTP 請求
```

### 系統架構圖

```
┌─────────────┐
│   前端層     │  HTML + CSS + JavaScript
├─────────────┤
│   應用層     │  Express.js + 中介軟體
├─────────────┤
│   業務邏輯   │  Controllers + Routes
├─────────────┤
│   資料層     │  SQLite3 資料庫
└─────────────┘
```

## 📦 快速開始

### 環境需求

- Node.js 18.0.0 或更高版本
- npm 9.0.0 或更高版本

### 安裝步驟

1. **克隆專案**
```bash
git clone <repository-url>
cd jackproject2
```

2. **安裝依賴**
```bash
npm install
```

3. **配置環境變數**
```bash
cp .env.example .env
# 編輯 .env 檔案，修改以下重要設定：
# - JWT_SECRET: 改為強密碼
# - ADMIN_PASSWORD: 設定管理員密碼
```

4. **初始化資料庫**
```bash
npm run init-db
```

5. **啟動服務**
```bash
# 開發模式（自動重啟）
npm run dev

# 生產模式
npm start
```

6. **訪問系統**
```
開啟瀏覽器，訪問 http://localhost:3000

預設帳號：admin
預設密碼：Admin@123456（請立即修改）
```

## 📚 專案結構

```
jackproject2/
├── src/                    # 後端原始碼
│   ├── config/            # 配置檔案
│   │   └── database.js    # 資料庫配置
│   ├── controllers/       # 控制器
│   │   ├── authController.js
│   │   ├── personnelController.js
│   │   ├── accessPointController.js
│   │   ├── permissionController.js
│   │   └── accessController.js
│   ├── middleware/        # 中介軟體
│   │   ├── auth.js        # JWT 驗證
│   │   ├── validator.js   # 輸入驗證
│   │   └── errorHandler.js
│   ├── routes/            # 路由定義
│   │   ├── auth.js
│   │   ├── personnel.js
│   │   ├── accessPoints.js
│   │   ├── permissions.js
│   │   └── access.js
│   ├── database/          # 資料庫
│   │   └── init.js        # 初始化腳本
│   └── server.js          # 主程式
├── public/                # 前端靜態檔案
│   ├── index.html         # 主頁面
│   ├── css/
│   │   └── style.css      # 樣式表
│   └── js/                # JavaScript 模組
│       ├── api.js         # API 通訊
│       ├── app.js         # 主應用邏輯
│       ├── auth.js        # 身份驗證
│       ├── dashboard.js   # 儀表板
│       ├── personnel.js   # 人員管理
│       ├── accessPoints.js
│       ├── permissions.js
│       └── logs.js
├── docs/                  # 文檔目錄
│   ├── 技術架構文檔.md
│   └── 部署文檔.md
├── database/              # SQLite 資料庫檔案
├── logs/                  # 日誌檔案
├── package.json           # 專案配置
├── .env.example           # 環境變數範例
├── .gitignore
└── README.md              # 本檔案
```

## 🔌 API 文檔

### 身份驗證

#### 登入
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "password"
}
```

回應：
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "admin",
      "full_name": "系統管理員",
      "role": "admin"
    }
  }
}
```

### 人員管理

#### 取得人員列表
```http
GET /api/personnel?page=1&limit=10&search=張三
Authorization: Bearer {token}
```

#### 新增人員
```http
POST /api/personnel
Authorization: Bearer {token}
Content-Type: application/json

{
  "card_number": "CARD-001",
  "full_name": "張三",
  "department": "資訊部",
  "position": "工程師"
}
```

### 門禁驗證

#### 驗證門禁權限
```http
POST /api/access/verify
Content-Type: application/json

{
  "card_number": "CARD-001",
  "access_point_id": 1
}
```

更多 API 端點請參考 [技術架構文檔](docs/技術架構文檔.md)

## 🚀 部署指南

### 使用 PM2 部署（推薦）

```bash
# 安裝 PM2
npm install -g pm2

# 啟動應用程式
pm2 start src/server.js --name access-control

# 設定開機自動啟動
pm2 startup
pm2 save
```

### 使用 Docker 部署

```bash
# 建構映像
docker build -t access-control-system .

# 執行容器
docker run -d -p 3000:3000 --name access-control access-control-system
```

### 詳細部署說明

請參考 [部署文檔](docs/部署文檔.md)，包含：
- 開發環境部署
- 生產環境部署（PM2、systemd）
- Docker 部署
- 雲端平台部署（AWS、Heroku）
- 維護與監控

## 🔒 安全性

系統實現了多層安全防護：

1. **密碼加密**：使用 bcrypt 加密，10 輪 salt
2. **JWT 驗證**：無狀態身份驗證，可設定過期時間
3. **輸入驗證**：所有輸入都經過嚴格驗證和清理
4. **SQL 注入防護**：使用參數化查詢
5. **XSS 防護**：自動轉義使用者輸入
6. **安全標頭**：使用 helmet 設定各種安全標頭
7. **速率限制**：防止暴力破解和 DDoS 攻擊
8. **CORS 控制**：可配置允許的來源

## 📊 資料庫設計

系統使用 SQLite3 資料庫，包含以下主要資料表：

- **users**：系統使用者（管理員、操作員）
- **personnel**：可通行人員資訊
- **access_points**：門禁點資訊
- **permissions**：人員訪問權限
- **access_logs**：訪問記錄
- **system_logs**：系統操作日誌

詳細的資料庫設計請參考 [技術架構文檔](docs/技術架構文檔.md)

## 🛠️ 開發指南

### 本地開發

```bash
# 安裝依賴
npm install

# 啟動開發服務器（自動重啟）
npm run dev

# 執行 Lint 檢查
npm run lint

# 執行測試（待實現）
npm test
```

### 程式碼規範

- 所有程式碼都包含詳細的繁體中文註釋
- 遵循 ES6+ 標準
- 使用模組化設計
- Controller-Route-Middleware 分層架構

### 添加新功能

1. 在 `src/controllers/` 建立控制器
2. 在 `src/routes/` 建立路由
3. 在 `src/server.js` 中掛載路由
4. 更新 API 文檔

## 📝 環境變數說明

```env
# 伺服器配置
PORT=3000                    # 服務埠號
NODE_ENV=development         # 環境（development/production）

# 資料庫配置
DB_PATH=./database/access_control.db

# JWT 配置
JWT_SECRET=your-secret-key   # JWT 密鑰（必須修改）
JWT_EXPIRES_IN=24h           # Token 有效期

# 管理員帳號
ADMIN_USERNAME=admin         # 預設管理員帳號
ADMIN_PASSWORD=Admin@123456  # 預設管理員密碼（必須修改）
```

## 🙋 常見問題

### Q: 忘記管理員密碼怎麼辦？

A: 重新執行資料庫初始化：
```bash
rm database/access_control.db
npm run init-db
```

### Q: 如何修改預設埠號？

A: 在 `.env` 檔案中修改 `PORT` 變數，或在啟動時指定：
```bash
PORT=8080 npm start
```

### Q: 支援 PostgreSQL 或 MySQL 嗎？

A: 目前使用 SQLite，但架構設計支援輕鬆遷移到其他資料庫。只需修改 `src/config/database.js` 中的連接配置。

## 📞 文檔連結

- [技術架構文檔](docs/技術架構文檔.md) - 詳細的技術說明和每種技術的用途
- [部署文檔](docs/部署文檔.md) - 完整的部署指南和維護說明

---

**⭐ 如果這個專案對您有幫助，歡迎給個星標！**

**🚀 門禁管理系統 - 讓門禁管理更簡單、更安全！**
