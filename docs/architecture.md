# 系統架構文檔

## 目錄

- [系統架構概述](#系統架構概述)
- [系統架構圖](#系統架構圖)
- [技術棧詳細說明](#技術棧詳細說明)
- [資料流程](#資料流程)
- [QR Code 流程](#qr-code-流程)
- [系統組件說明](#系統組件說明)
- [資料庫設計](#資料庫設計)

---

## 系統架構概述

Smart Access Control System 採用**微服務架構**，基於 **Spring Boot 3.2** 框架，整合多種資料儲存技術，實現高性能、高可用的企業級門禁管理系統。

### 設計原則

1. **分層架構**：Controller → Service → Repository/Mapper
2. **混合資料庫**：MySQL（結構化資料）+ MongoDB（半結構化資料）+ Redis（快取）
3. **無狀態認證**：基於 JWT 的無狀態認證機制
4. **安全優先**：多層安全防護（JWT + MFA + RBAC + 風險偵測）
5. **容器化部署**：Docker + Kubernetes 支援
6. **水平擴展**：無狀態設計，支援多實例部署

---

## 系統架構圖

```mermaid
graph TB
    subgraph "客戶端層"
        A[Web 前端<br/>React/Vue]
        B[門禁設備]
        C[行動裝置]
    end

    subgraph "負載均衡層"
        D[Nginx/Ingress]
    end

    subgraph "應用層"
        E[Spring Boot<br/>Backend Service]
        E1[Controller]
        E2[Service]
        E3[Security Filter]
    end

    subgraph "認證授權層"
        F[JWT Provider]
        G[Spring Security]
        H[MFA Service]
        I[Risk Detection]
    end

    subgraph "資料存取層"
        J[MyBatis<br/>MySQL Mapper]
        K[Spring Data<br/>MongoDB Repository]
        L[Redis Template]
    end

    subgraph "資料儲存層"
        M[(MySQL 8.0<br/>用戶/角色/權限)]
        N[(MongoDB 7.0<br/>訪客/QR/記錄)]
        O[(Redis 7.x<br/>快取/Session)]
    end

    subgraph "外部服務"
        P[Email Server<br/>MFA 驗證碼]
        Q[QR Code Generator<br/>ZXing]
    end

    A --> D
    B --> D
    C --> D
    D --> E
    E --> E1
    E1 --> E3
    E3 --> G
    G --> F
    E1 --> E2
    E2 --> F
    E2 --> H
    E2 --> I
    E2 --> J
    E2 --> K
    E2 --> L
    E2 --> Q
    H --> P
    J --> M
    K --> N
    L --> O

    style A fill:#e1f5ff
    style B fill:#e1f5ff
    style C fill:#e1f5ff
    style E fill:#fff4e1
    style M fill:#ffe1e1
    style N fill:#ffe1e1
    style O fill:#ffe1e1
    style F fill:#e1ffe1
    style G fill:#e1ffe1
```

---

## 技術棧詳細說明

### 1. 後端框架層

#### Spring Boot 3.2.0

- **用途**：核心應用框架
- **特性**：
  - 自動配置（Auto-configuration）
  - 內建 Tomcat 容器
  - Production-ready 特性（Actuator）
  - 簡化依賴管理

#### Spring Security 6.x

- **用途**：安全框架
- **功能**：
  - JWT 認證過濾器
  - 基於角色的存取控制（RBAC）
  - CORS 配置
  - Session 管理（Stateless）
  - 密碼加密（BCrypt）

### 2. 資料存取層

#### MyBatis 3.0.3

- **用途**：MySQL ORM 框架
- **優勢**：
  - SQL 與程式碼分離（XML Mapper）
  - 靈活的 SQL 控制
  - 支援複雜查詢
  - 效能優異
- **使用場景**：
  - 用戶管理（users 表）
  - 角色權限（roles、permissions 表）
  - 審計日誌（audit_user_actions 表）
  - Refresh Token（refresh_tokens 表）

#### Spring Data MongoDB 3.x

- **用途**：MongoDB 資料存取
- **優勢**：
  - 自動化 Repository
  - 豐富的查詢方法
  - 支援分頁、排序
  - 索引自動建立
- **使用場景**：
  - 訪客申請（visitor_applications）
  - QR Token（qr_tokens）
  - 門禁記錄（access_logs）
  - 風險記錄（risk_records）
  - 訪客審核（visitor_reviews）

#### Spring Data Redis 3.x

- **用途**：Redis 快取
- **功能**：
  - MFA 驗證碼快取
  - 失敗登入次數記錄
  - IP 黑名單
  - Token 黑名單
  - Session 資料
- **配置**：
  - Lettuce 連接池
  - 序列化：JSON

### 3. 安全層

#### JWT (jjwt 0.12.3)

- **用途**：Token 生成與驗證
- **Token 類型**：
  - Access Token：1 小時有效期
  - Refresh Token：7 天有效期
- **加密算法**：HS256
- **Claims**：
  ```json
  {
    "userId": 1,
    "username": "admin",
    "email": "admin@example.com",
    "type": "access",
    "iss": "smart-access-control",
    "iat": 1234567890,
    "exp": 1234571490
  }
  ```

#### ZXing 3.5.2

- **用途**：QR Code 生成
- **格式**：PNG
- **尺寸**：300x300 像素
- **內容**：JSON 格式的 QR Token 資料

### 4. 工具庫

#### Lombok 1.18.30

- **用途**：減少樣板程式碼
- **使用註解**：
  - `@Data`：自動生成 getter/setter
  - `@Builder`：Builder 模式
  - `@Slf4j`：Logger
  - `@RequiredArgsConstructor`：構造器注入

#### MapStruct 1.5.5

- **用途**：物件映射
- **優勢**：編譯期生成程式碼，效能優異

---

## 資料流程

### 1. 用戶登入流程

```mermaid
sequenceDiagram
    participant U as 用戶
    participant F as 前端
    participant C as Controller
    participant S as AuthService
    participant R as RiskDetection
    participant M as MfaService
    participant J as JwtProvider
    participant DB as MySQL
    participant Cache as Redis

    U->>F: 輸入帳號密碼
    F->>C: POST /auth/login
    C->>S: login(request)
    S->>DB: 查詢用戶資訊
    DB-->>S: 用戶資料
    S->>S: 驗證密碼

    alt 密碼正確
        S->>R: detectRisk(user, request)
        R->>Cache: 檢查失敗次數
        R->>Cache: 檢查 IP 黑名單
        R-->>S: RiskAssessment

        alt 高風險 (score >= 30)
            S->>M: sendMfaCode(email)
            M->>Cache: 儲存驗證碼
            M-->>S: 驗證碼已發送
            S-->>C: LoginResponse(requireMfa=true)
            C-->>F: 需要 MFA
            F-->>U: 請輸入驗證碼

            U->>F: 輸入驗證碼
            F->>C: POST /auth/mfa/verify
            C->>S: verifyMfa(request)
            S->>Cache: 驗證驗證碼

            alt 驗證碼正確
                S->>J: generateAccessToken(user)
                J-->>S: access_token
                S->>J: generateRefreshToken(user)
                J-->>S: refresh_token
                S->>DB: 儲存 refresh_token
                S->>Cache: 清除失敗次數
                S-->>C: TokenResponse
                C-->>F: Token
                F-->>U: 登入成功
            else 驗證碼錯誤
                S-->>C: 驗證失敗
                C-->>F: 錯誤訊息
            end
        else 低風險
            S->>J: generateAccessToken(user)
            S->>J: generateRefreshToken(user)
            S->>DB: 儲存 refresh_token
            S->>Cache: 清除失敗次數
            S-->>C: TokenResponse
            C-->>F: Token
            F-->>U: 登入成功
        end
    else 密碼錯誤
        S->>Cache: 記錄失敗次數
        S-->>C: 認證失敗
        C-->>F: 錯誤訊息
        F-->>U: 登入失敗
    end
```

### 2. API 請求流程

```mermaid
sequenceDiagram
    participant C as Client
    participant F as JwtAuthFilter
    participant J as JwtProvider
    participant U as UserDetailsService
    participant Controller
    participant Service
    participant DB as Database

    C->>F: HTTP Request (Authorization: Bearer token)
    F->>F: 提取 JWT Token
    F->>J: validateToken(token)

    alt Token 有效
        J-->>F: true
        F->>J: getUserIdFromToken(token)
        J-->>F: userId
        F->>U: loadUserById(userId)
        U->>DB: 查詢用戶資訊
        DB-->>U: User + Roles + Permissions
        U-->>F: UserDetails
        F->>F: 建立 Authentication
        F->>Controller: 繼續請求
        Controller->>Service: 業務處理
        Service->>DB: 資料操作
        DB-->>Service: 結果
        Service-->>Controller: 結果
        Controller-->>C: HTTP Response
    else Token 無效/過期
        J-->>F: false
        F-->>C: 401 Unauthorized
    end
```

---

## QR Code 流程

### QR Code 生成與驗證流程

```mermaid
sequenceDiagram
    participant E as 員工
    participant VM as 訪客管理員
    participant V as 訪客
    participant D as 門禁設備
    participant API as Backend API
    participant Mongo as MongoDB
    participant QR as QrCodeService

    E->>API: POST /visitors/apply<br/>(創建訪客申請)
    API->>Mongo: 儲存申請
    Mongo-->>API: applicationId
    API-->>E: 申請已提交

    E->>API: 通知管理員審核
    VM->>API: GET /visitors/applications<br/>(查詢待審核申請)
    API->>Mongo: 查詢申請列表
    Mongo-->>API: 申請列表
    API-->>VM: 顯示申請

    VM->>API: POST /visitors/review/{id}<br/>(審核通過)
    API->>Mongo: 更新申請狀態=APPROVED
    Mongo-->>API: 更新成功
    API-->>VM: 審核成功

    VM->>API: GET /visitors/qr/{appId}<br/>(生成 QR Code)
    API->>Mongo: 創建 QrToken
    Note over API,Mongo: QrToken {<br/>  tokenId: uuid,<br/>  appId: xxx,<br/>  validFrom: now,<br/>  validUntil: now+8h,<br/>  used: false<br/>}
    Mongo-->>API: qrToken
    API->>QR: generateQRCodeImage(data)
    QR-->>API: PNG 圖片
    API-->>VM: QR Code 圖片
    VM->>VM: 傳送給訪客
    VM-->>V: QR Code

    Note over V,D: 訪客到達門禁

    V->>D: 出示 QR Code
    D->>D: 掃描 QR Code
    D->>API: POST /access/verify<br/>{tokenId, deviceId}
    API->>Mongo: 查詢 QrToken

    alt Token 存在且有效
        Mongo-->>API: qrToken
        API->>API: 驗證時間範圍
        API->>API: 檢查是否已使用
        API->>Mongo: 查詢訪客申請
        Mongo-->>API: application
        API->>API: 檢查申請狀態=APPROVED

        alt 所有驗證通過
            API->>Mongo: 更新 QrToken.used=true
            API->>Mongo: 記錄 AccessLog
            API-->>D: {granted: true}
            D->>D: 開門
            D-->>V: 通行
        else 驗證失敗
            API->>Mongo: 記錄 AccessLog(失敗)
            API-->>D: {granted: false, reason}
            D-->>V: 拒絕通行
        end
    else Token 不存在/過期
        API->>Mongo: 記錄 AccessLog(失敗)
        API-->>D: {granted: false}
        D-->>V: 拒絕通行
    end
```

---

## 系統組件說明

### 1. Controller 層

| 控制器 | 路徑 | 職責 |
|--------|------|------|
| AuthController | /auth/* | 認證相關（登入、登出、刷新、MFA） |
| VisitorController | /visitors/* | 訪客管理（申請、審核、QR Code 生成） |
| AccessController | /access/* | 門禁控制（驗證、記錄查詢、統計） |
| AdminController | /admin/* | 系統管理（用戶、角色、權限管理） |

### 2. Service 層

| 服務 | 職責 |
|------|------|
| AuthService | 登入、登出、Token 管理 |
| MfaService | MFA 驗證碼生成、驗證、郵件發送 |
| VisitorService | 訪客申請、審核、QR Token 生成 |
| QrCodeService | QR Code 圖片生成 |
| RiskDetectionService | 風險評估、異常偵測 |
| UserService | 用戶 CRUD |
| RoleService | 角色權限管理 |

### 3. Security 層

| 組件 | 職責 |
|------|------|
| JwtAuthenticationFilter | JWT Token 攔截與驗證 |
| JwtProvider | JWT Token 生成與解析 |
| CustomUserDetailsService | 載入用戶詳情與權限 |
| SecurityConfig | Security Filter Chain 配置 |

### 4. Repository/Mapper 層

**MySQL (MyBatis Mapper)**：
- UserMapper：用戶 CRUD
- RoleMapper：角色 CRUD
- PermissionMapper：權限 CRUD
- AuditMapper：審計日誌
- RefreshTokenMapper：Refresh Token

**MongoDB (Spring Data Repository)**：
- VisitorApplicationRepository：訪客申請
- VisitorReviewRepository：訪客審核
- QrTokenRepository：QR Token
- AccessLogRepository：門禁記錄
- RiskRecordRepository：風險記錄

---

## 資料庫設計

### MySQL 資料庫（關聯式資料）

#### 用戶相關表

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : has
    roles ||--o{ role_permissions : has
    permissions ||--o{ role_permissions : has
    users ||--o{ audit_user_actions : logs
    users ||--o{ refresh_tokens : has

    users {
        BIGINT id PK
        VARCHAR username UK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR phone
        VARCHAR full_name
        BOOLEAN enabled
        BOOLEAN account_non_locked
        DATETIME created_at
        DATETIME updated_at
    }

    roles {
        BIGINT id PK
        VARCHAR role_name UK
        VARCHAR description
        DATETIME created_at
    }

    permissions {
        BIGINT id PK
        VARCHAR permission_code UK
        VARCHAR resource
        VARCHAR action
        VARCHAR description
    }

    user_roles {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT role_id FK
        DATETIME assigned_at
    }

    role_permissions {
        BIGINT id PK
        BIGINT role_id FK
        BIGINT permission_id FK
        DATETIME assigned_at
    }

    audit_user_actions {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR action_type
        VARCHAR resource
        VARCHAR ip_address
        TEXT details
        DATETIME action_time
    }

    refresh_tokens {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR token UK
        DATETIME expires_at
        BOOLEAN revoked
        DATETIME created_at
    }
```

### MongoDB 資料庫（文檔資料）

#### 訪客相關集合

**visitor_applications**（訪客申請）：
```javascript
{
  _id: ObjectId,
  visitorName: String,          // 訪客姓名
  visitorEmail: String,          // 訪客郵箱
  visitorPhone: String,          // 訪客電話
  visitorCompany: String,        // 訪客公司
  hostUserId: Long,              // 接待人 ID
  hostName: String,              // 接待人姓名
  visitPurpose: String,          // 訪問目的
  visitLocation: String,         // 訪問地點
  scheduledStartTime: DateTime,  // 預計開始時間
  scheduledEndTime: DateTime,    // 預計結束時間
  status: String,                // 狀態：PENDING/APPROVED/REJECTED/CANCELLED
  createdAt: DateTime,
  updatedAt: DateTime,
  createdBy: Long
}
```

**qr_tokens**（QR Token）：
```javascript
{
  _id: ObjectId,
  tokenId: String(UUID),         // Token ID
  visitorApplicationId: String,  // 關聯的訪客申請 ID
  qrCodeData: String(JSON),      // QR Code 資料
  validFrom: DateTime,           // 有效開始時間
  validUntil: DateTime,          // 有效結束時間
  used: Boolean,                 // 是否已使用
  usedAt: DateTime,              // 使用時間
  createdAt: DateTime
}
```

**access_logs**（門禁記錄）：
```javascript
{
  _id: ObjectId,
  userId: Long,                  // 用戶 ID（員工門禁）
  visitorApplicationId: String,  // 訪客申請 ID（訪客門禁）
  accessType: String,            // EMPLOYEE_ENTRY/EMPLOYEE_EXIT/VISITOR_ENTRY/VISITOR_EXIT
  deviceId: String,              // 門禁設備 ID
  location: String,              // 門禁位置
  success: Boolean,              // 是否成功
  failureReason: String,         // 失敗原因
  accessTime: DateTime,          // 通行時間
  ipAddress: String
}
```

**risk_records**（風險記錄）：
```javascript
{
  _id: ObjectId,
  userId: Long,
  riskType: String,              // BLACKLISTED_IP/MULTIPLE_FAILED_ATTEMPTS/SUSPICIOUS_LOGIN/LOCATION_MISMATCH
  ipAddress: String,
  severity: String,              // LOW/MEDIUM/HIGH/CRITICAL
  details: Object,               // 詳細資訊
  detectedAt: DateTime,
  resolved: Boolean,
  resolvedAt: DateTime,
  resolvedBy: Long
}
```

### Redis 資料結構

| Key 格式 | 類型 | 用途 | TTL |
|----------|------|------|-----|
| `mfa:code:{email}` | String | MFA 驗證碼 | 5 分鐘 |
| `login:attempt:{userId}` | String | 登入失敗次數 | 15 分鐘 |
| `blacklist:ip:{ip}` | String | IP 黑名單 | 永久 |
| `token:blacklist:{token}` | String | Token 黑名單 | Token 過期時間 |
| `user:devices:{userId}` | Set | 用戶已知設備 | 30 天 |
| `user:last:location:{userId}` | String | 上次登入位置 | 30 天 |

---

## 效能優化

### 1. 資料庫優化

- **MySQL**：
  - 索引優化（username、email、role_name 等）
  - HikariCP 連接池
  - 慢查詢監控

- **MongoDB**：
  - 自動索引建立
  - 查詢優化（投影、分頁）
  - 複合索引（status + hostUserId）

- **Redis**：
  - Lettuce 連接池
  - 適當的 TTL 設定
  - 批量操作

### 2. 應用層優化

- **快取策略**：
  - MFA 驗證碼快取
  - 用戶權限快取
  - 頻繁查詢資料快取

- **非同步處理**：
  - 郵件發送（MFA）
  - 審計日誌寫入
  - 風險記錄

### 3. 安全性能平衡

- JWT Token 過期時間平衡（安全 vs 使用體驗）
- MFA 觸發條件優化（風險分數閾值）
- 密碼加密強度（BCrypt rounds）

---

## 可擴展性

### 水平擴展

- **無狀態設計**：JWT Token，無 Session 依賴
- **資料庫連接池**：支援多實例連接
- **Redis 共享快取**：多實例共享狀態

### 垂直擴展

- **JVM 調優**：合理設定 Heap Size
- **連接池調整**：根據負載調整大小
- **資料庫優化**：索引、查詢優化

---

## 監控與維運

### 健康檢查

```yaml
/actuator/health:
  - MySQL 連接狀態
  - MongoDB 連接狀態
  - Redis 連接狀態
  - 磁碟空間
  - 記憶體使用
```

### 監控指標

- **應用指標**：請求數、響應時間、錯誤率
- **資料庫指標**：連接池使用率、慢查詢
- **快取指標**：命中率、記憶體使用
- **安全指標**：失敗登入次數、MFA 觸發率、風險事件

---

**下一步**：查看 [安全設計文檔](security.md) 了解詳細的安全機制。
