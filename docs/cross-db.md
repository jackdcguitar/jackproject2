# 跨資料庫互動設計文檔

## 概述

本系統採用 **MySQL（結構化）+ MongoDB（文件型）** 雙資料庫架構，需要在應用層實現跨資料庫的資料關聯與一致性控制。

---

## 一、設計原則

### 1. 資料分離原則
- **MySQL**：儲存結構穩定、需要強一致性的資料（用戶、角色、權限）
- **MongoDB**：儲存結構靈活、事件驅動的資料（訪客申請、QR Token、通行紀錄）

### 2. 關聯策略
- MongoDB 文件儲存 MySQL 主鍵（userId）作為外鍵參考
- 查詢時在應用層執行 JOIN 操作
- 避免跨資料庫的強一致性要求

### 3. 一致性模型
- MySQL：ACID 事務
- MongoDB：最終一致性
- 跨 DB：Saga Pattern（應用層協調）

---

## 二、跨 DB 使用場景

### 場景 1：訪客申請流程

#### 流程圖
```mermaid
sequenceDiagram
    participant User as 員工（MySQL）
    participant App as 應用層
    participant MySQL as MySQL DB
    participant Mongo as MongoDB

    User->>App: 發起訪客申請
    App->>MySQL: 查詢 user.id = 10
    MySQL-->>App: 返回員工資料
    App->>Mongo: 建立 visitor_application
    Note over Mongo: hostUserId = 10
    Mongo-->>App: 返回 applicationId
    App-->>User: 申請成功
```

#### 資料流
```java
// 1. 從 MySQL 取得員工資料
User user = userMapper.selectById(userId); // MyBatis

// 2. 建立 MongoDB 文件
VisitorApplication application = VisitorApplication.builder()
    .visitorName("張三")
    .visitorPhone("0912345678")
    .purpose("商務洽談")
    .visitDate(LocalDateTime.now().plusDays(3))
    .hostUserId(user.getId()) // MySQL 外鍵
    .status(ApplicationStatus.PENDING)
    .build();

// 3. 儲存到 MongoDB
VisitorApplication saved = visitorApplicationRepository.save(application);
```

---

### 場景 2：審核流程

#### 流程圖
```mermaid
sequenceDiagram
    participant Reviewer as 審核者（MySQL）
    participant App as 應用層
    participant MySQL as MySQL DB
    participant Mongo as MongoDB

    Reviewer->>App: 審核訪客申請
    App->>MySQL: 查詢 reviewer.id = 5
    MySQL-->>App: 返回審核者資料
    App->>Mongo: 查詢 visitor_application
    Mongo-->>App: 返回申請文件
    App->>Mongo: 建立 visitor_review
    Note over Mongo: reviewerUserId = 5<br/>applicationId = ObjectId
    App->>Mongo: 更新 application.status
    Mongo-->>App: 更新成功
    App-->>Reviewer: 審核完成
```

#### 資料流
```java
// 1. 驗證審核者權限（MySQL）
User reviewer = userMapper.selectById(reviewerId);
boolean hasPermission = permissionService.hasPermission(reviewer, "visitor:approve");

// 2. 查詢申請（MongoDB）
VisitorApplication application = visitorApplicationRepository
    .findById(applicationId)
    .orElseThrow();

// 3. 建立審核紀錄（MongoDB）
VisitorReview review = VisitorReview.builder()
    .applicationId(application.getId())
    .reviewerUserId(reviewer.getId()) // MySQL 外鍵
    .action(ReviewAction.APPROVED)
    .comment("核准通過")
    .reviewedAt(LocalDateTime.now())
    .build();

visitorReviewRepository.save(review);

// 4. 更新申請狀態（MongoDB）
application.setStatus(ApplicationStatus.APPROVED);
visitorApplicationRepository.save(application);
```

---

### 場景 3：QR Code 生成與驗證

#### 生成流程
```mermaid
sequenceDiagram
    participant System as 系統
    participant App as 應用層
    participant MySQL as MySQL DB
    participant Mongo as MongoDB
    participant QR as QR Code Service

    System->>App: 申請核准，生成 QR Code
    App->>Mongo: 查詢 visitor_application
    Mongo-->>App: 返回申請（hostUserId=10）
    App->>MySQL: 查詢 user.id=10
    MySQL-->>App: 返回員工資料
    App->>App: 生成 UUID tokenId
    App->>QR: 生成 QR Code 圖片
    QR-->>App: 返回 QR 資料
    App->>Mongo: 儲存 qr_token
    Note over Mongo: userId = 10<br/>visitorApplicationId = ObjectId
    Mongo-->>App: 儲存成功
    App-->>System: QR Code 已生成
```

