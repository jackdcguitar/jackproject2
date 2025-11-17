# Smart Access Control System

智慧門禁管理系統 - 基於 Spring Boot 3.2、MySQL、MongoDB、Redis 的企業級門禁解決方案

## 專案簡介

Smart Access Control System 是一個功能完整的智慧門禁管理系統，提供訪客預約、QR Code 門禁驗證、多因子認證（MFA）、角色權限控制（RBAC）以及風險偵測等企業級功能。

### 核心功能

- **JWT 認證與授權**：基於 JWT 的無狀態認證，支援 Access Token 和 Refresh Token
- **多因子認證（MFA）**：郵件驗證碼二次驗證，增強安全性
- **訪客管理**：完整的訪客預約、審核、QR Code 生成流程
- **QR Code 門禁**：支援動態 QR Code 生成與驗證
- **RBAC 權限控制**：角色基礎的存取控制（ADMIN、SECURITY、VISITOR_MANAGER、EMPLOYEE）
- **風險偵測**：IP 黑名單、登入失敗次數、地理位置異常等多維度風險偵測
- **審計日誌**：完整的用戶操作審計記錄
- **混合資料庫**：MySQL（關聯式資料）+ MongoDB（文檔資料）+ Redis（快取）

## 技術棧

### 後端

| 技術 | 版本 | 用途 |
|------|------|------|
| Java | 17 | 程式語言 |
| Spring Boot | 3.2.0 | 應用框架 |
| Spring Security | 6.x | 安全框架 |
| MyBatis | 3.0.3 | MySQL ORM |
| Spring Data MongoDB | 3.x | MongoDB 存取 |
| Spring Data Redis | 3.x | Redis 快取 |
| MySQL | 8.0 | 關聯式資料庫（用戶、角色、權限、審計） |
| MongoDB | 7.0 | 文檔資料庫（訪客、QR Token、門禁記錄、風險記錄） |
| Redis | 7.x | 快取與 Session 管理 |
| JWT (jjwt) | 0.12.3 | Token 認證 |
| ZXing | 3.5.2 | QR Code 生成 |
| Lombok | 1.18.30 | 程式碼簡化 |
| MapStruct | 1.5.5 | 物件映射 |

### 前端

- React.js / Vue.js（前端框架）
- Nginx（Web Server）

### DevOps

- **容器化**：Docker、Docker Compose
- **編排**：Kubernetes（K8s）
- **CI/CD**：Jenkins
- **制品庫**：Nexus Repository

## 快速開始

### 前置需求

- Java 17+
- Maven 3.8+
- Docker & Docker Compose
- MySQL 8.0+（或使用 Docker）
- MongoDB 7.0+（或使用 Docker）
- Redis 7.x+（或使用 Docker）

### 方式一：使用 Docker Compose（推薦）

1. **Clone 專案**

```bash
git clone <repository-url>
cd jackproject2
```

2. **啟動所有服務**

```bash
docker-compose up -d
```

3. **查看服務狀態**

```bash
docker-compose ps
```

4. **訪問應用**

- 前端：http://localhost
- 後端 API：http://localhost:8080/api
- 健康檢查：http://localhost:8080/api/actuator/health

### 方式二：本地開發

詳細步驟請參閱 [開發指南](docs/development.md)

### 方式三：Kubernetes 部署

