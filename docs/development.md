# 開發指南

## 目錄

- [開發環境設定](#開發環境設定)
- [本地運行](#本地運行)
- [測試](#測試)
- [程式碼規範](#程式碼規範)
- [Git Workflow](#git-workflow)
- [常見問題](#常見問題)

---

## 開發環境設定

### 前置需求

| 工具 | 版本 | 說明 |
|------|------|------|
| Java JDK | 17+ | 必須 |
| Maven | 3.8+ | 必須 |
| Node.js | 16+ | 前端開發需要 |
| Git | 2.x | 版本控制 |
| IDE | - | 推薦 IntelliJ IDEA 或 VS Code |
| Docker | 20+ | 執行資料庫容器 |
| Postman | - | API 測試工具（選用） |

### 步驟 1：安裝 Java 17

#### Windows

1. 下載 [OpenJDK 17](https://adoptium.net/)
2. 執行安裝程式
3. 設定環境變數：
   - `JAVA_HOME` = `C:\Program Files\Eclipse Adoptium\jdk-17.x.x`
   - 將 `%JAVA_HOME%\bin` 加入 `PATH`
4. 驗證：`java -version`

#### Mac

```bash
# 使用 Homebrew
brew install openjdk@17

# 設定 JAVA_HOME
echo 'export JAVA_HOME=$(/usr/libexec/java_home -v 17)' >> ~/.zshrc
source ~/.zshrc

# 驗證
java -version
```

#### Linux

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install -y openjdk-17-jdk

# Rocky Linux/CentOS
sudo dnf install -y java-17-openjdk-devel

# 驗證
java -version
```

---

### 步驟 2：安裝 Maven

#### Windows

1. 下載 [Maven](https://maven.apache.org/download.cgi)
2. 解壓縮到 `C:\Program Files\Apache\Maven`
3. 設定環境變數：
   - `MAVEN_HOME` = `C:\Program Files\Apache\Maven`
   - 將 `%MAVEN_HOME%\bin` 加入 `PATH`
4. 驗證：`mvn -version`

#### Mac

```bash
brew install maven
mvn -version
```

#### Linux

```bash
# Ubuntu/Debian
sudo apt install -y maven

# Rocky Linux/CentOS
sudo dnf install -y maven

# 驗證
mvn -version
```

---

### 步驟 3：安裝 Docker

請參閱 [Docker 官方文檔](https://docs.docker.com/get-docker/)

---

### 步驟 4：安裝 IDE

#### IntelliJ IDEA（推薦）

1. 下載 [IntelliJ IDEA Community Edition](https://www.jetbrains.com/idea/download/)
2. 安裝以下插件：
   - Lombok
   - Spring Boot
   - MyBatis
   - Docker
   - Database Navigator

#### VS Code

1. 下載 [VS Code](https://code.visualstudio.com/)
2. 安裝以下擴展：
   - Extension Pack for Java
   - Spring Boot Extension Pack
   - Docker
   - REST Client

---

## 本地運行

### 方式一：使用 Docker Compose（推薦）

這是最簡單的方式，一鍵啟動所有依賴服務。

#### 1. Clone 專案

```bash
git clone <repository-url>
cd jackproject2
```

#### 2. 啟動資料庫服務

```bash
# 只啟動資料庫（不啟動應用）
docker-compose up -d mysql mongodb redis

# 查看服務狀態
docker-compose ps
```

#### 3. 初始化 MySQL

```bash
# 等待 MySQL 啟動（約 30 秒）
sleep 30

# 執行初始化 SQL
docker exec -i smart-access-mysql mysql -uroot -proot_password_123 smart_access < scripts/mysql-init.sql

# 或進入容器執行
docker exec -it smart-access-mysql mysql -uroot -proot_password_123

# 在 MySQL shell 中
USE smart_access;
SOURCE /docker-entrypoint-initdb.d/init.sql;
EXIT;
```

#### 4. 初始化 MongoDB 索引

```bash
# 進入 MongoDB 容器
docker exec -it smart-access-mongodb mongosh -u admin -p mongo_password_123 --authenticationDatabase admin

# 切換到資料庫
use smart_access

# 創建用戶（如果還沒有）
db.createUser({
  user: "smart_user",
  pwd: "smart_password_123",
  roles: [ { role: "readWrite", db: "smart_access" } ]
})

# 創建索引（參考部署文檔）
db.visitor_applications.createIndex({ status: 1 })
# ... 其他索引

exit
```

#### 5. 配置應用

編輯 `backend/src/main/resources/application.yml`：

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/smart_access?useUnicode=true&characterEncoding=utf8&useSSL=false&serverTimezone=Asia/Taipei
    username: smart_user
    password: smart_password_123

  data:
    mongodb:
      host: localhost
      port: 27017
      database: smart_access
      username: admin
      password: mongo_password_123
      authentication-database: admin

    redis:
      host: localhost
      port: 6379
      password: redis_password_123
```

#### 6. 運行後端應用

**方式 A：使用 Maven**

```bash
cd backend

# 編譯
mvn clean compile

# 運行
mvn spring-boot:run
```

**方式 B：使用 IDE**

1. 在 IntelliJ IDEA 中打開專案
2. 找到 `SmartAccessApplication.java`
3. 右鍵 → Run 'SmartAccessApplication'

#### 7. 驗證

```bash
# 健康檢查
curl http://localhost:8080/api/actuator/health

# 測試登入
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

---

### 方式二：本地安裝資料庫

如果不使用 Docker，需要在本地安裝 MySQL、MongoDB、Redis。

請參考 [部署文檔](deploy.md) 中的安裝步驟。

---

### 方式三：連接遠端資料庫

修改 `application.yml` 連接到遠端資料庫：

```yaml
spring:
  datasource:
    url: jdbc:mysql://<remote-host>:3306/smart_access
    username: <username>
    password: <password>

  data:
    mongodb:
      host: <remote-host>
      # ... 其他配置
```

---

## 測試

### 單元測試

#### 1. 運行所有測試

```bash
cd backend

# 運行所有測試
mvn test

# 跳過測試（編譯時）
mvn clean package -DskipTests
```

#### 2. 運行特定測試

```bash
# 運行單個測試類
mvn test -Dtest=AuthServiceTest

# 運行單個測試方法
mvn test -Dtest=AuthServiceTest#testLogin
```

#### 3. 測試覆蓋率

```bash
# 使用 JaCoCo 生成覆蓋率報告
mvn clean test jacoco:report

# 報告位於
open target/site/jacoco/index.html
```

---

### 整合測試

#### 1. 使用 Testcontainers

專案使用 Testcontainers 進行整合測試，自動啟動 Docker 容器。

```java
@SpringBootTest
@Testcontainers
class IntegrationTest {

    @Container
    static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.0")
            .withDatabaseName("test")
            .withUsername("test")
            .withPassword("test");

    @Test
    void testSomething() {
        // 測試程式碼
    }
}
```

#### 2. 運行整合測試

```bash
# 確保 Docker 正在運行
mvn verify
```

---

### API 測試

#### 使用 Postman

1. 匯入 Postman Collection（如果有提供）
2. 設定環境變數：
   - `baseUrl`: `http://localhost:8080/api`
   - `accessToken`: （登入後獲取）

#### 使用 cURL

參考 [API 文檔](api.md) 中的 cURL 範例。

#### 使用 VS Code REST Client

創建 `.http` 檔案：

```http
### 登入
POST http://localhost:8080/api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

### 查詢訪客申請
GET http://localhost:8080/api/visitors/applications
Authorization: Bearer {{accessToken}}
```

---

## 程式碼規範

### Java 編碼規範

#### 1. 命名規範

```java
// 類名：大駝峰（PascalCase）
public class UserService { }

// 方法名：小駝峰（camelCase）
public void getUserById(Long id) { }

// 常量：全大寫，底線分隔
public static final String API_VERSION = "v1";

// 變數：小駝峰
private Long userId;

// 包名：全小寫
package com.smartaccess.service;
```

#### 2. 程式碼格式

- **縮排**：4 個空格（不使用 Tab）
- **每行最大長度**：120 字元
- **大括號**：K&R 風格（左大括號不換行）

```java
// 正確
public void example() {
    if (condition) {
        doSomething();
    }
}

// 錯誤
public void example()
{
    if (condition)
    {
        doSomething();
    }
}
```

#### 3. 註解規範

```java
/**
 * 用戶服務
 * <p>
 * 提供用戶管理相關功能，包括創建、更新、查詢、刪除用戶
 *
 * @author Jack
 * @since 1.0.0
 */
public class UserService {

    /**
     * 根據 ID 查詢用戶
     *
     * @param id 用戶 ID
     * @return 用戶資訊
     * @throws UserNotFoundException 用戶不存在時拋出
     */
    public User getUserById(Long id) {
        // 實作
    }

    // 單行註解：說明複雜邏輯
    private void complexLogic() {
        // 計算風險分數
        int riskScore = calculateRiskScore();

        // TODO: 優化性能
        // FIXME: 處理併發問題
    }
}
```

#### 4. Lombok 使用

```java
// 推薦：使用 Lombok 減少樣板程式碼
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDTO {
    private Long id;
    private String username;
    private String email;
}

// 避免：手動寫 getter/setter
public class UserDTO {
    private Long id;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    // ...
}
```

#### 5. 異常處理

```java
// 正確：明確的異常處理
try {
    userService.createUser(dto);
} catch (DuplicateUsernameException e) {
    log.error("用戶名重複: {}", dto.getUsername(), e);
    throw new BadRequestException("用戶名已存在");
} catch (Exception e) {
    log.error("創建用戶失敗", e);
    throw new InternalServerException("系統錯誤");
}

// 錯誤：吞掉異常
try {
    userService.createUser(dto);
} catch (Exception e) {
    // 什麼都不做
}
```

---

### SQL 規範

```sql
-- 表名：小寫，底線分隔
CREATE TABLE user_roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL
);

-- SQL 關鍵字：大寫
SELECT u.id, u.username, r.role_name
FROM users u
INNER JOIN user_roles ur ON u.id = ur.user_id
INNER JOIN roles r ON ur.role_id = r.id
WHERE u.enabled = TRUE
ORDER BY u.created_at DESC;
```

---

### Git Commit 規範

使用 Conventional Commits 規範：

```bash
# 格式
<type>(<scope>): <subject>

<body>

<footer>
```

**類型（type）**：

- `feat`: 新功能
- `fix`: 修復 Bug
- `docs`: 文檔更新
- `style`: 程式碼格式（不影響功能）
- `refactor`: 重構
- `test`: 測試
- `chore`: 建置或輔助工具

**範例**：

```bash
feat(auth): 新增多因子認證功能

- 實作郵件驗證碼發送
- 實作驗證碼驗證邏輯
- 整合風險偵測機制

Closes #123

---

fix(visitor): 修復訪客申請時間驗證問題

修正結束時間必須晚於開始時間的驗證邏輯

---

docs(api): 更新 API 文檔

新增 MFA 相關 API 說明
```

---

## Git Workflow

### 分支策略

```
main (生產環境)
  ↑
develop (開發環境)
  ↑
feature/xxx (功能開發)
hotfix/xxx (緊急修復)
```

### 開發流程

#### 1. 創建功能分支

```bash
# 從 develop 分支創建功能分支
git checkout develop
git pull origin develop
git checkout -b feature/visitor-management
```

#### 2. 開發與提交

```bash
# 開發完成後
git add .
git commit -m "feat(visitor): 新增訪客申請功能"

# 多次提交
git add .
git commit -m "feat(visitor): 新增訪客審核功能"
```

#### 3. 推送到遠端

```bash
git push origin feature/visitor-management
```

#### 4. 創建 Pull Request

在 GitHub/GitLab 上創建 Pull Request：

- Base: `develop`
- Compare: `feature/visitor-management`
- 標題：`feat(visitor): 訪客管理功能`
- 描述：詳細說明功能

#### 5. Code Review

- 團隊成員進行 Code Review
- 修改意見並更新程式碼
- 通過 CI/CD 測試

#### 6. 合併到 develop

```bash
# PR 通過後，合併到 develop
git checkout develop
git pull origin develop
git merge --no-ff feature/visitor-management
git push origin develop

# 刪除功能分支
git branch -d feature/visitor-management
git push origin --delete feature/visitor-management
```

#### 7. 發布到生產環境

```bash
# 從 develop 合併到 main
git checkout main
git pull origin main
git merge --no-ff develop
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin main --tags
```

---

### 緊急修復流程

```bash
# 從 main 創建 hotfix 分支
git checkout main
git pull origin main
git checkout -b hotfix/critical-bug

# 修復 Bug
git add .
git commit -m "fix(auth): 修復登入驗證漏洞"

# 合併到 main
git checkout main
git merge --no-ff hotfix/critical-bug
git tag -a v1.0.1 -m "Hotfix version 1.0.1"
git push origin main --tags

# 合併到 develop
git checkout develop
git merge --no-ff hotfix/critical-bug
git push origin develop

# 刪除 hotfix 分支
git branch -d hotfix/critical-bug
```

---

## 常見問題

### 1. Port 已被佔用

**錯誤訊息**：

```
Port 8080 is already in use
```

**解決方法**：

```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID <PID> /F

# Mac/Linux
lsof -i :8080
kill -9 <PID>

# 或修改 application.yml 中的端口
server:
  port: 8081
```

---

### 2. Maven 依賴下載失敗

**解決方法**：

```bash
# 清除本地倉庫
rm -rf ~/.m2/repository

# 使用國內鏡像（~/.m2/settings.xml）
<mirrors>
  <mirror>
    <id>aliyun</id>
    <mirrorOf>central</mirrorOf>
    <url>https://maven.aliyun.com/repository/public</url>
  </mirror>
</mirrors>

# 重新下載
mvn clean install
```

---

### 3. Lombok 不生效

**解決方法**：

**IntelliJ IDEA**：

1. Settings → Plugins → 安裝 Lombok 插件
2. Settings → Build → Compiler → Annotation Processors
3. 勾選 "Enable annotation processing"
4. Rebuild Project

**Eclipse**：

1. 下載 [lombok.jar](https://projectlombok.org/download)
2. 執行 `java -jar lombok.jar`
3. 選擇 Eclipse 安裝目錄
4. 重啟 Eclipse

---

### 4. 資料庫連接失敗

**檢查清單**：

```bash
# 1. 確認資料庫正在運行
docker-compose ps

# 2. 測試連接
mysql -h localhost -P 3306 -u smart_user -p
mongosh -u admin -p mongo_password_123 --authenticationDatabase admin
redis-cli -a redis_password_123

# 3. 檢查防火牆
sudo firewall-cmd --list-ports

# 4. 檢查配置
cat backend/src/main/resources/application.yml
```

---

### 5. 編譯失敗

```bash
# 清除編譯緩存
mvn clean

# 跳過測試編譯
mvn clean package -DskipTests

# 強制更新依賴
mvn clean install -U

# 刪除 target 目錄
rm -rf backend/target
```

---

## 開發工具推薦

### IDE 插件

**IntelliJ IDEA**：

- Lombok
- MyBatis X
- Rainbow Brackets
- SonarLint（程式碼品質檢查）
- GitToolBox

**VS Code**：

- Java Extension Pack
- Spring Boot Extension Pack
- Thunder Client（API 測試）
- GitLens

### 資料庫工具

- **DBeaver**：通用資料庫管理工具
- **MySQL Workbench**：MySQL 專用
- **MongoDB Compass**：MongoDB 專用
- **RedisInsight**：Redis 專用

### API 測試工具

- **Postman**：功能最強大
- **Insomnia**：輕量級
- **VS Code REST Client**：VS Code 擴展

---

## 性能優化建議

### 1. JVM 調優

```bash
# 開發環境
-Xms256m -Xmx512m

# 生產環境
-Xms1g -Xmx2g -XX:+UseG1GC
```

### 2. 資料庫查詢優化

- 使用索引
- 避免 N+1 查詢
- 使用分頁
- 適當使用快取

### 3. Redis 快取策略

```java
// 快取熱點資料
@Cacheable(value = "users", key = "#id")
public User getUserById(Long id) {
    return userMapper.selectById(id);
}

// 更新時清除快取
@CacheEvict(value = "users", key = "#user.id")
public void updateUser(User user) {
    userMapper.update(user);
}
```

---

**相關文檔**：
- [部署指南](deploy.md)
- [API 文檔](api.md)
- [系統架構](architecture.md)