#### 驗證流程
```mermaid
sequenceDiagram
    participant Gate as 門禁設備
    participant App as 應用層
    participant Mongo as MongoDB
    participant MySQL as MySQL DB

    Gate->>App: 掃描 QR Code
    App->>Mongo: 查詢 qr_token by tokenId
    Mongo-->>App: 返回 Token（userId=10, appId=...）
    App->>App: 驗證有效期、使用狀態
    App->>Mongo: 查詢 visitor_application
    Mongo-->>App: 返回申請詳情
    App->>MySQL: 查詢 user.id=10
    MySQL-->>App: 返回員工資料
    App->>Mongo: 記錄 access_log
    App->>Mongo: 更新 qr_token.used
    App-->>Gate: 允許通行
```

#### 資料流
```java
// 生成 QR Code
public QrTokenResponse generateQrToken(String applicationId) {
    // 1. 查詢申請（MongoDB）
    VisitorApplication app = visitorApplicationRepository
        .findById(applicationId)
        .orElseThrow();

    // 2. 查詢員工（MySQL）
    User host = userMapper.selectById(app.getHostUserId());

    // 3. 生成 Token
    String tokenId = UUID.randomUUID().toString();
    String qrData = String.format("QRTOKEN:%s:%s", tokenId, app.getId());

    // 4. 儲存 QR Token（MongoDB）
    QrToken qrToken = QrToken.builder()
        .tokenId(tokenId)
        .userId(host.getId())
        .visitorApplicationId(app.getId())
        .qrCodeData(qrData)
        .validFrom(app.getVisitDate())
        .validUntil(app.getVisitDate().plusHours(app.getVisitDuration()))
        .used(false)
        .build();

    qrTokenRepository.save(qrToken);

    // 5. 生成 QR Code 圖片
    byte[] qrImage = qrCodeService.generateQRCodeImage(qrData, 300, 300);

    return new QrTokenResponse(tokenId, qrImage, host.getFullName());
}

// 驗證 QR Code
public AccessResponse validateQrToken(String tokenId) {
    // 1. 查詢 Token（MongoDB）
    QrToken token = qrTokenRepository.findByTokenId(tokenId)
        .orElseThrow(() -> new TokenNotFoundException());

    // 2. 驗證有效性
    LocalDateTime now = LocalDateTime.now();
    if (token.isUsed()) {
        throw new TokenAlreadyUsedException();
    }
    if (now.isBefore(token.getValidFrom()) || now.isAfter(token.getValidUntil())) {
        throw new TokenExpiredException();
    }

    // 3. 查詢申請（MongoDB）
    VisitorApplication app = visitorApplicationRepository
        .findById(token.getVisitorApplicationId())
        .orElseThrow();

    // 4. 查詢員工（MySQL）
    User host = userMapper.selectById(token.getUserId());

    // 5. 記錄通行（MongoDB）
    AccessLog log = AccessLog.builder()
        .userId(token.getUserId())
        .visitorApplicationId(token.getVisitorApplicationId())
        .qrTokenId(token.getId())
        .accessType(AccessType.VISITOR_ENTRY)
        .location("大門入口")
        .accessTime(now)
        .success(true)
        .build();

    accessLogRepository.save(log);

    // 6. 更新 Token 狀態（MongoDB）
    token.setUsed(true);
    token.setUsedAt(now);
    qrTokenRepository.save(token);

    return AccessResponse.builder()
        .success(true)
        .visitorName(app.getVisitorName())
        .hostName(host.getFullName())
        .message("歡迎光臨")
        .build();
}
```

---

### 場景 4：通行紀錄查詢（需回填 MySQL 資料）

