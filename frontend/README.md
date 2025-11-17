# 智慧門禁系統 - 前端

基於 Vue 3 Options API 的前端應用程式

## 技術棧

- **Vue 3** - 使用 Options API
- **Vue Router** - 路由管理
- **Pinia** - 狀態管理
- **Axios** - HTTP 客戶端
- **qrcode.vue** - QR Code 生成
- **vue-qrcode-reader** - QR Code 掃描
- **Vite** - 建置工具

## 專案結構

```
frontend/
├── src/
│   ├── assets/
│   │   └── css/
│   │       └── main.css          # 全域樣式
│   ├── components/               # 共用元件
│   ├── composables/
│   │   └── useAuth.js           # Auth composable
│   ├── router/
│   │   └── index.js             # 路由配置
│   ├── stores/
│   │   └── auth.js              # Pinia Auth Store
│   ├── utils/
│   │   └── axios.js             # Axios 配置與攔截器
│   ├── views/
│   │   ├── public/              # 前台頁面
│   │   │   ├── Login.vue
│   │   │   ├── MfaVerify.vue
│   │   │   ├── VisitorApply.vue
│   │   │   ├── VisitorStatus.vue
│   │   │   └── VisitorQRCode.vue
│   │   └── admin/               # 後台頁面
│   │       ├── AdminLayout.vue
│   │       ├── Dashboard.vue
│   │       ├── UserManage.vue
│   │       ├── RoleManage.vue
│   │       ├── PermissionManage.vue
│   │       ├── VisitorReview.vue
│   │       └── AccessLogs.vue
│   ├── App.vue
│   └── main.js
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## 功能特色

### 前台功能
- 用戶登入（支援 MFA）
- 訪客申請
- 申請狀態查詢
- QR Code 通行證顯示

### 後台功能
- 儀表板
- 用戶管理（CRUD）
- 角色管理（CRUD）
- 權限管理（CRUD）
- 訪客審核
- 通行紀錄查詢與匯出

### 安全特性
- JWT Token 認證
- 自動 Token 刷新
- 角色權限控制
- Route Guards

## 安裝與執行

### 安裝依賴
```bash
npm install
```

### 開發環境
```bash
npm run dev
```

訪問 http://localhost:3000

### 建置生產版本
```bash
npm run build
```

### 預覽生產版本
```bash
npm run preview
```

## 環境變數

複製 `.env.example` 為 `.env`：

```bash
cp .env.example .env
```

編輯 `.env` 設定 API URL：

```
VITE_API_BASE_URL=http://localhost:8000
```

## 路由結構

### 前台路由
- `/` - 首頁（重定向到訪客申請）
- `/login` - 登入頁面
- `/mfa` - MFA 驗證
- `/visitor/apply` - 訪客申請
- `/visitor/status` - 查詢申請狀態
- `/visitor/qr/:id` - QR Code 顯示

### 後台路由（需要認證）
- `/admin/dashboard` - 儀表板
- `/admin/users` - 用戶管理
- `/admin/roles` - 角色管理
- `/admin/permissions` - 權限管理
- `/admin/visitor-review` - 訪客審核
- `/admin/access-logs` - 通行紀錄

## 開發規範

### Vue Options API
本專案使用 Vue 3 Options API，組件結構：

```vue
<template>
  <!-- 模板 -->
</template>

<script>
export default {
  name: 'ComponentName',

  data() {
    return {
      // 響應式數據
    }
  },

  computed: {
    // 計算屬性
  },

  methods: {
    // 方法
  },

  mounted() {
    // 生命週期鉤子
  }
}
</script>

<style scoped>
/* 組件樣式 */
</style>
```

### 樣式規範
- 使用純 CSS（不使用任何 UI 框架）
- scoped 樣式避免污染
- 響應式設計
- 遵循 BEM 命名規範

## 瀏覽器支援

- Chrome（最新版）
- Firefox（最新版）
- Safari（最新版）
- Edge（最新版）

## License

MIT
