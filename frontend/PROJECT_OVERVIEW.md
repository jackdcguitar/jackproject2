# 前端專案總覽

## 已建立的檔案清單

### 配置檔案
✅ `/home/user/jackproject2/frontend/package.json` - 專案依賴配置
✅ `/home/user/jackproject2/frontend/vite.config.js` - Vite 建置配置
✅ `/home/user/jackproject2/frontend/index.html` - HTML 入口
✅ `/home/user/jackproject2/frontend/.gitignore` - Git 忽略檔案
✅ `/home/user/jackproject2/frontend/.env.example` - 環境變數範例

### 核心檔案
✅ `/home/user/jackproject2/frontend/src/main.js` - 應用程式入口
✅ `/home/user/jackproject2/frontend/src/App.vue` - 根組件
✅ `/home/user/jackproject2/frontend/src/router/index.js` - Vue Router 配置（含 Route Guards）
✅ `/home/user/jackproject2/frontend/src/stores/auth.js` - Pinia Auth Store（Options API）
✅ `/home/user/jackproject2/frontend/src/utils/axios.js` - Axios 攔截器（JWT refresh）
✅ `/home/user/jackproject2/frontend/src/composables/useAuth.js` - Auth composable

### 樣式檔案
✅ `/home/user/jackproject2/frontend/src/assets/css/main.css` - 全域純 CSS 樣式

### 前台頁面（Options API）
✅ `/home/user/jackproject2/frontend/src/views/public/Login.vue` - 登入頁面
✅ `/home/user/jackproject2/frontend/src/views/public/MfaVerify.vue` - MFA 驗證
✅ `/home/user/jackproject2/frontend/src/views/public/VisitorApply.vue` - 訪客申請表單
✅ `/home/user/jackproject2/frontend/src/views/public/VisitorStatus.vue` - 查詢申請狀態
✅ `/home/user/jackproject2/frontend/src/views/public/VisitorQRCode.vue` - QR Code 顯示（使用 qrcode.vue）

### 後台頁面（Options API）
✅ `/home/user/jackproject2/frontend/src/views/admin/AdminLayout.vue` - 後台版面配置
✅ `/home/user/jackproject2/frontend/src/views/admin/Dashboard.vue` - 儀表板
✅ `/home/user/jackproject2/frontend/src/views/admin/UserManage.vue` - 用戶管理（CRUD）
✅ `/home/user/jackproject2/frontend/src/views/admin/RoleManage.vue` - 角色管理（CRUD）
✅ `/home/user/jackproject2/frontend/src/views/admin/PermissionManage.vue` - 權限管理（CRUD）
✅ `/home/user/jackproject2/frontend/src/views/admin/VisitorReview.vue` - 訪客審核
✅ `/home/user/jackproject2/frontend/src/views/admin/AccessLogs.vue` - 通行紀錄（含匯出功能）

### 文件
✅ `/home/user/jackproject2/frontend/README.md` - 專案說明文件

## 技術特點

### ✅ Vue3 Options API
- 所有組件使用 `export default { data() {}, methods: {}, mounted() {} }` 格式
- 不使用 `<script setup>`
- 完整的 Options API 實現

### ✅ 狀態管理
- Pinia Store（Options API 風格）
- 包含 user, token, refreshToken 管理
- getters 用於角色和權限檢查

### ✅ 路由管理
- Vue Router 配置
- Route Guards 檢查認證和權限
- 支援角色權限控制

### ✅ HTTP 請求
- Axios 實例配置
- Request 攔截器：自動添加 Bearer Token
- Response 攔截器：處理 401 自動刷新 Token
- 錯誤處理機制

### ✅ UI/UX
- 純 CSS 實現（不使用任何 UI 框架）
- 響應式設計
- 現代化界面
- Modal、表單、表格、按鈕等完整樣式

### ✅ 功能完整性
- 登入認證（含 MFA）
- 訪客申請系統
- 後台管理系統
- QR Code 生成與顯示
- 角色權限管理（RBAC）
- 通行紀錄查詢

## 安裝與執行

### 1. 安裝依賴
```bash
cd /home/user/jackproject2/frontend
npm install
```

### 2. 設定環境變數
```bash
cp .env.example .env
# 編輯 .env 設定 API URL
```

### 3. 啟動開發伺服器
```bash
npm run dev
```

訪問：http://localhost:3000

### 4. 建置生產版本
```bash
npm run build
```

## 路由結構

### 前台（公開）
- `/` → 重定向到 `/visitor/apply`
- `/login` → 登入頁面
- `/mfa` → MFA 驗證
- `/visitor/apply` → 訪客申請
- `/visitor/status` → 查詢申請狀態
- `/visitor/qr/:id` → QR Code 通行證

### 後台（需認證）
- `/admin/dashboard` → 儀表板
- `/admin/users` → 用戶管理（需要 `user:manage` 權限）
- `/admin/roles` → 角色管理（需要 `role:manage` 權限）
- `/admin/permissions` → 權限管理（需要 `permission:manage` 權限）
- `/admin/visitor-review` → 訪客審核（需要 `visitor:review` 權限）
- `/admin/access-logs` → 通行紀錄（需要 `log:view` 權限）

## 專案依賴

```json
{
  "vue": "^3.4.21",
  "vue-router": "^4.3.0",
  "pinia": "^2.1.7",
  "axios": "^1.6.7",
  "qrcode.vue": "^3.4.1",
  "vue-qrcode-reader": "^5.5.0"
}
```

## 核心功能說明

### 認證流程
1. 用戶在 Login.vue 輸入帳號密碼
2. 如需 MFA，跳轉到 MfaVerify.vue
3. 認證成功後儲存 JWT Token
4. Axios 攔截器自動添加 Token 到請求
5. Token 過期時自動刷新

### 權限控制
1. Route Guards 檢查 `requiresAuth`、`requiresRole`、`requiresPermission`
2. Auth Store 提供 `hasRole()` 和 `hasPermission()` 方法
3. 組件內使用 `useAuth()` composable 檢查權限

### QR Code 功能
1. 訪客申請核准後生成 QR Code
2. VisitorQRCode.vue 使用 qrcode.vue 顯示
3. QR Code 包含訪客資訊的 JSON 格式
4. 支援列印功能

## 專案狀態

✅ 所有檔案已建立完成
✅ 使用 Vue3 Options API
✅ 純 CSS 實現（無 UI 框架）
✅ Axios 攔截器完整
✅ Route Guards 完整
✅ RBAC 權限控制
✅ 響應式設計

## 下一步

1. 執行 `npm install` 安裝依賴
2. 設定 `.env` 環境變數
3. 確保後端 API 正在運行
4. 執行 `npm run dev` 啟動開發伺服器
5. 測試各項功能