#### 查詢流程
```mermaid
sequenceDiagram
    participant Admin as 管理員
    participant App as 應用層
    participant Mongo as MongoDB
    participant MySQL as MySQL DB

    Admin->>App: 查詢通行紀錄
    App->>Mongo: 查詢 access_logs（分頁）
    Mongo-->>App: 返回 10 筆紀錄
    loop 每筆紀錄
        App->>MySQL: 查詢 user by userId
        MySQL-->>App: 返回員工資料
        App->>Mongo: 查詢 visitor_application
        Mongo-->>App: 返回訪客資料
    end
    App-->>Admin: 返回完整紀錄（含員工與訪客資料）
```

#### 資料流
```java
public Page<AccessLogDTO> getAccessLogs(Pageable pageable) {
    // 1. 查詢通行紀錄（MongoDB）
    Page<AccessLog> logs = accessLogRepository.findAll(pageable);

    // 2. 批次查詢 MySQL 用戶資料（減少資料庫查詢）
    Set<Long> userIds = logs.stream()
        .map(AccessLog::getUserId)
        .collect(Collectors.toSet());

    Map<Long, User> userMap = userMapper.selectByIds(userIds).stream()
        .collect(Collectors.toMap(User::getId, Function.identity()));

    // 3. 批次查詢 MongoDB 申請資料
    Set<String> appIds = logs.stream()
        .map(AccessLog::getVisitorApplicationId)
        .filter(Objects::nonNull)
        .collect(Collectors.toSet());

    Map<String, VisitorApplication> appMap = visitorApplicationRepository
        .findAllById(appIds).stream()
        .collect(Collectors.toMap(
            VisitorApplication::getId,
            Function.identity()
        ));

    // 4. 組合資料
    List<AccessLogDTO> dtos = logs.stream()
        .map(log -> {
            User user = userMap.get(log.getUserId());
            VisitorApplication app = appMap.get(log.getVisitorApplicationId());

            return AccessLogDTO.builder()
                .id(log.getId())
                .accessTime(log.getAccessTime())
                .accessType(log.getAccessType())
                .location(log.getLocation())
                .success(log.isSuccess())
                // MySQL 資料
                .userName(user != null ? user.getFullName() : "Unknown")
                .userEmail(user != null ? user.getEmail() : null)
                // MongoDB 資料
                .visitorName(app != null ? app.getVisitorName() : null)
                .visitorCompany(app != null ? app.getVisitorCompany() : null)
                .build();
        })
        .collect(Collectors.toList());

    return new PageImpl<>(dtos, pageable, logs.getTotalElements());
}
```

---

### 場景 5：風險偵測（登入異常）

#### 流程圖
```mermaid
sequenceDiagram
    participant User as 用戶
    participant App as 應用層
    participant MySQL as MySQL DB
    participant Mongo as MongoDB
    participant Redis as Redis

    User->>App: 登入請求
    App->>MySQL: 驗證帳密
    MySQL-->>App: 驗證成功
    App->>App: 風險偵測（IP、地點、裝置）
    alt 偵測到異常
        App->>Mongo: 記錄 risk_record
        Note over Mongo: userId = 25<br/>riskType = SUSPICIOUS_LOGIN
        App->>Redis: 設定 MFA 驗證碼
        App-->>User: 要求 MFA 驗證
    else 正常登入
        App->>MySQL: 記錄 audit_user_actions
        App-->>User: 返回 JWT Token
    end
```

#### 資料流
```java
public LoginResponse login(LoginRequest request) {
    // 1. 驗證帳密（MySQL）
    User user = userMapper.selectByUsername(request.getUsername());
    if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
        throw new BadCredentialsException();
    }

    // 2. 風險偵測
    RiskAssessment risk = riskDetector.assess(user, request);

    if (risk.isHighRisk()) {
        // 3. 記錄風險（MongoDB）
        RiskRecord record = RiskRecord.builder()
            .userId(user.getId())
            .riskType(risk.getType())
            .ipAddress(request.getIpAddress())
            .location(risk.getLocation())
            .severity(RiskSeverity.HIGH)
            .details(risk.getDetails())
            .detectedAt(LocalDateTime.now())
            .build();

        riskRecordRepository.save(record);

        // 4. 觸發 MFA
        String mfaCode = mfaService.generateCode(user.getId());
        emailService.sendMfaCode(user.getEmail(), mfaCode);

        return LoginResponse.requireMfa(user.getId());
    }

    // 5. 正常登入（記錄到 MySQL）
    auditMapper.insert(AuditUserAction.builder()
        .userId(user.getId())
        .actionType("LOGIN")
        .ipAddress(request.getIpAddress())
        .actionTime(LocalDateTime.now())
        .build());

    // 6. 生成 JWT
    String token = jwtProvider.generateToken(user);

    return LoginResponse.success(token);
}
```

