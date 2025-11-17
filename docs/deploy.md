# 部署文檔

## 目錄

- [部署方式概覽](#部署方式概覽)
- [A. Rocky Linux 9.6 部署（虛擬機）](#a-rocky-linux-96-部署虛擬機)
- [B. Docker Desktop Kubernetes 部署](#b-docker-desktop-kubernetes-部署)
- [C. Docker Compose 部署](#c-docker-compose-部署)
- [D. 疑難排解](#d-疑難排解)

---

## 部署方式概覽

本系統支援多種部署方式：

| 部署方式 | 適用場景 | 難度 | 說明 |
|---------|----------|------|------|
| Docker Compose | 開發、測試 | ⭐ | 最簡單，一鍵啟動 |
| Kubernetes (Docker Desktop) | 本地測試 K8s | ⭐⭐ | 適合學習 K8s |
| Rocky Linux 虛擬機 | 生產環境 | ⭐⭐⭐⭐⭐ | 完整的生產環境部署 |

---

## A. Rocky Linux 9.6 部署（虛擬機）

這是**最完整的生產環境部署方式**，包含所有組件的從零開始安裝。

### 前置需求

- Rocky Linux 9.6 最小化安裝
- 最少 4GB RAM
- 最少 40GB 硬碟空間
- Root 權限

### 部署架構

```
┌─────────────────────────────────────────┐
│         Rocky Linux 9.6 Server          │
├─────────────────────────────────────────┤
│ Java 17 + Maven + Git                   │
│ MySQL 8.0         (Port 3306)           │
│ MongoDB 7.0       (Port 27017)          │
│ Redis 7.x         (Port 6379)           │
│ Jenkins           (Port 8081)           │
│ Nexus Repository  (Port 8082)           │
│ Backend App       (Port 8080)           │
└─────────────────────────────────────────┘
```

---

### 步驟 1：系統初始化

#### 1.1 更新系統

```bash
# 更新所有套件
sudo dnf update -y

# 安裝常用工具
sudo dnf install -y \
  wget \
  curl \
  vim \
  net-tools \
  firewalld \
  tar \
  unzip
```

#### 1.2 設定時區

```bash
# 設定為台北時區
sudo timedatectl set-timezone Asia/Taipei

# 驗證
timedatectl
```

#### 1.3 設定主機名

```bash
# 設定主機名
sudo hostnamectl set-hostname smartaccess.local

# 驗證
hostnamectl
```

#### 1.4 停用 SELinux（開發/測試環境）

```bash
# 查看 SELinux 狀態
getenforce

# 臨時停用
sudo setenforce 0

# 永久停用
sudo sed -i 's/^SELINUX=enforcing/SELINUX=disabled/' /etc/selinux/config

# 重新開機後生效
sudo reboot
```

**注意**：生產環境建議配置 SELinux，而非完全停用。

---

### 步驟 2：安裝 Java 17

#### 2.1 安裝 OpenJDK 17

```bash
# 安裝 OpenJDK 17
sudo dnf install -y java-17-openjdk java-17-openjdk-devel

# 驗證安裝
java -version
javac -version
```

**預期輸出**：

```
openjdk version "17.0.9" 2023-10-17 LTS
OpenJDK Runtime Environment (Red_Hat-17.0.9.0.9-2.el9) (build 17.0.9+9-LTS)
```

#### 2.2 設定 JAVA_HOME

```bash
# 編輯環境變數
sudo vim /etc/profile.d/java.sh
```

**加入以下內容**：

```bash
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk
export PATH=$JAVA_HOME/bin:$PATH
```

**套用環境變數**：

```bash
source /etc/profile.d/java.sh

# 驗證
echo $JAVA_HOME
```

---

### 步驟 3：安裝 MySQL 8.0

#### 3.1 新增 MySQL Yum Repository

```bash
# 下載 MySQL Yum Repository RPM
wget https://dev.mysql.com/get/mysql80-community-release-el9-5.noarch.rpm

# 安裝 Repository
sudo rpm -ivh mysql80-community-release-el9-5.noarch.rpm

# 更新 Yum cache
sudo dnf update -y
```

#### 3.2 安裝 MySQL Server

```bash
# 安裝 MySQL 8.0
sudo dnf install -y mysql-server

# 啟動 MySQL
sudo systemctl start mysqld

# 設定開機自動啟動
sudo systemctl enable mysqld

# 查看狀態
sudo systemctl status mysqld
```

#### 3.3 MySQL 安全初始化

```bash
# 查看臨時密碼
sudo grep 'temporary password' /var/log/mysqld.log
```

**預期輸出**：

```
2024-01-01T10:00:00.123456Z 6 [Note] [MY-010454] A temporary password is generated for root@localhost: Kd4#mP9xYz
```

```bash
# 執行安全初始化
sudo mysql_secure_installation
```

**互動式設定**：

```
Enter password for user root: [輸入臨時密碼]

Change the password for root? [Y/n] Y
New password: SmartAccess@2024
Re-enter new password: SmartAccess@2024

Remove anonymous users? [Y/n] Y
Disallow root login remotely? [Y/n] Y
Remove test database? [Y/n] Y
Reload privilege tables now? [Y/n] Y
```

#### 3.4 創建資料庫和用戶

```bash
# 登入 MySQL
mysql -u root -p
```

**執行以下 SQL**：

```sql
-- 創建資料庫
CREATE DATABASE smart_access DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 創建用戶（允許本地和遠端連接）
CREATE USER 'smart_user'@'localhost' IDENTIFIED BY 'SmartPass@123';
CREATE USER 'smart_user'@'%' IDENTIFIED BY 'SmartPass@123';

-- 授予權限
GRANT ALL PRIVILEGES ON smart_access.* TO 'smart_user'@'localhost';
GRANT ALL PRIVILEGES ON smart_access.* TO 'smart_user'@'%';

-- 刷新權限
FLUSH PRIVILEGES;

-- 顯示資料庫
SHOW DATABASES;

-- 退出
EXIT;
```

#### 3.5 執行初始化 SQL

```bash
# 下載或複製 mysql-init.sql 到伺服器
# 假設已放在 /tmp/mysql-init.sql

# 執行初始化 SQL
mysql -u smart_user -p smart_access < /tmp/mysql-init.sql
```

**或使用專案的 SQL 檔案**：

```bash
# 如果已 clone 專案
mysql -u smart_user -p smart_access < /path/to/jackproject2/scripts/mysql-init.sql
```

#### 3.6 設定防火牆（允許外部連接）

```bash
# 開啟 MySQL 端口
sudo firewall-cmd --permanent --add-port=3306/tcp

# 重新載入防火牆
sudo firewall-cmd --reload

# 驗證
sudo firewall-cmd --list-ports
```

#### 3.7 驗證 MySQL

```bash
# 測試連接
mysql -u smart_user -p -h localhost

# 查看資料
USE smart_access;
SHOW TABLES;
SELECT * FROM users;
EXIT;
```

---

### 步驟 4：安裝 MongoDB 7.0

#### 4.1 新增 MongoDB Yum Repository

```bash
# 創建 MongoDB repo 檔案
sudo vim /etc/yum.repos.d/mongodb-org-7.0.repo
```

**加入以下內容**：

```ini
[mongodb-org-7.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/9/mongodb-org/7.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://pgp.mongodb.com/server-7.0.asc
```

#### 4.2 安裝 MongoDB

```bash
# 安裝 MongoDB
sudo dnf install -y mongodb-org

# 啟動 MongoDB
sudo systemctl start mongod

# 設定開機自動啟動
sudo systemctl enable mongod

# 查看狀態
sudo systemctl status mongod
```

#### 4.3 MongoDB 安全配置

```bash
# 登入 MongoDB
mongosh
```

**執行以下命令**：

```javascript
// 切換到 admin 資料庫
use admin

// 創建 root 用戶
db.createUser({
  user: "admin",
  pwd: "MongoPass@2024",
  roles: [ { role: "root", db: "admin" } ]
})

// 創建應用專用用戶
use smart_access
db.createUser({
  user: "smart_user",
  pwd: "MongoSmartPass@2024",
  roles: [
    { role: "readWrite", db: "smart_access" }
  ]
})

// 退出
exit
```

#### 4.4 啟用認證

```bash
# 編輯 MongoDB 配置
sudo vim /etc/mongod.conf
```

**修改以下部分**：

```yaml
# Network interfaces
net:
  port: 27017
  bindIp: 0.0.0.0  # 允許外部連接（生產環境請限制 IP）

# Security
security:
  authorization: enabled
```

**重啟 MongoDB**：

```bash
sudo systemctl restart mongod

# 驗證
sudo systemctl status mongod
```

#### 4.5 測試認證連接

```bash
# 使用用戶名密碼登入
mongosh -u admin -p MongoPass@2024 --authenticationDatabase admin

# 測試應用用戶
mongosh -u smart_user -p MongoSmartPass@2024 --authenticationDatabase smart_access smart_access
```

#### 4.6 創建 MongoDB 索引

```bash
# 登入 MongoDB
mongosh -u smart_user -p MongoSmartPass@2024 --authenticationDatabase smart_access smart_access
```

**執行以下命令**：

```javascript
// 訪客申請集合
db.visitor_applications.createIndex({ status: 1 })
db.visitor_applications.createIndex({ hostUserId: 1 })
db.visitor_applications.createIndex({ createdAt: -1 })
db.visitor_applications.createIndex({ status: 1, hostUserId: 1 })

// QR Token 集合
db.qr_tokens.createIndex({ tokenId: 1 }, { unique: true })
db.qr_tokens.createIndex({ visitorApplicationId: 1 })
db.qr_tokens.createIndex({ validUntil: 1 })

// 門禁記錄集合
db.access_logs.createIndex({ userId: 1 })
db.access_logs.createIndex({ visitorApplicationId: 1 })
db.access_logs.createIndex({ accessTime: -1 })
db.access_logs.createIndex({ accessType: 1 })
db.access_logs.createIndex({ success: 1 })

// 風險記錄集合
db.risk_records.createIndex({ userId: 1 })
db.risk_records.createIndex({ riskType: 1 })
db.risk_records.createIndex({ detectedAt: -1 })
db.risk_records.createIndex({ resolved: 1 })

// 驗證索引
db.visitor_applications.getIndexes()
db.qr_tokens.getIndexes()
db.access_logs.getIndexes()
db.risk_records.getIndexes()

exit
```

#### 4.7 設定防火牆

```bash
# 開啟 MongoDB 端口
sudo firewall-cmd --permanent --add-port=27017/tcp

# 重新載入
sudo firewall-cmd --reload
```

---

### 步驟 5：安裝 Redis 7.x

#### 5.1 安裝 Redis

```bash
# 安裝 EPEL repository
sudo dnf install -y epel-release

# 安裝 Redis
sudo dnf install -y redis

# 啟動 Redis
sudo systemctl start redis

# 設定開機自動啟動
sudo systemctl enable redis

# 查看狀態
sudo systemctl status redis
```

#### 5.2 配置 Redis

```bash
# 編輯 Redis 配置
sudo vim /etc/redis/redis.conf
```

**修改以下部分**：

```conf
# 允許外部連接（生產環境請限制 IP）
bind 0.0.0.0

# 設定密碼
requirepass RedisPass@2024

# 持久化設定
appendonly yes
appendfsync everysec

# 最大記憶體（根據伺服器調整）
maxmemory 512mb
maxmemory-policy allkeys-lru
```

**重啟 Redis**：

```bash
sudo systemctl restart redis

# 驗證
sudo systemctl status redis
```

#### 5.3 測試 Redis

```bash
# 使用密碼連接
redis-cli

# 認證
AUTH RedisPass@2024

# 測試
PING
# 預期輸出：PONG

SET test "Hello Redis"
GET test

# 退出
EXIT
```

#### 5.4 設定防火牆

```bash
# 開啟 Redis 端口
sudo firewall-cmd --permanent --add-port=6379/tcp

# 重新載入
sudo firewall-cmd --reload
```

---

### 步驟 6：安裝 Maven

#### 6.1 安裝 Maven

```bash
# 安裝 Maven
sudo dnf install -y maven

# 驗證
mvn -version
```

**預期輸出**：

```
Apache Maven 3.8.4 (Red Hat 3.8.4-3.el9)
Maven home: /usr/share/maven
Java version: 17.0.9, vendor: Red Hat, Inc.
```

#### 6.2 配置 Maven（選用）

```bash
# 編輯 Maven settings（如需使用 Nexus）
vim ~/.m2/settings.xml
```

**範例配置**：

```xml
<settings>
  <mirrors>
    <mirror>
      <id>nexus</id>
      <mirrorOf>*</mirrorOf>
      <url>http://localhost:8082/repository/maven-public/</url>
    </mirror>
  </mirrors>
</settings>
```

---

### 步驟 7：安裝 Git

```bash
# 安裝 Git
sudo dnf install -y git

# 驗證
git --version
```

---

### 步驟 8：安裝 Jenkins

#### 8.1 新增 Jenkins Repository

```bash
# 下載 Jenkins GPG key
sudo wget -O /etc/yum.repos.d/jenkins.repo \
  https://pkg.jenkins.io/redhat-stable/jenkins.repo

# 匯入 GPG key
sudo rpm --import https://pkg.jenkins.io/redhat-stable/jenkins.io-2023.key
```

#### 8.2 安裝 Jenkins

```bash
# 安裝 Jenkins
sudo dnf install -y jenkins

# 啟動 Jenkins
sudo systemctl start jenkins

# 設定開機自動啟動
sudo systemctl enable jenkins

# 查看狀態
sudo systemctl status jenkins
```

#### 8.3 配置 Jenkins

**修改 Jenkins 端口（避免與應用衝突）**：

```bash
# 編輯 Jenkins 配置
sudo vim /usr/lib/systemd/system/jenkins.service
```

**修改 Port**：

```ini
Environment="JENKINS_PORT=8081"
```

**重新載入並重啟**：

```bash
sudo systemctl daemon-reload
sudo systemctl restart jenkins
```

#### 8.4 獲取初始密碼

```bash
# 查看初始密碼
sudo cat /var/lib/jenkins/secrets/initialAdminPassword
```

**複製密碼並訪問**：

```
http://<server-ip>:8081
```

#### 8.5 初始化 Jenkins

1. **解鎖 Jenkins**：貼上初始密碼
2. **安裝推薦的插件**：選擇 "Install suggested plugins"
3. **創建管理員用戶**：
   - Username: `admin`
   - Password: `Jenkins@2024`
   - Full name: `Jenkins Admin`
   - Email: `admin@smartaccess.com`
4. **完成設定**

#### 8.6 安裝額外插件

進入 Jenkins → Manage Jenkins → Manage Plugins → Available

安裝以下插件：

- Maven Integration
- Git
- Pipeline
- SSH Agent
- Nexus Artifact Uploader

#### 8.7 配置 Maven

Jenkins → Manage Jenkins → Global Tool Configuration

**Maven**：
- Name: `Maven-3.8`
- Install automatically: ✓
- Version: `3.8.4`

#### 8.8 設定防火牆

```bash
# 開啟 Jenkins 端口
sudo firewall-cmd --permanent --add-port=8081/tcp
sudo firewall-cmd --reload
```

---

### 步驟 9：安裝 Nexus Repository

#### 9.1 下載 Nexus

```bash
# 創建安裝目錄
sudo mkdir -p /opt/nexus
cd /opt/nexus

# 下載 Nexus（最新版本）
sudo wget https://download.sonatype.com/nexus/3/latest-unix.tar.gz

# 解壓縮
sudo tar -xzf latest-unix.tar.gz

# 重命名
sudo mv nexus-3.* nexus
```

#### 9.2 創建 Nexus 用戶

```bash
# 創建系統用戶
sudo useradd -r -s /bin/false nexus

# 設定權限
sudo chown -R nexus:nexus /opt/nexus
sudo chown -R nexus:nexus /opt/sonatype-work
```

#### 9.3 配置 Nexus

```bash
# 編輯 Nexus 配置
sudo vim /opt/nexus/nexus/bin/nexus.rc
```

**設定運行用戶**：

```bash
run_as_user="nexus"
```

**修改端口**：

```bash
sudo vim /opt/nexus/nexus/etc/nexus-default.properties
```

```properties
application-port=8082
```

#### 9.4 創建 Systemd Service

```bash
sudo vim /etc/systemd/system/nexus.service
```

**加入以下內容**：

```ini
[Unit]
Description=Nexus Repository Manager
After=network.target

[Service]
Type=forking
LimitNOFILE=65536
User=nexus
Group=nexus
ExecStart=/opt/nexus/nexus/bin/nexus start
ExecStop=/opt/nexus/nexus/bin/nexus stop
Restart=on-abort

[Install]
WantedBy=multi-user.target
```

#### 9.5 啟動 Nexus

```bash
# 重新載入 systemd
sudo systemctl daemon-reload

# 啟動 Nexus
sudo systemctl start nexus

# 設定開機自動啟動
sudo systemctl enable nexus

# 查看狀態（需要等待 1-2 分鐘）
sudo systemctl status nexus

# 查看啟動日誌
sudo tail -f /opt/sonatype-work/nexus3/log/nexus.log
```

#### 9.6 訪問 Nexus

**URL**：`http://<server-ip>:8082`

**初始登入**：

```bash
# 查看初始密碼
sudo cat /opt/sonatype-work/nexus3/admin.password
```

- Username: `admin`
- Password: [從檔案讀取]

**初始化設定**：

1. 登入後會要求修改密碼：`Nexus@2024`
2. Configure Anonymous Access: `Enable anonymous access`

#### 9.7 創建 Repository

**創建 Maven Hosted Repository**（用於存放自己的制品）：

1. Settings → Repositories → Create repository
2. 選擇 `maven2 (hosted)`
3. 配置：
   - Name: `maven-releases`
   - Version policy: `Release`
   - Deployment policy: `Allow redeploy`
4. Create repository

**創建 Maven Proxy Repository**（代理中央倉庫）：

1. Create repository → `maven2 (proxy)`
2. 配置：
   - Name: `maven-central`
   - Remote storage: `https://repo1.maven.org/maven2/`
3. Create repository

**創建 Maven Group Repository**（組合倉庫）：

1. Create repository → `maven2 (group)`
2. 配置：
   - Name: `maven-public`
   - Member repositories: 勾選 `maven-releases` 和 `maven-central`
3. Create repository

#### 9.8 設定防火牆

```bash
# 開啟 Nexus 端口
sudo firewall-cmd --permanent --add-port=8082/tcp
sudo firewall-cmd --reload
```

---

### 步驟 10：部署後端應用

#### 10.1 Clone 專案

```bash
# 創建應用目錄
sudo mkdir -p /opt/smartaccess
cd /opt/smartaccess

# Clone 專案（替換為實際的 Git URL）
sudo git clone <your-git-repository-url> .

# 或從本地複製
# scp -r /path/to/jackproject2 user@server:/opt/smartaccess/
```

#### 10.2 配置應用

```bash
# 編輯 application.yml
sudo vim /opt/smartaccess/backend/src/main/resources/application.yml
```

**修改資料庫連接資訊**：

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/smart_access?useUnicode=true&characterEncoding=utf8&useSSL=false&serverTimezone=Asia/Taipei
    username: smart_user
    password: SmartPass@123

  data:
    mongodb:
      host: localhost
      port: 27017
      database: smart_access
      username: smart_user
      password: MongoSmartPass@2024
      authentication-database: smart_access

    redis:
      host: localhost
      port: 6379
      password: RedisPass@2024
```

#### 10.3 編譯專案

```bash
cd /opt/smartaccess/backend

# 清理並編譯（跳過測試）
sudo mvn clean package -DskipTests

# 編譯成功後，JAR 檔位於
ls -lh target/smart-access-control-1.0.0.jar
```

#### 10.4 創建 Systemd Service

```bash
sudo vim /etc/systemd/system/smartaccess.service
```

**加入以下內容**：

```ini
[Unit]
Description=Smart Access Control System
After=syslog.target network.target mysql.service mongod.service redis.service

[Service]
Type=simple
User=root
WorkingDirectory=/opt/smartaccess/backend
ExecStart=/usr/bin/java -Xms512m -Xmx1024m -jar /opt/smartaccess/backend/target/smart-access-control-1.0.0.jar
SuccessExitStatus=143
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

#### 10.5 啟動應用

```bash
# 重新載入 systemd
sudo systemctl daemon-reload

# 啟動應用
sudo systemctl start smartaccess

# 設定開機自動啟動
sudo systemctl enable smartaccess

# 查看狀態
sudo systemctl status smartaccess

# 查看日誌
sudo journalctl -u smartaccess -f
```

#### 10.6 設定防火牆

```bash
# 開啟應用端口
sudo firewall-cmd --permanent --add-port=8080/tcp
sudo firewall-cmd --reload
```

#### 10.7 驗證部署

```bash
# 健康檢查
curl http://localhost:8080/api/actuator/health

# 預期輸出
{
  "status": "UP",
  "components": {
    "mongo": { "status": "UP" },
    "redis": { "status": "UP" },
    "db": { "status": "UP" }
  }
}

# 測試登入
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }'
```

---

### 步驟 11：防火牆總結

```bash
# 查看所有開啟的端口
sudo firewall-cmd --list-ports

# 應該包含
# 3306/tcp   - MySQL
# 27017/tcp  - MongoDB
# 6379/tcp   - Redis
# 8080/tcp   - Backend App
# 8081/tcp   - Jenkins
# 8082/tcp   - Nexus

# 如果需要 SSH
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --reload
```

---

### 步驟 12：SELinux 配置（生產環境）

如果不想停用 SELinux，需要配置以下規則：

```bash
# 允許網路連接
sudo setsebool -P httpd_can_network_connect 1

# 允許連接資料庫
sudo setsebool -P httpd_can_network_connect_db 1

# 設定應用目錄 context
sudo semanage fcontext -a -t bin_t "/opt/smartaccess/backend/target/.*\.jar"
sudo restorecon -Rv /opt/smartaccess

# 查看 SELinux 狀態
sudo sestatus
```

---

### 步驟 13：日誌管理

```bash
# 創建日誌目錄
sudo mkdir -p /var/log/smartaccess

# 設定日誌輪替
sudo vim /etc/logrotate.d/smartaccess
```

**加入以下內容**：

```
/var/log/smartaccess/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    create 0644 root root
    sharedscripts
    postrotate
        systemctl reload smartaccess > /dev/null 2>&1 || true
    endscript
}
```

---

### 步驟 14：備份策略

#### 14.1 MySQL 備份

```bash
# 創建備份腳本
sudo vim /usr/local/bin/backup-mysql.sh
```

**腳本內容**：

```bash
#!/bin/bash
BACKUP_DIR="/backup/mysql"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

mysqldump -u smart_user -pSmartPass@123 smart_access \
  | gzip > $BACKUP_DIR/smart_access_$DATE.sql.gz

# 保留最近 30 天的備份
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
```

**設定權限並執行**：

```bash
sudo chmod +x /usr/local/bin/backup-mysql.sh

# 測試
sudo /usr/local/bin/backup-mysql.sh
```

#### 14.2 MongoDB 備份

```bash
# 創建備份腳本
sudo vim /usr/local/bin/backup-mongodb.sh
```

**腳本內容**：

```bash
#!/bin/bash
BACKUP_DIR="/backup/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

mongodump \
  --uri="mongodb://smart_user:MongoSmartPass@2024@localhost:27017/smart_access?authSource=smart_access" \
  --out=$BACKUP_DIR/backup_$DATE

# 壓縮
tar -czf $BACKUP_DIR/backup_$DATE.tar.gz -C $BACKUP_DIR backup_$DATE
rm -rf $BACKUP_DIR/backup_$DATE

# 保留最近 30 天的備份
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete
```

**設定權限**：

```bash
sudo chmod +x /usr/local/bin/backup-mongodb.sh
```

#### 14.3 設定 Cron 定時備份

```bash
# 編輯 crontab
sudo crontab -e
```

**加入以下內容**：

```cron
# 每天凌晨 2 點備份 MySQL
0 2 * * * /usr/local/bin/backup-mysql.sh

# 每天凌晨 3 點備份 MongoDB
0 3 * * * /usr/local/bin/backup-mongodb.sh
```

---

## B. Docker Desktop Kubernetes 部署

適合在本地電腦（Windows/Mac）使用 Docker Desktop 的 Kubernetes 功能進行測試。

### 前置需求

- Docker Desktop（已安裝並啟用 Kubernetes）
- kubectl 命令列工具

### 步驟 1：啟用 Kubernetes

#### Windows/Mac

1. 打開 Docker Desktop
2. 進入 Settings → Kubernetes
3. 勾選 "Enable Kubernetes"
4. 點擊 "Apply & Restart"
5. 等待 Kubernetes 啟動（需要幾分鐘）

**驗證安裝**：

```bash
kubectl version --client
kubectl cluster-info
kubectl get nodes
```

**預期輸出**：

```
NAME             STATUS   ROLES           AGE   VERSION
docker-desktop   Ready    control-plane   1d    v1.28.2
```

---

### 步驟 2：準備專案

```bash
# Clone 專案
git clone <your-repository-url>
cd jackproject2
```

---

### 步驟 3：建置 Docker 映像

#### 3.1 建置後端映像

```bash
cd backend

# 建置 JAR（如果還沒有）
mvn clean package -DskipTests

# 建置 Docker 映像
docker build -t smartaccess-backend:latest .

# 驗證
docker images | grep smartaccess
```

#### 3.2 建置前端映像（如果有）

```bash
cd ../frontend

# 建置前端映像
docker build -t smartaccess-frontend:latest .
```

---

### 步驟 4：套用 Kubernetes YAML

#### 4.1 套用 Namespace

```bash
cd ../k8s

# 創建命名空間
kubectl apply -f namespace/namespace.yml

# 驗證
kubectl get namespaces
```

#### 4.2 套用 Secrets

```bash
# 創建密鑰
kubectl apply -f secrets/app-secrets.yml

# 驗證
kubectl get secrets -n smartaccess
```

#### 4.3 套用 ConfigMaps

```bash
# 創建配置映射
kubectl apply -f configmaps/app-config.yml

# 驗證
kubectl get configmaps -n smartaccess
```

#### 4.4 套用 PersistentVolumeClaims

```bash
# 創建持久化卷聲明
kubectl apply -f volumes/mysql-pvc.yml
kubectl apply -f volumes/mongodb-pvc.yml
kubectl apply -f volumes/redis-pvc.yml

# 驗證
kubectl get pvc -n smartaccess
```

#### 4.5 套用 Deployments

```bash
# 部署 MySQL
kubectl apply -f deployments/mysql-deployment.yml

# 等待 MySQL 就緒
kubectl wait --for=condition=ready pod -l app=mysql -n smartaccess --timeout=120s

# 部署 MongoDB
kubectl apply -f deployments/mongodb-deployment.yml

# 等待 MongoDB 就緒
kubectl wait --for=condition=ready pod -l app=mongodb -n smartaccess --timeout=120s

# 部署 Redis
kubectl apply -f deployments/redis-deployment.yml

# 等待 Redis 就緒
kubectl wait --for=condition=ready pod -l app=redis -n smartaccess --timeout=120s

# 部署後端應用
kubectl apply -f deployments/backend-deployment.yml

# 部署前端（如果有）
kubectl apply -f deployments/frontend-deployment.yml
```

#### 4.6 套用 Services

```bash
# 創建服務
kubectl apply -f services/backend-service.yml
kubectl apply -f services/frontend-service.yml

# 驗證
kubectl get services -n smartaccess
```

#### 4.7 套用 Ingress

```bash
# 創建 Ingress
kubectl apply -f ingress/ingress.yml

# 驗證
kubectl get ingress -n smartaccess
```

---

### 步驟 5：配置 Hosts 文件

由於 Ingress 使用域名，需要配置本地 hosts 文件。

#### Windows

```powershell
# 以管理員身份打開 PowerShell
notepad C:\Windows\System32\drivers\etc\hosts
```

#### Mac/Linux

```bash
sudo vim /etc/hosts
```

**加入以下內容**：

```
127.0.0.1 smartaccess.local
127.0.0.1 api.smartaccess.local
```

---

### 步驟 6：驗證部署

#### 6.1 檢查 Pod 狀態

```bash
# 查看所有 Pod
kubectl get pods -n smartaccess

# 預期所有 Pod 都是 Running 狀態
NAME                         READY   STATUS    RESTARTS   AGE
mysql-xxxx                   1/1     Running   0          5m
mongodb-xxxx                 1/1     Running   0          4m
redis-xxxx                   1/1     Running   0          3m
backend-xxxx                 1/1     Running   0          2m
frontend-xxxx                1/1     Running   0          1m
```

#### 6.2 查看日誌

```bash
# 查看後端日誌
kubectl logs -f deployment/backend -n smartaccess

# 查看特定 Pod 日誌
kubectl logs -f <pod-name> -n smartaccess
```

#### 6.3 測試 API

```bash
# 健康檢查
curl http://api.smartaccess.local/actuator/health

# 或使用 kubectl port-forward
kubectl port-forward -n smartaccess svc/backend 8080:8080

# 然後在另一個終端
curl http://localhost:8080/api/actuator/health
```

#### 6.4 訪問前端

打開瀏覽器訪問：

```
http://smartaccess.local
```

---

### 步驟 7：Debug 方式

#### 7.1 查看 Pod 詳情

```bash
# 查看 Pod 詳細資訊
kubectl describe pod <pod-name> -n smartaccess

# 查看事件
kubectl get events -n smartaccess --sort-by='.lastTimestamp'
```

#### 7.2 進入容器

```bash
# 進入 backend Pod
kubectl exec -it <backend-pod-name> -n smartaccess -- /bin/sh

# 測試資料庫連接
nc -zv mysql 3306
nc -zv mongodb 27017
nc -zv redis 6379

# 退出
exit
```

#### 7.3 重啟 Pod

```bash
# 刪除 Pod（會自動重建）
kubectl delete pod <pod-name> -n smartaccess

# 或重啟 Deployment
kubectl rollout restart deployment/backend -n smartaccess
```

#### 7.4 查看資源使用

```bash
# 查看 Pod 資源使用
kubectl top pods -n smartaccess

# 查看 Node 資源使用
kubectl top nodes
```

---

### 步驟 8：一鍵部署腳本

專案已提供一鍵部署腳本：

```bash
# 使用一鍵部署腳本
cd k8s
chmod +x apply-all.sh
./apply-all.sh
```

**腳本內容**（參考）：

```bash
#!/bin/bash

echo "開始部署 Smart Access Control System..."

# 1. 創建 Namespace
kubectl apply -f namespace/namespace.yml

# 2. 創建 Secrets
kubectl apply -f secrets/app-secrets.yml

# 3. 創建 ConfigMaps
kubectl apply -f configmaps/app-config.yml

# 4. 創建 PVC
kubectl apply -f volumes/

# 5. 部署資料庫
kubectl apply -f deployments/mysql-deployment.yml
kubectl apply -f deployments/mongodb-deployment.yml
kubectl apply -f deployments/redis-deployment.yml

# 等待資料庫就緒
echo "等待資料庫就緒..."
kubectl wait --for=condition=ready pod -l app=mysql -n smartaccess --timeout=120s
kubectl wait --for=condition=ready pod -l app=mongodb -n smartaccess --timeout=120s
kubectl wait --for=condition=ready pod -l app=redis -n smartaccess --timeout=120s

# 6. 部署應用
kubectl apply -f deployments/backend-deployment.yml
kubectl apply -f deployments/frontend-deployment.yml

# 7. 創建 Services
kubectl apply -f services/

# 8. 創建 Ingress
kubectl apply -f ingress/ingress.yml

echo "部署完成！"
echo ""
echo "查看 Pod 狀態："
kubectl get pods -n smartaccess

echo ""
echo "查看 Services："
kubectl get services -n smartaccess

echo ""
echo "請確保 /etc/hosts 包含："
echo "127.0.0.1 smartaccess.local api.smartaccess.local"
```

---

### 步驟 9：清理資源

```bash
# 刪除整個命名空間（會刪除所有資源）
kubectl delete namespace smartaccess

# 或逐個刪除
kubectl delete -f k8s/ingress/
kubectl delete -f k8s/services/
kubectl delete -f k8s/deployments/
kubectl delete -f k8s/volumes/
kubectl delete -f k8s/configmaps/
kubectl delete -f k8s/secrets/
kubectl delete -f k8s/namespace/
```

---

## C. Docker Compose 部署

最簡單的部署方式，適合快速測試。

### 步驟 1：安裝 Docker Compose

```bash
# Linux
sudo dnf install -y docker-compose

# 或使用 pip
sudo pip3 install docker-compose

# 驗證
docker-compose version
```

### 步驟 2：啟動服務

```bash
# 進入專案目錄
cd /path/to/jackproject2

# 啟動所有服務
docker-compose up -d

# 查看日誌
docker-compose logs -f

# 查看服務狀態
docker-compose ps
```

### 步驟 3：停止服務

```bash
# 停止服務
docker-compose stop

# 停止並刪除容器
docker-compose down

# 停止並刪除容器、卷
docker-compose down -v
```

---

## D. 疑難排解

### 問題 1：MySQL 無法啟動

**錯誤訊息**：

```
ERROR 2002 (HY000): Can't connect to local MySQL server through socket '/var/lib/mysql/mysql.sock'
```

**解決方法**：

```bash
# 檢查 MySQL 狀態
sudo systemctl status mysqld

# 查看日誌
sudo tail -f /var/log/mysqld.log

# 檢查端口是否被佔用
sudo netstat -tulpn | grep 3306

# 重啟 MySQL
sudo systemctl restart mysqld
```

---

### 問題 2：MongoDB 認證失敗

**錯誤訊息**：

```
Authentication failed
```

**解決方法**：

```bash
# 確認用戶已創建
mongosh -u admin -p MongoPass@2024 --authenticationDatabase admin

use smart_access
db.getUsers()

# 如果用戶不存在，重新創建
use smart_access
db.createUser({
  user: "smart_user",
  pwd: "MongoSmartPass@2024",
  roles: [ { role: "readWrite", db: "smart_access" } ]
})
```

---

### 問題 3：Redis 連接被拒絕

**錯誤訊息**：

```
Could not connect to Redis at 127.0.0.1:6379: Connection refused
```

**解決方法**：

```bash
# 檢查 Redis 狀態
sudo systemctl status redis

# 檢查 Redis 配置
sudo vim /etc/redis/redis.conf

# 確認 bind 設定
bind 0.0.0.0

# 重啟 Redis
sudo systemctl restart redis

# 測試連接
redis-cli -a RedisPass@2024 PING
```

---

### 問題 4：應用無法連接資料庫

**檢查步驟**：

```bash
# 1. 檢查防火牆
sudo firewall-cmd --list-ports

# 2. 測試資料庫連接
mysql -u smart_user -p -h localhost
mongosh -u smart_user -p --authenticationDatabase smart_access smart_access
redis-cli -a RedisPass@2024

# 3. 檢查應用配置
cat /opt/smartaccess/backend/src/main/resources/application.yml

# 4. 查看應用日誌
sudo journalctl -u smartaccess -n 100 --no-pager
```

---

### 問題 5：Kubernetes Pod 一直 CrashLoopBackOff

**解決方法**：

```bash
# 查看 Pod 日誌
kubectl logs <pod-name> -n smartaccess

# 查看 Pod 詳情
kubectl describe pod <pod-name> -n smartaccess

# 檢查 ConfigMap 和 Secret
kubectl get configmaps -n smartaccess -o yaml
kubectl get secrets -n smartaccess -o yaml

# 檢查環境變數
kubectl exec -it <pod-name> -n smartaccess -- env
```

---

### 問題 6：Ingress 無法訪問

**解決方法**：

```bash
# 檢查 Ingress 狀態
kubectl get ingress -n smartaccess
kubectl describe ingress <ingress-name> -n smartaccess

# 檢查 hosts 文件
cat /etc/hosts

# 測試 Service
kubectl port-forward -n smartaccess svc/backend 8080:8080

# 檢查 Ingress Controller
kubectl get pods -n ingress-nginx
```

---

### 問題 7：記憶體不足

**解決方法**：

```bash
# 檢查記憶體使用
free -h

# 調整 JVM 參數
# 編輯 systemd service 或 Kubernetes deployment
-Xms256m -Xmx512m  # 降低記憶體使用

# Kubernetes 設定資源限制
resources:
  requests:
    memory: "512Mi"
  limits:
    memory: "1Gi"
```

---

## 總結

本文檔提供了三種部署方式的完整步驟：

1. **Rocky Linux 虛擬機部署**：適合生產環境，包含所有組件的詳細安裝步驟
2. **Kubernetes 部署**：適合容器化環境，可快速擴展
3. **Docker Compose 部署**：適合開發測試，最簡單快速

選擇適合您的場景的部署方式，並參考疑難排解部分解決常見問題。

**下一步**：查看 [開發指南](development.md) 了解如何進行本地開發。
