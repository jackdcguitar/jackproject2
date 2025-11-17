# 安全設計文檔

## 目錄

- [安全架構概述](#安全架構概述)
- [JWT 認證機制](#jwt-認證機制)
- [多因子認證 (MFA)](#多因子認證-mfa)
- [RBAC 權限模型](#rbac-權限模型)
- [Spring Security Filter Chain](#spring-security-filter-chain)
- [Token 管理](#token-管理)
- [風險偵測機制](#風險偵測機制)
- [安全最佳實踐](#安全最佳實踐)

---

## 安全架構概述

Smart Access Control System 採用**多層安全防護**架構，從認證、授權、風險偵測到審計日誌，全方位保障系統安全。

### 安全層次

```
┌─────────────────────────────────────┐
│      1. 網路層安全（HTTPS/TLS）      │
├─────────────────────────────────────┤
│      2. 應用層防護（CORS/CSRF）      │
├─────────────────────────────────────┤
│      3. 認證層（JWT + MFA）          │
├─────────────────────────────────────┤
│      4. 授權層（RBAC）               │
├─────────────────────────────────────┤
│      5. 風險偵測（異常行為偵測）      │
├─────────────────────────────────────┤
│      6. 審計層（操作日誌記錄）        │
└─────────────────────────────────────┘
```

### 核心安全特性

1. **JWT 無狀態認證**：避免 Session 管理的複雜性
2. **雙 Token 機制**：Access Token（短期）+ Refresh Token（長期）
3. **多因子認證**：高風險操作需要郵件驗證碼
4. **細粒度權限控制**：基於資源和操作的權限模型
5. **智慧風險偵測**：IP、地理位置、設備、時間等多維度分析
6. **完整審計追蹤**：所有敏感操作都有記錄

---

## JWT 認證機制

### JWT 認證流程

```mermaid
sequenceDiagram
    participant U as 用戶
    participant C as Client
    participant F as JwtAuthFilter
    participant J as JwtProvider
    participant S as UserDetailsService
    participant DB as MySQL
    participant API as Protected API

    Note over U,C: 1. 登入階段
    U->>C: 輸入帳號密碼
    C->>API: POST /auth/login
    API->>DB: 驗證用戶
    DB-->>API: 用戶資料
    API->>J: generateAccessToken(user)
    J-->>API: access_token (1小時)
    API->>J: generateRefreshToken(user)
    J-->>API: refresh_token (7天)
    API->>DB: 儲存 refresh_token
    API-->>C: { access_token, refresh_token }
    C->>C: 儲存 tokens

    Note over U,C: 2. 訪問受保護資源
    C->>F: GET /api/visitors<br/>Authorization: Bearer {access_token}
    F->>F: 提取 token
    F->>J: validateToken(token)
    J->>J: 驗證簽名、過期時間

    alt Token 有效
        J-->>F: true
        F->>J: getUserIdFromToken(token)
        J-->>F: userId
        F->>S: loadUserById(userId)
        S->>DB: SELECT user, roles, permissions
        DB-->>S: UserDetails
        S-->>F: UserDetails (含權限)
        F->>F: 建立 Authentication
        F->>F: SecurityContextHolder.setAuth()
        F->>API: 繼續執行
        API->>API: @PreAuthorize 權限檢查
        API-->>C: Response Data
    else Token 無效/過期
        J-->>F: false
        F-->>C: 401 Unauthorized
        C->>API: POST /auth/refresh<br/>{ refresh_token }
        API->>DB: 驗證 refresh_token
        alt Refresh Token 有效
            API->>J: generateAccessToken(user)
            J-->>API: new_access_token
            API-->>C: { access_token }
            C->>C: 更新 access_token
            C->>F: 重試請求（new token）
        else Refresh Token 無效
            API-->>C: 401 需要重新登入
            C-->>U: 跳轉登入頁
        end
    end
```

### JWT Token 結構

#### Access Token

```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "userId": 1,
    "username": "admin",
    "email": "admin@smartaccess.com",
    "type": "access",
    "iss": "smart-access-control",
    "sub": "1",
    "iat": 1700000000,
    "exp": 1700003600
  },
  "signature": "..."
}
```

#### Refresh Token

```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "userId": 1,
    "username": "admin",
    "type": "refresh",
    "iss": "smart-access-control",
    "sub": "1",
    "iat": 1700000000,
    "exp": 1700604800
  },
  "signature": "..."
}
```

### JWT 配置

```yaml
app:
  jwt:
    secret: YourVerySecretKeyForJWTTokenGenerationMustBeLongEnough256Bits
    access-token-expiration: 3600000      # 1 小時
    refresh-token-expiration: 604800000   # 7 天
    issuer: smart-access-control
```

### Token 驗證流程

```mermaid
flowchart TD
    A[收到 HTTP Request] --> B{Header 包含<br/>Authorization?}
    B -->|否| Z[拒絕訪問<br/>401]
    B -->|是| C[提取 Bearer Token]
    C --> D{Token 格式正確?}
    D -->|否| Z
    D -->|是| E{簽名驗證通過?}
    E -->|否| Z
    E -->|是| F{Token 未過期?}
    F -->|否| Z
    F -->|是| G{Token 未被撤銷?}
    G -->|否| Z
    G -->|是| H[從 Token 提取 userId]
    H --> I[載入用戶資訊]
    I --> J[建立 Authentication]
    J --> K[設定 SecurityContext]
    K --> L[繼續執行請求]
```

---

## 多因子認證 (MFA)

### MFA 流程

```mermaid
sequenceDiagram
    participant U as 用戶
    participant C as Client
    participant Auth as AuthService
    participant Risk as RiskDetection
    participant MFA as MfaService
    participant Email as Email Server
    participant Redis as Redis Cache
    participant DB as MySQL

    Note over U,C: 步驟 1：登入
    U->>C: 輸入帳號密碼
    C->>Auth: POST /auth/login
    Auth->>DB: 驗證密碼
    DB-->>Auth: 密碼正確

    Note over Auth,Risk: 步驟 2：風險評估
    Auth->>Risk: detectRisk(user, request)
    Risk->>Redis: 檢查失敗次數
    Risk->>Redis: 檢查 IP 黑名單
    Risk->>Risk: 計算風險分數
    Risk-->>Auth: RiskAssessment { score: 45, requireMfa: true }

    Note over Auth,Email: 步驟 3：發送 MFA 驗證碼
    Auth->>MFA: sendMfaCode(email)
    MFA->>MFA: 生成 6 位數字驗證碼
    MFA->>Redis: 儲存驗證碼 (TTL 5分鐘)
    MFA->>Email: 發送郵件
    Email-->>U: 📧 驗證碼: 123456
    MFA-->>Auth: 驗證碼已發送
    Auth-->>C: LoginResponse { requireMfa: true, message: "請輸入郵件驗證碼" }
    C-->>U: 顯示驗證碼輸入框

    Note over U,C: 步驟 4：驗證 MFA
    U->>C: 輸入驗證碼 123456
    C->>Auth: POST /auth/mfa/verify<br/>{ email, code: "123456" }
    Auth->>MFA: verifyMfaCode(email, code)
    MFA->>Redis: GET mfa:code:{email}
    Redis-->>MFA: "123456"
    MFA->>MFA: 比對驗證碼

    alt 驗證碼正確
        MFA->>Redis: DELETE mfa:code:{email}
        MFA-->>Auth: 驗證成功
        Auth->>Auth: generateTokens(user)
        Auth->>DB: 儲存 refresh_token
        Auth->>Redis: 清除登入失敗次數
        Auth-->>C: TokenResponse { access_token, refresh_token }
        C-->>U: 登入成功
    else 驗證碼錯誤
        MFA->>Redis: INCR mfa:attempts:{email}
        MFA-->>Auth: 驗證失敗
        Auth-->>C: 401 驗證碼錯誤
        C-->>U: 請重新輸入
    end
```

### MFA 觸發條件

系統根據**風險分數**決定是否需要 MFA：

| 風險因素 | 分數 | 說明 |
|----------|------|------|
| IP 在黑名單 | +50 | 該 IP 曾有惡意行為 |
| 登入失敗 ≥ 5 次 | +40 | 近 15 分鐘內失敗 5 次以上 |
| 登入失敗 3-4 次 | +20 | 近 15 分鐘內失敗 3-4 次 |
| 地理位置異常 | +30 | 與上次登入位置距離過遠 |
| 未知設備 | +15 | 首次從該設備登入 |
| 非常規時間 | +10 | 凌晨 0-6 點登入 |

**觸發規則**：

- 風險分數 **≥ 30**：需要 MFA
- 風險分數 **≥ 50**：需要 MFA + 記錄可疑登入
- 風險分數 **≥ 70**：需要 MFA + 發送警告郵件給管理員

### MFA 配置

```yaml
app:
  mfa:
    enabled: true
    code-expiration: 300     # 5 分鐘
    code-length: 6           # 6 位數字
    max-attempts: 3          # 最多嘗試 3 次
```

### MFA 驗證碼格式

```java
// 6 位數字驗證碼
String code = String.format("%06d", new Random().nextInt(999999));
// 範例：123456
```

### Redis 儲存格式

```
Key: mfa:code:{email}
Value: "123456"
TTL: 300 秒 (5 分鐘)

Key: mfa:attempts:{email}
Value: 2
TTL: 300 秒
```

---

## RBAC 權限模型

### 權限模型設計

```mermaid
graph LR
    A[User<br/>用戶] -->|N:M| B[Role<br/>角色]
    B -->|N:M| C[Permission<br/>權限]
    C --> D[Resource<br/>資源]
    C --> E[Action<br/>操作]

    style A fill:#e1f5ff
    style B fill:#fff4e1
    style C fill:#ffe1e1
    style D fill:#e1ffe1
    style E fill:#e1ffe1
```

### 預設角色與權限

#### 角色定義

| 角色 | 代碼 | 說明 | 權限範圍 |
|------|------|------|----------|
| 系統管理員 | ADMIN | 最高權限 | 所有權限 |
| 保全人員 | SECURITY | 安全管理 | 查看門禁記錄、審計日誌 |
| 訪客管理員 | VISITOR_MANAGER | 訪客管理 | 審核訪客申請、生成 QR Code |
| 一般員工 | EMPLOYEE | 基本用戶 | 發起訪客申請、查看自己的申請 |

#### 權限列表

```sql
-- 用戶管理權限
user:read       -- 查看用戶
user:create     -- 建立用戶
user:update     -- 更新用戶
user:delete     -- 刪除用戶

-- 角色管理權限
role:read       -- 查看角色
role:create     -- 建立角色
role:update     -- 更新角色
role:delete     -- 刪除角色

-- 訪客管理權限
visitor:apply   -- 發起訪客申請
visitor:read    -- 查看訪客申請
visitor:approve -- 審核訪客申請
visitor:qr      -- 生成訪客 QR Code

-- 門禁權限
access:read     -- 查看門禁記錄
access:verify   -- 驗證門禁

-- 審計權限
audit:read      -- 查看審計日誌
```

#### 角色權限矩陣

|  | ADMIN | SECURITY | VISITOR_MANAGER | EMPLOYEE |
|---|:---:|:---:|:---:|:---:|
| user:read | ✅ | ❌ | ❌ | ❌ |
| user:create | ✅ | ❌ | ❌ | ❌ |
| user:update | ✅ | ❌ | ❌ | ❌ |
| user:delete | ✅ | ❌ | ❌ | ❌ |
| role:read | ✅ | ❌ | ❌ | ❌ |
| role:create | ✅ | ❌ | ❌ | ❌ |
| visitor:apply | ✅ | ❌ | ❌ | ✅ |
| visitor:read | ✅ | ❌ | ✅ | ✅ |
| visitor:approve | ✅ | ❌ | ✅ | ❌ |
| visitor:qr | ✅ | ❌ | ✅ | ❌ |
| access:read | ✅ | ✅ | ✅ | ❌ |
| access:verify | ✅ | ✅ | ❌ | ❌ |
| audit:read | ✅ | ✅ | ❌ | ❌ |

### 權限檢查機制

#### 1. URL 級別權限（SecurityConfig）

```java
@Configuration
public class SecurityConfig {
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) {
        http.authorizeHttpRequests(auth -> auth
            // 公開路徑
            .requestMatchers("/api/auth/login").permitAll()

            // 基於角色的路徑保護
            .requestMatchers(HttpMethod.POST, "/api/visitors/apply")
                .hasAnyRole("EMPLOYEE", "ADMIN")

            .requestMatchers(HttpMethod.POST, "/api/visitors/review/*")
                .hasAnyRole("VISITOR_MANAGER", "ADMIN")

            .requestMatchers(HttpMethod.GET, "/api/access/logs")
                .hasAnyRole("SECURITY", "ADMIN")

            // 管理功能僅 ADMIN
            .requestMatchers("/api/admin/**")
                .hasRole("ADMIN")

            // 其他需要認證
            .anyRequest().authenticated()
        );
        return http.build();
    }
}
```

#### 2. 方法級別權限（@PreAuthorize）

```java
@Service
public class VisitorService {

    // 檢查角色
    @PreAuthorize("hasRole('VISITOR_MANAGER')")
    public VisitorReview approveVisitor(String appId) {
        // ...
    }

    // 檢查權限
    @PreAuthorize("hasAuthority('visitor:approve')")
    public VisitorReview rejectVisitor(String appId) {
        // ...
    }

    // 檢查擁有者
    @PreAuthorize("#userId == authentication.principal.id")
    public List<Application> getMyApplications(Long userId) {
        // ...
    }

    // 複雜表達式
    @PreAuthorize("hasRole('ADMIN') or (#userId == authentication.principal.id and hasAuthority('visitor:read'))")
    public Application getApplication(String appId, Long userId) {
        // ...
    }
}
```

#### 3. 程式碼級別權限檢查

```java
@Service
public class AccessService {

    public void checkPermission(Long userId, String permission) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated()) {
            throw new UnauthorizedException("未登入");
        }

        CustomUserDetails userDetails = (CustomUserDetails) auth.getPrincipal();

        boolean hasPermission = userDetails.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals(permission));

        if (!hasPermission) {
            throw new ForbiddenException("權限不足");
        }
    }
}
```

---

## Spring Security Filter Chain

### Filter 執行順序

```mermaid
graph TD
    A[HTTP Request] --> B[SecurityContextPersistenceFilter]
    B --> C[CorsFilter]
    C --> D[CsrfFilter<br/>已停用]
    D --> E[LogoutFilter]
    E --> F[JwtAuthenticationFilter<br/>自訂]
    F --> G[UsernamePasswordAuthenticationFilter<br/>不使用]
    G --> H[ExceptionTranslationFilter]
    H --> I[FilterSecurityInterceptor<br/>權限檢查]
    I --> J{通過?}
    J -->|是| K[Controller]
    J -->|否| L[AccessDeniedHandler<br/>403]
    K --> M[Response]
    L --> M

    style F fill:#ffe1e1
    style I fill:#ffe1e1
```

### JwtAuthenticationFilter 實作

```java
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) {
        try {
            // 1. 提取 JWT Token
            String token = extractToken(request);

            if (token != null && jwtProvider.validateToken(token)) {
                // 2. 從 Token 獲取用戶 ID
                Long userId = jwtProvider.getUserIdFromToken(token);

                // 3. 載入用戶詳情（含角色權限）
                UserDetails userDetails = userDetailsService.loadUserById(userId);

                // 4. 建立 Authentication
                UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                        userDetails,
                        null,
                        userDetails.getAuthorities()
                    );

                // 5. 設定到 SecurityContext
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        } catch (Exception e) {
            log.error("JWT 認證失敗", e);
        }

        // 6. 繼續 Filter Chain
        filterChain.doFilter(request, response);
    }

    private String extractToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (bearerToken != null && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
```

---

## Token 管理

### Token 生命週期

```mermaid
stateDiagram-v2
    [*] --> 已生成: 用戶登入
    已生成 --> 使用中: 訪問 API
    使用中 --> 使用中: Token 有效
    使用中 --> 已過期: 超過有效期
    使用中 --> 已撤銷: 用戶登出
    已過期 --> 已刷新: 使用 Refresh Token
    已刷新 --> 使用中: 獲得新 Access Token
    已撤銷 --> [*]
    已過期 --> [*]: Refresh Token 也過期
```

### Refresh Token 管理

#### 資料庫表結構

```sql
CREATE TABLE refresh_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    revoked BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_token (token),
    INDEX idx_user_id (user_id)
);
```

#### Refresh Token 流程

```java
// 1. 生成 Refresh Token
RefreshToken refreshToken = RefreshToken.builder()
    .userId(user.getId())
    .token(jwtProvider.generateRefreshToken(user))
    .expiresAt(LocalDateTime.now().plusDays(7))
    .revoked(false)
    .build();
refreshTokenMapper.insert(refreshToken);

// 2. 驗證 Refresh Token
RefreshToken storedToken = refreshTokenMapper.findByToken(token);
if (storedToken == null || storedToken.getRevoked()) {
    throw new InvalidTokenException("Refresh Token 無效");
}
if (storedToken.getExpiresAt().isBefore(LocalDateTime.now())) {
    throw new TokenExpiredException("Refresh Token 已過期");
}

// 3. 刷新 Access Token
String newAccessToken = jwtProvider.generateAccessToken(user);
return TokenResponse.builder()
    .accessToken(newAccessToken)
    .tokenType("Bearer")
    .expiresIn(3600)
    .build();

// 4. 撤銷 Refresh Token（登出）
refreshTokenMapper.revokeByToken(token);
```

### Token 黑名單（Redis）

```java
// 登出時將 Access Token 加入黑名單
public void logout(String token) {
    // 計算 token 剩餘有效時間
    Date expiration = jwtProvider.getExpirationFromToken(token);
    long ttl = expiration.getTime() - System.currentTimeMillis();

    if (ttl > 0) {
        // 加入黑名單，TTL 設為 token 剩餘時間
        redisTemplate.opsForValue().set(
            "token:blacklist:" + token,
            "revoked",
            ttl,
            TimeUnit.MILLISECONDS
        );
    }
}

// 驗證 token 時檢查黑名單
public boolean isTokenBlacklisted(String token) {
    return Boolean.TRUE.equals(
        redisTemplate.hasKey("token:blacklist:" + token)
    );
}
```

---

## 風險偵測機制

### 風險評估維度

```mermaid
mindmap
  root((風險偵測))
    IP 分析
      IP 黑名單
      IP 地理位置
      IP 變更頻率
    登入行為
      失敗次數
      登入頻率
      登入時間
    設備識別
      設備指紋
      已知設備
      設備變更
    地理位置
      位置異常
      不可能的旅行
    用戶行為
      異常操作模式
      權限濫用
```

### 風險分數計算

```java
public RiskAssessment detectRisk(User user, LoginRequest request) {
    int riskScore = 0;

    // 1. IP 黑名單（+50）
    if (isBlacklistedIp(request.getIpAddress())) {
        riskScore += 50;
    }

    // 2. 失敗登入次數
    int failedAttempts = getFailedLoginAttempts(user.getId());
    if (failedAttempts >= 5) {
        riskScore += 40;  // 5次以上 +40
    } else if (failedAttempts >= 3) {
        riskScore += 20;  // 3-4次 +20
    }

    // 3. 地理位置異常（+30）
    if (isLocationMismatch(user.getId(), request)) {
        riskScore += 30;
    }

    // 4. 未知設備（+15）
    if (!isKnownDevice(user.getId(), request.getDeviceId())) {
        riskScore += 15;
    }

    // 5. 非常規時間（+10）
    if (isUnusualLoginTime()) {
        riskScore += 10;
    }

    // 計算風險等級
    RiskLevel level = calculateRiskLevel(riskScore);
    boolean requireMfa = riskScore >= 30;

    return RiskAssessment.builder()
        .riskScore(riskScore)
        .riskLevel(level)
        .requireMfa(requireMfa)
        .build();
}
```

### 風險等級定義

| 風險等級 | 分數範圍 | 處理措施 |
|----------|----------|----------|
| LOW | 0-29 | 正常登入 |
| MEDIUM | 30-49 | 需要 MFA |
| HIGH | 50-69 | 需要 MFA + 記錄風險事件 |
| CRITICAL | 70+ | 需要 MFA + 發送警告郵件 + 可能鎖定帳號 |

### 風險記錄

```javascript
// MongoDB: risk_records
{
  _id: ObjectId,
  userId: 1,
  riskType: "MULTIPLE_FAILED_ATTEMPTS",
  ipAddress: "192.168.1.100",
  severity: "HIGH",
  details: {
    attempts: 5,
    timeWindow: "15 minutes"
  },
  detectedAt: ISODate("2024-01-01T10:30:00Z"),
  resolved: false,
  resolvedAt: null,
  resolvedBy: null
}
```

---

## 安全最佳實踐

### 1. 生產環境部署

#### 必須修改的配置

```yaml
# ❌ 不安全（開發環境）
app:
  jwt:
    secret: YourVerySecretKeyForJWTTokenGenerationMustBeLongEnough256Bits

# ✅ 安全（生產環境）
app:
  jwt:
    secret: ${JWT_SECRET}  # 從環境變數讀取
```

#### 啟用 HTTPS

```yaml
server:
  port: 8443
  ssl:
    enabled: true
    key-store: classpath:keystore.p12
    key-store-password: ${KEYSTORE_PASSWORD}
    key-store-type: PKCS12
    key-alias: tomcat
```

### 2. 密碼安全

#### 密碼強度要求

```java
// 最少 8 個字元，包含大小寫字母、數字、特殊符號
@Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$")
private String password;
```

#### BCrypt 加密

```java
@Bean
public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(10);  // 10 rounds
}
```

### 3. CORS 配置

```java
@Bean
public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration configuration = new CorsConfiguration();

    // 只允許特定域名
    configuration.setAllowedOrigins(Arrays.asList(
        "https://app.example.com",
        "https://admin.example.com"
    ));

    // 允許的方法
    configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE"));

    // 允許的 Header
    configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type"));

    // 允許認證
    configuration.setAllowCredentials(true);

    // 預檢請求快取時間
    configuration.setMaxAge(3600L);

    return source;
}
```

### 4. 審計日誌

所有敏感操作都應記錄：

```java
@Aspect
@Component
public class AuditAspect {

    @AfterReturning("@annotation(Audited)")
    public void audit(JoinPoint joinPoint) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        CustomUserDetails user = (CustomUserDetails) auth.getPrincipal();

        AuditUserAction audit = AuditUserAction.builder()
            .userId(user.getId())
            .actionType(joinPoint.getSignature().getName())
            .resource(joinPoint.getTarget().getClass().getSimpleName())
            .ipAddress(getClientIp())
            .details(toJson(joinPoint.getArgs()))
            .actionTime(LocalDateTime.now())
            .build();

        auditMapper.insert(audit);
    }
}
```

### 5. 速率限制（Rate Limiting）

```java
@Component
public class RateLimitInterceptor {

    private static final int MAX_REQUESTS = 100;  // 每分鐘最多 100 次

    public boolean checkRateLimit(String userId) {
        String key = "rate:limit:" + userId;
        Long count = redisTemplate.opsForValue().increment(key);

        if (count == 1) {
            redisTemplate.expire(key, 1, TimeUnit.MINUTES);
        }

        return count <= MAX_REQUESTS;
    }
}
```

### 6. SQL 注入防護

```xml
<!-- ✅ 使用參數化查詢 -->
<select id="findByUsername" resultType="User">
    SELECT * FROM users WHERE username = #{username}
</select>

<!-- ❌ 避免字串拼接 -->
<select id="findByUsername" resultType="User">
    SELECT * FROM users WHERE username = '${username}'
</select>
```

### 7. XSS 防護

```java
// 輸入驗證
@NotBlank
@Size(max = 100)
@Pattern(regexp = "^[a-zA-Z0-9\\s]+$")  // 只允許英數字和空格
private String visitorName;

// 輸出編碼（前端）
function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
```

### 8. 敏感資料遮罩

```java
@Data
public class UserDTO {
    private Long id;
    private String username;

    @JsonIgnore  // 不序列化到 JSON
    private String password;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)  // 只允許寫入
    private String newPassword;

    // 郵箱遮罩：a***@example.com
    public String getMaskedEmail() {
        if (email == null) return null;
        String[] parts = email.split("@");
        return parts[0].charAt(0) + "***@" + parts[1];
    }
}
```

### 9. 定期安全檢查清單

- [ ] 所有預設密碼已修改
- [ ] JWT Secret 已更換為強密碼
- [ ] HTTPS 已啟用
- [ ] CORS 已正確配置
- [ ] 速率限制已啟用
- [ ] 審計日誌正常運作
- [ ] 資料庫已定期備份
- [ ] 依賴套件已更新到最新版本
- [ ] 安全掃描工具已執行（OWASP ZAP、SonarQube）
- [ ] 滲透測試已完成

---

## 安全事件響應

### 1. 帳號鎖定

```java
// 5 次失敗登入後鎖定 15 分鐘
if (failedAttempts >= 5) {
    user.setAccountNonLocked(false);
    userMapper.update(user);

    // 設定解鎖時間
    redisTemplate.opsForValue().set(
        "account:locked:" + userId,
        LocalDateTime.now().plusMinutes(15).toString(),
        15,
        TimeUnit.MINUTES
    );
}
```

### 2. 可疑活動通知

```java
if (riskScore >= 70) {
    // 發送郵件給用戶
    emailService.sendSecurityAlert(user.getEmail(),
        "檢測到異常登入活動，如非本人操作請立即修改密碼");

    // 發送郵件給管理員
    emailService.sendAdminAlert(
        "用戶 " + user.getUsername() + " 檢測到高風險登入");
}
```

### 3. 緊急撤銷所有 Token

```java
// 撤銷用戶的所有 Refresh Token
refreshTokenMapper.revokeAllByUserId(userId);

// 通知用戶重新登入
emailService.send(user.getEmail(),
    "您的帳號安全性已更新，請重新登入");
```

---

**相關文檔**：
- [系統架構](architecture.md)
- [API 文檔](api.md)
- [部署指南](deploy.md)