---

## 三、跨 DB 事務處理

### 問題：無法使用分散式事務

MySQL 與 MongoDB 之間無法使用傳統的 2PC（兩階段提交）事務。

### 解決方案：Saga Pattern

#### 範例：訪客申請審核流程

```java
@Service
public class VisitorApprovalSaga {

    @Autowired
    private VisitorApplicationRepository applicationRepo;

    @Autowired
    private VisitorReviewRepository reviewRepo;

    @Autowired
    private QrTokenRepository qrTokenRepo;

    @Autowired
    private AuditMapper auditMapper;

    /**
     * Saga 步驟：
     * 1. 建立審核紀錄（MongoDB）
     * 2. 更新申請狀態（MongoDB）
     * 3. 生成 QR Token（MongoDB）
     * 4. 記錄審計日誌（MySQL）
     *
     * 如果任一步驟失敗，執行補償操作
     */
    public ApprovalResult approveApplication(String applicationId, Long reviewerId) {
        SagaContext context = new SagaContext();

        try {
            // Step 1: 建立審核紀錄
            VisitorReview review = createReview(applicationId, reviewerId);
            context.setReview(review);

            // Step 2: 更新申請狀態
            VisitorApplication app = updateApplicationStatus(
                applicationId,
                ApplicationStatus.APPROVED
            );
            context.setApplication(app);

            // Step 3: 生成 QR Token
            QrToken qrToken = generateQrToken(app);
            context.setQrToken(qrToken);

            // Step 4: 記錄審計（MySQL）
            auditMapper.insert(AuditUserAction.builder()
                .userId(reviewerId)
                .actionType("APPROVE_VISITOR")
                .resource("visitor_application:" + applicationId)
                .actionTime(LocalDateTime.now())
                .build());

            return ApprovalResult.success(qrToken.getTokenId());

        } catch (Exception e) {
            // 執行補償操作
            compensate(context);
            throw new SagaException("Approval saga failed", e);
        }
    }

    private void compensate(SagaContext context) {
        try {
            // 補償 Step 3
            if (context.getQrToken() != null) {
                qrTokenRepo.delete(context.getQrToken());
            }

            // 補償 Step 2
            if (context.getApplication() != null) {
                updateApplicationStatus(
                    context.getApplication().getId(),
                    ApplicationStatus.PENDING
                );
            }

            // 補償 Step 1
            if (context.getReview() != null) {
                reviewRepo.delete(context.getReview());
            }
        } catch (Exception e) {
            // 記錄補償失敗，需要人工介入
            log.error("Saga compensation failed", e);
        }
    }
}
```

---

## 四、資料冗餘策略

### 策略 1：在 MongoDB 文件中冗餘 MySQL 欄位

優點：減少跨 DB 查詢次數
缺點：需要同步機制

```java
// MongoDB Document
@Document(collection = "access_logs")
public class AccessLog {
    @Id
    private String id;

    // MySQL 外鍵
    private Long userId;

    // 冗餘 MySQL 資料（加速查詢）
    private String userName;
    private String userEmail;

    // ... 其他欄位
}

// 儲存時同時寫入冗餘資料
public void recordAccess(Long userId, String location) {
    User user = userMapper.selectById(userId);

    AccessLog log = AccessLog.builder()
        .userId(userId)
        .userName(user.getFullName())   // 冗餘
        .userEmail(user.getEmail())     // 冗餘
        .location(location)
        .accessTime(LocalDateTime.now())
        .build();

    accessLogRepository.save(log);
}
```

### 策略 2：使用快取層（Redis）

```java
@Service
public class UserCacheService {

    @Autowired
    private RedisTemplate<String, User> redisTemplate;

    @Autowired
    private UserMapper userMapper;

    public User getUserById(Long userId) {
        String key = "user:" + userId;

        // 先查快取
        User user = redisTemplate.opsForValue().get(key);

        if (user == null) {
            // 查 MySQL
            user = userMapper.selectById(userId);

            // 寫入快取（30分鐘）
            redisTemplate.opsForValue().set(key, user, 30, TimeUnit.MINUTES);
        }

        return user;
    }
}
```