詳細步驟請參閱 [部署文檔](docs/deploy.md#kubernetes-部署)

## 目錄結構

```
jackproject2/
├── backend/                    # 後端 Spring Boot 應用
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/smartaccess/
│   │   │   │   ├── config/            # 配置類（Security、MongoDB、Redis）
│   │   │   │   ├── controller/        # REST 控制器
│   │   │   │   ├── dto/               # 資料傳輸物件
│   │   │   │   ├── mapper/            # MyBatis Mapper
│   │   │   │   ├── model/             # 資料模型（MySQL、MongoDB）
│   │   │   │   ├── repository/        # MongoDB Repository
│   │   │   │   ├── security/          # JWT、UserDetails、Filter
│   │   │   │   └── service/           # 業務邏輯層
│   │   │   └── resources/
│   │   │       ├── mapper/            # MyBatis XML
│   │   │       └── application.yml    # 應用配置
│   │   └── test/                      # 單元測試
│   ├── Dockerfile
│   └── pom.xml
│
├── frontend/                   # 前端應用
│   ├── src/
│   ├── Dockerfile
│   └── nginx.conf
│
├── k8s/                        # Kubernetes YAML
│   ├── namespace/              # 命名空間
│   ├── configmaps/             # 配置映射
│   ├── secrets/                # 密鑰
│   ├── volumes/                # 持久化卷
│   ├── deployments/            # 部署
│   ├── services/               # 服務
│   ├── ingress/                # Ingress
│   └── apply-all.sh            # 一鍵部署腳本
│
├── scripts/                    # 初始化腳本
│   └── mysql-init.sql          # MySQL 初始化 SQL
│
├── docs/                       # 文檔
│   ├── architecture.md         # 系統架構文檔
│   ├── security.md             # 安全設計文檔
│   ├── api.md                  # API 文檔
│   ├── deploy.md               # 部署文檔
│   ├── development.md          # 開發指南
│   └── user-guide.md           # 使用者手冊
│
├── jenkins/                    # Jenkins 配置
├── nexus/                      # Nexus 配置
├── docker-compose.yml          # Docker Compose 配置
└── README.md                   # 本文件
```

## 預設帳號

系統預設建立以下測試帳號：

| 角色 | 帳號 | 密碼 | 權限 |
|------|------|------|------|
| 系統管理員 | admin | admin123 | 所有權限 |
| 保全人員 | security | security123 | 查看門禁記錄、審計日誌 |
| 訪客管理員 | manager | manager123 | 審核訪客申請、生成 QR Code |
| 一般員工 | employee | employee123 | 發起訪客申請 |

**重要**：生產環境請務必修改預設密碼！

## 文檔連結

- **[系統架構](docs/architecture.md)**：系統架構設計、技術棧說明、資料流程
- **[安全設計](docs/security.md)**：JWT 認證、MFA、RBAC、風險偵測
- **[API 文檔](docs/api.md)**：完整的 REST API 接口文檔
- **[部署指南](docs/deploy.md)**：Rocky Linux、Kubernetes 部署詳細步驟
- **[開發指南](docs/development.md)**：開發環境設置、編碼規範、測試
- **[使用者手冊](docs/user-guide.md)**：系統功能介紹、操作流程

## 核心流程

### 1. 訪客申請流程

```
員工發起申請 → 訪客管理員審核 → 審核通過 → 生成 QR Code → 訪客出示 QR Code → 門禁驗證 → 放行
```

### 2. 認證流程

```
用戶登入 → 風險評估 → [高風險] MFA 驗證 → 核發 JWT Token → 訪問受保護資源
```

### 3. 門禁驗證流程

```
掃描 QR Code → 驗證 Token 有效性 → 檢查訪客申請狀態 → 檢查時間範圍 → 記錄門禁日誌 → 開門
```

## 監控與健康檢查

應用內建 Spring Boot Actuator，提供以下端點：

- **健康檢查**：`GET /api/actuator/health`
- **應用資訊**：`GET /api/actuator/info`
- **性能指標**：`GET /api/actuator/metrics`

## API 快速參考

| 端點 | 方法 | 說明 | 權限 |
|------|------|------|------|
| `/api/auth/login` | POST | 用戶登入 | 公開 |
| `/api/auth/refresh` | POST | 刷新 Token | 公開 |
| `/api/auth/logout` | POST | 用戶登出 | 認證 |
| `/api/auth/mfa/verify` | POST | MFA 驗證 | 公開 |
| `/api/visitors/apply` | POST | 發起訪客申請 | EMPLOYEE+ |
| `/api/visitors/applications` | GET | 查詢訪客申請 | 認證 |
| `/api/visitors/review/{id}` | POST | 審核訪客申請 | VISITOR_MANAGER+ |
| `/api/visitors/qr/{appId}` | GET | 生成 QR Code | 認證 |
| `/api/access/verify` | POST | 驗證 QR Code | 公開 |
| `/api/access/logs` | GET | 查詢門禁記錄 | SECURITY+ |

完整 API 文檔請參閱 [API 文檔](docs/api.md)

## 環境變數

### 資料庫配置

```bash
# MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DATABASE=smart_access
MYSQL_USERNAME=root
MYSQL_PASSWORD=password

# MongoDB
MONGODB_HOST=localhost
MONGODB_PORT=27017
MONGODB_DATABASE=smart_access
MONGODB_USERNAME=admin
MONGODB_PASSWORD=password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
```

### JWT 配置

```bash
JWT_SECRET=YourVerySecretKeyForJWTTokenGenerationMustBeLongEnough256Bits
```

### 郵件配置（MFA）

```bash
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
```

完整配置請參閱 `backend/src/main/resources/application.yml`

## 開發團隊

- 架構設計：System Architect
- 後端開發：Backend Developer
- 前端開發：Frontend Developer
- DevOps：DevOps Engineer

## 授權

Copyright © 2024 Smart Access Control System. All rights reserved.

## 聯絡資訊

- Issue Tracker：<repository-url>/issues
- Email：admin@smartaccess.com

---

**注意**：本系統為企業級門禁管理系統，請勿用於非法用途。生產環境部署前請務必：

1. 修改所有預設密碼
2. 配置正確的 JWT Secret
3. 啟用 HTTPS
4. 配置防火牆規則
5. 定期備份資料庫
6. 查看安全最佳實踐：[docs/security.md](docs/security.md)
