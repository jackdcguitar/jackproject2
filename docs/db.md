# 資料庫設計文檔

## 概述

本系統採用 **MySQL + MongoDB** 混合架構：
- **MySQL**：結構化資料（用戶、角色、權限）
- **MongoDB**：非結構化資料（訪客申請、QR Token、通行紀錄、風險紀錄）

---

## 一、MySQL 資料庫設計

### ER 圖

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : belongs
    roles ||--o{ role_permissions : has
    permissions ||--o{ role_permissions : belongs
    users ||--o{ audit_user_actions : performs
    users ||--o{ refresh_tokens : owns

    users {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar phone
        varchar full_name
        boolean enabled
        boolean account_non_locked
        datetime created_at
        datetime updated_at
        varchar created_by
        varchar updated_by
    }

    roles {
        bigint id PK
        varchar role_name UK
        varchar description
        datetime created_at
        datetime updated_at
    }

    permissions {
        bigint id PK
        varchar permission_code UK
        varchar resource
        varchar action
        varchar description
        datetime created_at
    }

    user_roles {
        bigint id PK
        bigint user_id FK
        bigint role_id FK
        datetime assigned_at
    }

    role_permissions {
        bigint id PK
        bigint role_id FK
        bigint permission_id FK
        datetime assigned_at
    }

    audit_user_actions {
        bigint id PK
        bigint user_id FK
        varchar action_type
        varchar resource
        varchar ip_address
        text details
        datetime action_time
    }

    refresh_tokens {
        bigint id PK
        bigint user_id FK
        varchar token UK
        datetime expires_at
        datetime created_at
        boolean revoked
    }
```

### 資料表說明

#### 1. users（用戶表）
- 儲存系統員工/管理員資料
- 支援 Spring Security 認證
- 包含基本資訊、啟用狀態、鎖定狀態

#### 2. roles（角色表）
- 定義系統角色（ADMIN、SECURITY、EMPLOYEE、VISITOR_MANAGER）
- 支援 RBAC 權限模型

#### 3. permissions（權限表）
- 細粒度權限控制
- 格式：resource:action（如 user:read, visitor:approve）

#### 4. user_roles（用戶角色關聯表）
- 多對多關聯
- 用戶可擁有多個角色

#### 5. role_permissions（角色權限關聯表）
- 多對多關聯
- 角色可擁有多個權限

#### 6. audit_user_actions（審計日誌）
- 記錄用戶操作行為
- 用於合規審計

#### 7. refresh_tokens（刷新令牌表）
- 儲存 JWT Refresh Token
- 支援令牌撤銷

---

## 二、MongoDB 資料庫設計

### Document Model 圖

```mermaid
graph TB
    subgraph MongoDB Collections
        VA[visitor_applications]
        VR[visitor_reviews]
        QT[qr_tokens]
        AL[access_logs]
        RR[risk_records]
    end

    subgraph visitor_applications Document
        VA1[_id: ObjectId]
        VA2[visitorName: String]
        VA3[visitorPhone: String]
        VA4[visitorCompany: String]
        VA5[purpose: String]
        VA6[visitDate: Date]
        VA7[hostUserId: Long MySQL]
        VA8[status: ENUM]
        VA9[createdAt: Date]
        VA10[updatedAt: Date]
    end

    subgraph visitor_reviews Document
        VR1[_id: ObjectId]
        VR2[applicationId: ObjectId]
        VR3[reviewerUserId: Long MySQL]
        VR4[action: ENUM]
        VR5[comment: String]
        VR6[reviewedAt: Date]
    end

    subgraph qr_tokens Document
        QT1[_id: ObjectId]
        QT2[tokenId: String UUID]
        QT3[userId: Long MySQL]
        QT4[visitorApplicationId: ObjectId]
        QT5[qrCodeData: String]
        QT6[validFrom: Date]
        QT7[validUntil: Date]
        QT8[used: Boolean]
        QT9[usedAt: Date]
        QT10[createdAt: Date]
    end

    subgraph access_logs Document
        AL1[_id: ObjectId]
        AL2[userId: Long MySQL]
        AL3[visitorApplicationId: ObjectId]
        AL4[qrTokenId: ObjectId]
        AL5[accessType: ENUM]
        AL6[location: String]
        AL7[deviceId: String]
        AL8[accessTime: Date]
        AL9[success: Boolean]
        AL10[failReason: String]
    end

    subgraph risk_records Document
        RR1[_id: ObjectId]
        RR2[userId: Long MySQL]
        RR3[riskType: ENUM]
        RR4[ipAddress: String]
        RR5[location: String]
        RR6[deviceFingerprint: String]
        RR7[severity: ENUM]
        RR8[details: Object]
        RR9[detectedAt: Date]
    end

    VA --> VA1
    VA --> VA7
    VR --> VR2
    VR --> VR3
    QT --> QT3
    QT --> QT4
    AL --> AL2
    AL --> AL3
    AL --> AL4
    RR --> RR2
```

### Collection 說明

#### 1. visitor_applications（訪客申請）
```json
{
  "_id": ObjectId("..."),
  "visitorName": "張三",
  "visitorPhone": "0912345678",
  "visitorEmail": "zhang@example.com",
  "visitorCompany": "ABC公司",
  "visitorIdNumber": "A123456789",
  "purpose": "商務洽談",
  "visitDate": ISODate("2025-11-20T09:00:00Z"),
  "visitDuration": 2,
  "hostUserId": 10,
  "status": "APPROVED",
  "createdAt": ISODate("2025-11-17T10:00:00Z"),
  "updatedAt": ISODate("2025-11-18T14:30:00Z")
}
```

**狀態枚舉**：
- PENDING：待審核
- APPROVED：已核准
- REJECTED：已拒絕
- CANCELLED：已取消
- EXPIRED：已過期

#### 2. visitor_reviews（審核紀錄）
```json
{
  "_id": ObjectId("..."),
  "applicationId": ObjectId("..."),
  "reviewerUserId": 5,
  "action": "APPROVED",
  "comment": "核准通過，請於9點前抵達",
  "reviewedAt": ISODate("2025-11-18T14:30:00Z")
}
```

**審核動作**：
- APPROVED：核准
- REJECTED：拒絕
- REQUEST_MORE_INFO：要求補充資料

#### 3. qr_tokens（QR Code Token）
```json
{
  "_id": ObjectId("..."),
  "tokenId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": 10,
  "visitorApplicationId": ObjectId("..."),
  "qrCodeData": "QRTOKEN:550e8400-e29b-41d4-a716-446655440000:67890",
  "validFrom": ISODate("2025-11-20T09:00:00Z"),
  "validUntil": ISODate("2025-11-20T17:00:00Z"),
  "used": false,
  "usedAt": null,
  "maxUses": 5,
  "useCount": 0,
  "createdAt": ISODate("2025-11-18T15:00:00Z")
}
```

#### 4. access_logs（通行紀錄）
```json
{
  "_id": ObjectId("..."),
  "userId": 10,
  "visitorApplicationId": ObjectId("..."),
  "qrTokenId": ObjectId("..."),
  "accessType": "VISITOR_ENTRY",
  "location": "大門入口",
  "deviceId": "GATE_01",
  "accessTime": ISODate("2025-11-20T09:15:00Z"),
  "success": true,
  "failReason": null,
  "metadata": {
    "temperature": 36.5,
    "photoUrl": "/uploads/access/202511200915.jpg"
  }
}
```

**通行類型**：
- EMPLOYEE_ENTRY：員工進入
- EMPLOYEE_EXIT：員工離開
- VISITOR_ENTRY：訪客進入
- VISITOR_EXIT：訪客離開

#### 5. risk_records（風險紀錄）
```json
{
  "_id": ObjectId("..."),
  "userId": 25,
  "riskType": "SUSPICIOUS_LOGIN",
  "ipAddress": "203.0.113.45",
  "location": "Beijing, China",
  "deviceFingerprint": "hash_of_device_info",
  "severity": "MEDIUM",
  "details": {
    "reason": "異地登入",
    "previousIp": "192.168.1.100",
    "previousLocation": "Taipei, Taiwan",
    "timeDifference": "30 minutes"
  },
  "detectedAt": ISODate("2025-11-17T12:30:00Z"),
  "resolved": false
}
```

**風險類型**：
- SUSPICIOUS_LOGIN：可疑登入
- MULTIPLE_FAILED_ATTEMPTS：多次失敗登入
- UNUSUAL_ACCESS_PATTERN：異常通行模式
- BLACKLISTED_IP：黑名單IP

**嚴重程度**：
- LOW：低
- MEDIUM：中
- HIGH：高
- CRITICAL：嚴重

---

## 三、跨資料庫關聯圖

```mermaid
graph LR
    subgraph MySQL
        U[users table]
        R[roles table]
        P[permissions table]
        A[audit_user_actions]
    end

    subgraph MongoDB
        VA[visitor_applications]
        VR[visitor_reviews]
        QT[qr_tokens]
        AL[access_logs]
        RR[risk_records]
    end

    U -->|hostUserId| VA
    U -->|reviewerUserId| VR
    U -->|userId| QT
    U -->|userId| AL
    U -->|userId| RR

    VA -->|applicationId| VR
    VA -->|visitorApplicationId| QT
    VA -->|visitorApplicationId| AL

    QT -->|qrTokenId| AL

    style MySQL fill:#e1f5ff
    style MongoDB fill:#ffe1f5
```

### 跨 DB 關聯邏輯

#### 1. 訪客申請流程
```
1. 員工（MySQL users.id = 10）發起訪客申請
   → MongoDB visitor_applications.hostUserId = 10

2. 主管（MySQL users.id = 5）審核
   → MongoDB visitor_reviews.reviewerUserId = 5

3. 核准後生成 QR Code
   → MongoDB qr_tokens.userId = 10
   → MongoDB qr_tokens.visitorApplicationId = ObjectId(...)
```

#### 2. 門禁通行流程
```
1. 掃描 QR Code
   → 查詢 MongoDB qr_tokens 驗證有效性
   → 取得 userId 和 visitorApplicationId

2. 記錄通行
   → MongoDB access_logs.userId = 10 (來自 MySQL)
   → MongoDB access_logs.visitorApplicationId = ObjectId(...)
   → MongoDB access_logs.qrTokenId = ObjectId(...)

3. 顯示時需要回填 MySQL 用戶資料
   → 從 MySQL 查詢 users.id = 10 取得員工姓名
```

#### 3. 風險偵測流程
```
1. 用戶登入時偵測異常
   → 寫入 MongoDB risk_records.userId = 25 (來自 MySQL)

2. 管理員查詢風險紀錄時
   → 從 MongoDB 讀取 risk_records
   → 根據 userId 從 MySQL 查詢用戶詳細資料
```

---

## 四、索引設計

### MySQL 索引

```sql
-- users
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_enabled ON users(enabled);

-- user_roles
CREATE INDEX idx_user_roles_user ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role_id);

-- role_permissions
CREATE INDEX idx_role_perms_role ON role_permissions(role_id);
CREATE INDEX idx_role_perms_perm ON role_permissions(permission_id);

-- audit_user_actions
CREATE INDEX idx_audit_user ON audit_user_actions(user_id);
CREATE INDEX idx_audit_time ON audit_user_actions(action_time);

-- refresh_tokens
CREATE INDEX idx_refresh_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_expires ON refresh_tokens(expires_at);
```

### MongoDB 索引

```javascript
// visitor_applications
db.visitor_applications.createIndex({ "hostUserId": 1 });
db.visitor_applications.createIndex({ "status": 1 });
db.visitor_applications.createIndex({ "visitDate": 1 });
db.visitor_applications.createIndex({ "createdAt": -1 });

// visitor_reviews
db.visitor_reviews.createIndex({ "applicationId": 1 });
db.visitor_reviews.createIndex({ "reviewerUserId": 1 });
db.visitor_reviews.createIndex({ "reviewedAt": -1 });

// qr_tokens
db.qr_tokens.createIndex({ "tokenId": 1 }, { unique: true });
db.qr_tokens.createIndex({ "userId": 1 });
db.qr_tokens.createIndex({ "visitorApplicationId": 1 });
db.qr_tokens.createIndex({ "validFrom": 1, "validUntil": 1 });
db.qr_tokens.createIndex({ "used": 1 });

// access_logs
db.access_logs.createIndex({ "userId": 1 });
db.access_logs.createIndex({ "visitorApplicationId": 1 });
db.access_logs.createIndex({ "qrTokenId": 1 });
db.access_logs.createIndex({ "accessTime": -1 });
db.access_logs.createIndex({ "accessType": 1, "accessTime": -1 });

// risk_records
db.risk_records.createIndex({ "userId": 1 });
db.risk_records.createIndex({ "riskType": 1 });
db.risk_records.createIndex({ "severity": 1 });
db.risk_records.createIndex({ "detectedAt": -1 });
db.risk_records.createIndex({ "resolved": 1 });
```

---

## 五、資料一致性策略

### 1. 事務處理
- **MySQL**：使用 MyBatis 的事務管理
- **MongoDB**：使用 Multi-Document Transactions（4.0+）
- **跨 DB**：使用應用層事務協調（Saga Pattern）

### 2. 資料同步
- MySQL 為主資料源（用戶資料）
- MongoDB 文件內儲存 userId（外鍵）
- 查詢時進行 JOIN 操作（應用層）

### 3. 資料冗餘
- MongoDB 文件可冗餘儲存常用的 MySQL 欄位（如 userName）
- 定期同步確保一致性

---

## 六、初始化腳本

### MySQL 初始化
見：`scripts/mysql-init.sql`

### MongoDB 初始化
見：`scripts/mongodb-init.js`