---

## 五、效能優化

### 1. 批次查詢
避免 N+1 查詢問題

```java
// ❌ 不好的做法
for (AccessLog log : logs) {
    User user = userMapper.selectById(log.getUserId());  // N 次查詢
}

// ✅ 好的做法
Set<Long> userIds = logs.stream()
    .map(AccessLog::getUserId)
    .collect(Collectors.toSet());

Map<Long, User> userMap = userMapper.selectByIds(userIds).stream()  // 1 次查詢
    .collect(Collectors.toMap(User::getId, Function.identity()));
```

### 2. 非同步處理
不影響主流程的操作改為非同步

```java
@Async
public void recordAccessLogAsync(Long userId, String location) {
    AccessLog log = AccessLog.builder()
        .userId(userId)
        .location(location)
        .accessTime(LocalDateTime.now())
        .build();

    accessLogRepository.save(log);
}
```

### 3. MongoDB Aggregation Pipeline
利用 MongoDB 聚合功能減少應用層處理

```java
public List<AccessStatistics> getAccessStats(LocalDateTime from, LocalDateTime to) {
    Aggregation aggregation = Aggregation.newAggregation(
        Aggregation.match(Criteria.where("accessTime").gte(from).lte(to)),
        Aggregation.group("userId")
            .count().as("totalAccess")
            .first("userName").as("userName"),
        Aggregation.sort(Sort.Direction.DESC, "totalAccess")
    );

    return mongoTemplate.aggregate(aggregation, "access_logs", AccessStatistics.class)
        .getMappedResults();
}
```

---

## 六、資料同步機制

### 場景：MySQL 用戶資料變更時，同步到 MongoDB

#### 方案 1：應用層同步
```java
@Service
public class UserService {

    @Autowired
    private UserMapper userMapper;

    @Autowired
    private MongoTemplate mongoTemplate;

    @Transactional
    public void updateUser(Long userId, UserUpdateDTO dto) {
        // 1. 更新 MySQL
        userMapper.updateById(userId, dto);

        // 2. 同步到 MongoDB（更新冗餘資料）
        Query query = Query.query(Criteria.where("userId").is(userId));
        Update update = new Update()
            .set("userName", dto.getFullName())
            .set("userEmail", dto.getEmail());

        mongoTemplate.updateMulti(query, update, AccessLog.class);
        mongoTemplate.updateMulti(query, update, RiskRecord.class);
    }
}
```

#### 方案 2：事件驅動（推薦）
```java
// 發布事件
@Service
public class UserService {

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    public void updateUser(Long userId, UserUpdateDTO dto) {
        userMapper.updateById(userId, dto);

        // 發布事件
        eventPublisher.publishEvent(new UserUpdatedEvent(userId, dto));
    }
}

// 監聽事件
@Component
public class UserSyncListener {

    @Autowired
    private MongoTemplate mongoTemplate;

    @Async
    @EventListener
    public void onUserUpdated(UserUpdatedEvent event) {
        Query query = Query.query(Criteria.where("userId").is(event.getUserId()));
        Update update = new Update()
            .set("userName", event.getFullName())
            .set("userEmail", event.getEmail());

        mongoTemplate.updateMulti(query, update, AccessLog.class);
        mongoTemplate.updateMulti(query, update, RiskRecord.class);
    }
}
```

---

## 七、總結

### 關鍵點

1. **明確分離**：MySQL 存結構化資料，MongoDB 存事件性資料
2. **外鍵參考**：MongoDB 文件儲存 MySQL 的 userId
3. **應用層 JOIN**：查詢時在 Java 程式碼中組合資料
4. **Saga Pattern**：處理跨 DB 事務
5. **資料冗餘**：適度冗餘減少查詢次數
6. **快取機制**：使用 Redis 減輕資料庫負擔
7. **批次查詢**：避免 N+1 問題
8. **非同步處理**：不影響主流程的操作改為非同步
9. **事件驅動**：使用事件機制處理資料同步

### 注意事項

- 跨 DB 無法保證強一致性，只能達到最終一致性
- 需要處理部分失敗的場景（補償機制）
- 監控兩個資料庫的效能與可用性
- 定期檢查資料一致性（冗餘資料）
