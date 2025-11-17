# API 文檔

## 目錄

- [概述](#概述)
- [認證 API](#認證-api)
- [訪客管理 API](#訪客管理-api)
- [門禁 API](#門禁-api)
- [管理 API](#管理-api)
- [錯誤碼](#錯誤碼)

---

## 概述

### Base URL

```
http://localhost:8080/api
```

### 認證方式

除了公開端點外，所有 API 請求都需要在 Header 中包含 JWT Token：

```http
Authorization: Bearer {access_token}
```

### 通用響應格式

#### 成功響應

```json
{
  "success": true,
  "message": "操作成功",
  "data": { ... }
}
```

#### 錯誤響應

```json
{
  "success": false,
  "message": "錯誤訊息",
  "error": "ERROR_CODE",
  "timestamp": "2024-01-01T10:00:00Z"
}
```

### HTTP 狀態碼

| 狀態碼 | 說明 |
|--------|------|
| 200 | 成功 |
| 201 | 已創建 |
| 400 | 請求錯誤 |
| 401 | 未認證 |
| 403 | 權限不足 |
| 404 | 資源不存在 |
| 500 | 伺服器錯誤 |

---

## 認證 API

### 1. 用戶登入

發起登入請求，返回 JWT Token 或要求 MFA 驗證。

**端點**：`POST /auth/login`

**權限**：公開

**請求 Body**：

```json
{
  "username": "admin",
  "password": "admin123",
  "ipAddress": "192.168.1.100",
  "userAgent": "Mozilla/5.0...",
  "deviceId": "device-uuid-12345",
  "latitude": 25.0330,
  "longitude": 121.5654
}
```

**請求參數說明**：

| 欄位 | 類型 | 必填 | 說明 |
|------|------|------|------|
| username | String | 是 | 用戶名 |
| password | String | 是 | 密碼 |
| ipAddress | String | 否 | 客戶端 IP（用於風險偵測） |
| userAgent | String | 否 | User-Agent（用於風險偵測） |
| deviceId | String | 否 | 設備 ID（用於風險偵測） |
| latitude | Double | 否 | 緯度（用於風險偵測） |
| longitude | Double | 否 | 經度（用於風險偵測） |

**成功響應（低風險，無需 MFA）**：

```json
{
  "requireMfa": false,
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 3600
  },
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@smartaccess.com",
    "fullName": "系統管理員",
    "roles": ["ADMIN"]
  }
}
```

**成功響應（高風險，需要 MFA）**：

```json
{
  "requireMfa": true,
  "message": "已發送驗證碼到您的郵箱，請輸入驗證碼完成登入",
  "email": "a***@smartaccess.com"
}
```

**錯誤響應**：

```json
{
  "success": false,
  "message": "用戶名或密碼錯誤",
  "error": "INVALID_CREDENTIALS"
}
```

---

### 2. MFA 驗證

驗證郵件驗證碼並完成登入。

**端點**：`POST /auth/mfa/verify`

**權限**：公開

**請求 Body**：

```json
{
  "email": "admin@smartaccess.com",
  "code": "123456"
}
```

**成功響應**：

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@smartaccess.com",
    "fullName": "系統管理員",
    "roles": ["ADMIN"]
  }
}
```

**錯誤響應**：

```json
{
  "success": false,
  "message": "驗證碼錯誤或已過期",
  "error": "INVALID_MFA_CODE"
}
```

---

### 3. 刷新 Access Token

使用 Refresh Token 獲取新的 Access Token。

**端點**：`POST /auth/refresh`

**權限**：公開

**請求 Body**：

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**成功響應**：

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 3600
}
```

**錯誤響應**：

```json
{
  "success": false,
  "message": "Refresh Token 無效或已過期",
  "error": "INVALID_REFRESH_TOKEN"
}
```

---

### 4. 用戶登出

撤銷 Access Token 和 Refresh Token。

**端點**：`POST /auth/logout`

**權限**：已認證

**請求 Header**：

```http
Authorization: Bearer {access_token}
```

**成功響應**：

```json
{
  "success": true,
  "message": "登出成功"
}
```

---

## 訪客管理 API

### 1. 創建訪客申請

員工發起訪客申請。

**端點**：`POST /visitors/apply`

**權限**：EMPLOYEE, VISITOR_MANAGER, ADMIN

**請求 Body**：

```json
{
  "visitorName": "張三",
  "visitorEmail": "zhangsan@example.com",
  "visitorPhone": "0912345678",
  "visitorCompany": "ABC 公司",
  "visitPurpose": "商務洽談",
  "visitLocation": "會議室 A",
  "scheduledStartTime": "2024-01-15T14:00:00",
  "scheduledEndTime": "2024-01-15T16:00:00"
}
```

**請求參數說明**：

| 欄位 | 類型 | 必填 | 說明 |
|------|------|------|------|
| visitorName | String | 是 | 訪客姓名（2-50 字元） |
| visitorEmail | String | 是 | 訪客郵箱 |
| visitorPhone | String | 是 | 訪客電話 |
| visitorCompany | String | 否 | 訪客公司 |
| visitPurpose | String | 是 | 訪問目的 |
| visitLocation | String | 是 | 訪問地點 |
| scheduledStartTime | DateTime | 是 | 預計開始時間（ISO 8601） |
| scheduledEndTime | DateTime | 是 | 預計結束時間（ISO 8601） |

**成功響應**：

```json
{
  "success": true,
  "message": "訪客申請創建成功",
  "data": {
    "id": "65a1b2c3d4e5f6a7b8c9d0e1",
    "visitorName": "張三",
    "visitorEmail": "zhangsan@example.com",
    "visitorPhone": "0912345678",
    "visitorCompany": "ABC 公司",
    "hostUserId": 1,
    "hostName": "員工甲",
    "visitPurpose": "商務洽談",
    "visitLocation": "會議室 A",
    "scheduledStartTime": "2024-01-15T14:00:00Z",
    "scheduledEndTime": "2024-01-15T16:00:00Z",
    "status": "PENDING",
    "createdAt": "2024-01-10T10:00:00Z",
    "updatedAt": "2024-01-10T10:00:00Z"
  }
}
```

**錯誤響應**：

```json
{
  "success": false,
  "message": "結束時間必須晚於開始時間",
  "error": "INVALID_TIME_RANGE"
}
```

---

### 2. 查詢訪客申請列表

查詢訪客申請列表（支援分頁、篩選）。

**端點**：`GET /visitors/applications`

**權限**：已認證

**Query 參數**：

| 參數 | 類型 | 必填 | 說明 |
|------|------|------|------|
| status | String | 否 | 申請狀態（PENDING/APPROVED/REJECTED/CANCELLED） |
| hostUserId | Long | 否 | 接待人 ID |
| page | Integer | 否 | 頁碼（從 0 開始，預設 0） |
| size | Integer | 否 | 每頁數量（預設 10） |

**請求範例**：

```http
GET /api/visitors/applications?status=PENDING&page=0&size=10
Authorization: Bearer {access_token}
```

**成功響應**：

```json
{
  "success": true,
  "message": "查詢成功",
  "data": {
    "content": [
      {
        "id": "65a1b2c3d4e5f6a7b8c9d0e1",
        "visitorName": "張三",
        "visitorEmail": "zhangsan@example.com",
        "hostUserId": 1,
        "hostName": "員工甲",
        "visitPurpose": "商務洽談",
        "scheduledStartTime": "2024-01-15T14:00:00Z",
        "status": "PENDING",
        "createdAt": "2024-01-10T10:00:00Z"
      }
    ],
    "totalElements": 50,
    "totalPages": 5,
    "size": 10,
    "number": 0
  }
}
```

---

### 3. 查詢單個訪客申請

查詢訪客申請詳情。

**端點**：`GET /visitors/applications/{id}`

**權限**：已認證

**路徑參數**：

- `id`：訪客申請 ID（MongoDB ObjectId）

**請求範例**：

```http
GET /api/visitors/applications/65a1b2c3d4e5f6a7b8c9d0e1
Authorization: Bearer {access_token}
```

**成功響應**：

```json
{
  "success": true,
  "message": "查詢成功",
  "data": {
    "id": "65a1b2c3d4e5f6a7b8c9d0e1",
    "visitorName": "張三",
    "visitorEmail": "zhangsan@example.com",
    "visitorPhone": "0912345678",
    "visitorCompany": "ABC 公司",
    "hostUserId": 1,
    "hostName": "員工甲",
    "visitPurpose": "商務洽談",
    "visitLocation": "會議室 A",
    "scheduledStartTime": "2024-01-15T14:00:00Z",
    "scheduledEndTime": "2024-01-15T16:00:00Z",
    "status": "PENDING",
    "createdAt": "2024-01-10T10:00:00Z",
    "updatedAt": "2024-01-10T10:00:00Z"
  }
}
```

**錯誤響應**：

```json
{
  "success": false,
  "message": "申請不存在",
  "error": "APPLICATION_NOT_FOUND"
}
```

---

### 4. 審核訪客申請

訪客管理員審核訪客申請（通過或拒絕）。

**端點**：`POST /visitors/review/{id}`

**權限**：VISITOR_MANAGER, ADMIN

**路徑參數**：

- `id`：訪客申請 ID

**請求 Body**：

```json
{
  "status": "APPROVED",
  "reviewComment": "審核通過"
}
```

**請求參數說明**：

| 欄位 | 類型 | 必填 | 說明 |
|------|------|------|------|
| status | String | 是 | 審核結果（APPROVED/REJECTED） |
| reviewComment | String | 否 | 審核意見 |

**成功響應**：

```json
{
  "success": true,
  "message": "審核成功",
  "data": {
    "id": "65a1b2c3d4e5f6a7b8c9d0e2",
    "applicationId": "65a1b2c3d4e5f6a7b8c9d0e1",
    "reviewerId": 2,
    "reviewerName": "訪客管理員",
    "status": "APPROVED",
    "reviewComment": "審核通過",
    "reviewedAt": "2024-01-11T09:00:00Z"
  }
}
```

**錯誤響應**：

```json
{
  "success": false,
  "message": "該申請已被審核",
  "error": "ALREADY_REVIEWED"
}
```

---

### 5. 生成訪客 QR Code

為已審核通過的訪客申請生成 QR Code。

**端點**：`GET /visitors/qr/{appId}`

**權限**：已認證

**路徑參數**：

- `appId`：訪客申請 ID

**請求範例**：

```http
GET /api/visitors/qr/65a1b2c3d4e5f6a7b8c9d0e1
Authorization: Bearer {access_token}
```

**成功響應**：

返回 PNG 圖片（Content-Type: image/png）

**Header**：

```http
HTTP/1.1 200 OK
Content-Type: image/png
Content-Length: 12345
Content-Disposition: inline; filename=qrcode.png
```

**錯誤響應**：

```json
{
  "success": false,
  "message": "申請尚未審核通過",
  "error": "APPLICATION_NOT_APPROVED"
}
```

---

### 6. 獲取 QR Token 資訊

獲取 QR Token 的 JSON 資訊（用於測試或前端顯示）。

**端點**：`GET /visitors/qr/{appId}/info`

**權限**：已認證

**成功響應**：

```json
{
  "success": true,
  "message": "獲取成功",
  "data": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "visitorApplicationId": "65a1b2c3d4e5f6a7b8c9d0e1",
    "qrCodeData": "{\"tokenId\":\"550e8400-e29b-41d4-a716-446655440000\",\"visitorName\":\"張三\",\"validUntil\":\"2024-01-15T22:00:00Z\"}",
    "validFrom": "2024-01-15T14:00:00Z",
    "validUntil": "2024-01-15T22:00:00Z",
    "used": false,
    "createdAt": "2024-01-11T09:00:00Z"
  }
}
```

---

## 門禁 API

### 1. 驗證 QR Code

門禁設備掃描 QR Code 後調用此 API 驗證。

**端點**：`POST /access/verify`

**權限**：公開（門禁設備調用）

**請求 Body**：

```json
{
  "tokenId": "550e8400-e29b-41d4-a716-446655440000",
  "deviceId": "gate-001",
  "location": "大門"
}
```

**請求參數說明**：

| 欄位 | 類型 | 必填 | 說明 |
|------|------|------|------|
| tokenId | String | 是 | QR Token ID（UUID） |
| deviceId | String | 否 | 門禁設備 ID |
| location | String | 否 | 門禁位置 |

**成功響應（通行許可）**：

```json
{
  "granted": true,
  "message": "通行許可",
  "visitorName": "張三",
  "visitorCompany": "ABC 公司",
  "hostName": "員工甲",
  "visitPurpose": "商務洽談",
  "visitLocation": "會議室 A",
  "validUntil": "2024-01-15T22:00:00Z"
}
```

**失敗響應（拒絕通行）**：

```json
{
  "granted": false,
  "message": "QR Code 已過期",
  "reason": "TOKEN_EXPIRED"
}
```

**其他拒絕原因**：

| reason | 說明 |
|--------|------|
| TOKEN_NOT_FOUND | Token 不存在 |
| TOKEN_EXPIRED | Token 已過期 |
| TOKEN_ALREADY_USED | Token 已使用 |
| APPLICATION_NOT_APPROVED | 申請未審核通過 |
| TIME_NOT_VALID | 不在有效時間範圍內 |

---

### 2. 查詢門禁記錄

查詢門禁通行記錄（支援多條件篩選、分頁）。

**端點**：`GET /access/logs`

**權限**：SECURITY, ADMIN

**Query 參數**：

| 參數 | 類型 | 必填 | 說明 |
|------|------|------|------|
| userId | Long | 否 | 用戶 ID |
| visitorApplicationId | String | 否 | 訪客申請 ID |
| accessType | String | 否 | 通行類型（EMPLOYEE_ENTRY/EMPLOYEE_EXIT/VISITOR_ENTRY/VISITOR_EXIT） |
| success | Boolean | 否 | 是否成功 |
| startTime | DateTime | 否 | 開始時間（ISO 8601） |
| endTime | DateTime | 否 | 結束時間（ISO 8601） |
| page | Integer | 否 | 頁碼（預設 0） |
| size | Integer | 否 | 每頁數量（預設 20） |

**請求範例**：

```http
GET /api/access/logs?accessType=VISITOR_ENTRY&success=true&page=0&size=20
Authorization: Bearer {access_token}
```

**成功響應**：

```json
{
  "success": true,
  "message": "查詢成功",
  "data": {
    "content": [
      {
        "id": "65a1b2c3d4e5f6a7b8c9d0e3",
        "userId": null,
        "visitorApplicationId": "65a1b2c3d4e5f6a7b8c9d0e1",
        "accessType": "VISITOR_ENTRY",
        "deviceId": "gate-001",
        "location": "大門",
        "success": true,
        "failureReason": null,
        "accessTime": "2024-01-15T14:05:00Z",
        "ipAddress": "192.168.1.100"
      }
    ],
    "totalElements": 150,
    "totalPages": 8,
    "size": 20,
    "number": 0
  }
}
```

---

### 3. 查詢單個門禁記錄

查詢門禁記錄詳情。

**端點**：`GET /access/logs/{id}`

**權限**：SECURITY, ADMIN

**路徑參數**：

- `id`：門禁記錄 ID（MongoDB ObjectId）

**成功響應**：

```json
{
  "success": true,
  "message": "查詢成功",
  "data": {
    "id": "65a1b2c3d4e5f6a7b8c9d0e3",
    "userId": null,
    "visitorApplicationId": "65a1b2c3d4e5f6a7b8c9d0e1",
    "accessType": "VISITOR_ENTRY",
    "deviceId": "gate-001",
    "location": "大門",
    "success": true,
    "failureReason": null,
    "accessTime": "2024-01-15T14:05:00Z",
    "ipAddress": "192.168.1.100",
    "visitorDetails": {
      "name": "張三",
      "company": "ABC 公司",
      "purpose": "商務洽談"
    }
  }
}
```

---

### 4. 統計門禁數據

統計指定時間範圍內的門禁數據。

**端點**：`GET /access/logs/stats`

**權限**：SECURITY, ADMIN

**Query 參數**：

| 參數 | 類型 | 必填 | 說明 |
|------|------|------|------|
| startTime | DateTime | 是 | 開始時間（ISO 8601） |
| endTime | DateTime | 是 | 結束時間（ISO 8601） |

**請求範例**：

```http
GET /api/access/logs/stats?startTime=2024-01-01T00:00:00Z&endTime=2024-01-31T23:59:59Z
Authorization: Bearer {access_token}
```

**成功響應**：

```json
{
  "success": true,
  "message": "統計成功",
  "data": {
    "totalCount": 1500,
    "successCount": 1450,
    "failedCount": 50,
    "employeeCount": 1200,
    "visitorCount": 300,
    "startTime": "2024-01-01T00:00:00Z",
    "endTime": "2024-01-31T23:59:59Z"
  }
}
```

---

## 管理 API

### 1. 用戶管理

#### 1.1 查詢用戶列表

**端點**：`GET /admin/users`

**權限**：ADMIN

**Query 參數**：

- `page`：頁碼（預設 0）
- `size`：每頁數量（預設 10）

**成功響應**：

```json
{
  "success": true,
  "data": {
    "content": [
      {
        "id": 1,
        "username": "admin",
        "email": "admin@smartaccess.com",
        "fullName": "系統管理員",
        "enabled": true,
        "accountNonLocked": true,
        "roles": ["ADMIN"],
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ],
    "totalElements": 50,
    "totalPages": 5
  }
}
```

#### 1.2 創建用戶

**端點**：`POST /admin/users`

**權限**：ADMIN

**請求 Body**：

```json
{
  "username": "newuser",
  "email": "newuser@smartaccess.com",
  "password": "Password123!",
  "fullName": "新用戶",
  "phone": "0912345678",
  "roleIds": [3]
}
```

**成功響應**：

```json
{
  "success": true,
  "message": "用戶創建成功",
  "data": {
    "id": 10,
    "username": "newuser",
    "email": "newuser@smartaccess.com",
    "fullName": "新用戶"
  }
}
```

#### 1.3 更新用戶

**端點**：`PUT /admin/users/{id}`

**權限**：ADMIN

**請求 Body**：

```json
{
  "email": "updated@smartaccess.com",
  "fullName": "更新後的姓名",
  "phone": "0987654321",
  "enabled": true
}
```

#### 1.4 刪除用戶

**端點**：`DELETE /admin/users/{id}`

**權限**：ADMIN

**成功響應**：

```json
{
  "success": true,
  "message": "用戶已刪除"
}
```

---

### 2. 角色管理

#### 2.1 查詢角色列表

**端點**：`GET /admin/roles`

**權限**：ADMIN

**成功響應**：

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roleName": "ADMIN",
      "description": "系統管理員，擁有所有權限",
      "permissions": [
        {
          "id": 1,
          "permissionCode": "user:read",
          "description": "查看用戶"
        }
      ]
    }
  ]
}
```

#### 2.2 賦予用戶角色

**端點**：`POST /admin/users/{userId}/roles/{roleId}`

**權限**：ADMIN

**成功響應**：

```json
{
  "success": true,
  "message": "角色已賦予"
}
```

#### 2.3 移除用戶角色

**端點**：`DELETE /admin/users/{userId}/roles/{roleId}`

**權限**：ADMIN

---

## 錯誤碼

### 認證相關

| 錯誤碼 | HTTP 狀態 | 說明 |
|--------|-----------|------|
| INVALID_CREDENTIALS | 401 | 用戶名或密碼錯誤 |
| ACCOUNT_LOCKED | 403 | 帳號已鎖定 |
| ACCOUNT_DISABLED | 403 | 帳號已停用 |
| INVALID_TOKEN | 401 | Token 無效 |
| TOKEN_EXPIRED | 401 | Token 已過期 |
| INVALID_REFRESH_TOKEN | 401 | Refresh Token 無效 |
| INVALID_MFA_CODE | 401 | MFA 驗證碼錯誤 |
| MFA_CODE_EXPIRED | 401 | MFA 驗證碼已過期 |

### 訪客管理相關

| 錯誤碼 | HTTP 狀態 | 說明 |
|--------|-----------|------|
| APPLICATION_NOT_FOUND | 404 | 訪客申請不存在 |
| APPLICATION_NOT_APPROVED | 400 | 申請尚未審核通過 |
| ALREADY_REVIEWED | 400 | 該申請已被審核 |
| INVALID_TIME_RANGE | 400 | 時間範圍無效 |

### 門禁相關

| 錯誤碼 | HTTP 狀態 | 說明 |
|--------|-----------|------|
| TOKEN_NOT_FOUND | 404 | QR Token 不存在 |
| TOKEN_EXPIRED | 400 | QR Token 已過期 |
| TOKEN_ALREADY_USED | 400 | QR Token 已使用 |
| TIME_NOT_VALID | 400 | 不在有效時間範圍內 |

### 權限相關

| 錯誤碼 | HTTP 狀態 | 說明 |
|--------|-----------|------|
| FORBIDDEN | 403 | 權限不足 |
| UNAUTHORIZED | 401 | 未認證 |

### 通用錯誤

| 錯誤碼 | HTTP 狀態 | 說明 |
|--------|-----------|------|
| BAD_REQUEST | 400 | 請求參數錯誤 |
| INTERNAL_SERVER_ERROR | 500 | 伺服器內部錯誤 |
| RESOURCE_NOT_FOUND | 404 | 資源不存在 |
| VALIDATION_ERROR | 400 | 資料驗證失敗 |

---

## 附錄：完整 cURL 範例

### 登入

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123",
    "ipAddress": "192.168.1.100"
  }'
```

### 訪問受保護資源

```bash
curl -X GET http://localhost:8080/api/visitors/applications \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 創建訪客申請

```bash
curl -X POST http://localhost:8080/api/visitors/apply \
  -H "Authorization: Bearer {access_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "visitorName": "張三",
    "visitorEmail": "zhangsan@example.com",
    "visitorPhone": "0912345678",
    "visitPurpose": "商務洽談",
    "visitLocation": "會議室 A",
    "scheduledStartTime": "2024-01-15T14:00:00",
    "scheduledEndTime": "2024-01-15T16:00:00"
  }'
```

### 審核訪客申請

```bash
curl -X POST http://localhost:8080/api/visitors/review/65a1b2c3d4e5f6a7b8c9d0e1 \
  -H "Authorization: Bearer {access_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "APPROVED",
    "reviewComment": "審核通過"
  }'
```

### 下載 QR Code

```bash
curl -X GET http://localhost:8080/api/visitors/qr/65a1b2c3d4e5f6a7b8c9d0e1 \
  -H "Authorization: Bearer {access_token}" \
  -o qrcode.png
```

### 驗證 QR Code

```bash
curl -X POST http://localhost:8080/api/access/verify \
  -H "Content-Type: application/json" \
  -d '{
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "deviceId": "gate-001",
    "location": "大門"
  }'
```

---

**相關文檔**：
- [系統架構](architecture.md)
- [安全設計](security.md)
- [部署指南](deploy.md)
