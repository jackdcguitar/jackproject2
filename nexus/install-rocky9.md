# Nexus Repository Manager 安裝指南 - Rocky Linux 9.6

本指南將引導您在 Rocky Linux 9.6 上完整安裝和配置 Nexus Repository Manager 3。

## 目錄
- [系統要求](#系統要求)
- [安裝步驟](#安裝步驟)
- [配置 Nexus](#配置-nexus)
- [創建倉庫](#創建倉庫)
- [配置 Docker Registry](#配置-docker-registry)
- [故障排除](#故障排除)

## 系統要求

- **操作系統**: Rocky Linux 9.6
- **最小內存**: 4GB RAM（推薦 8GB+）
- **磁盤空間**: 至少 100GB 可用空間（用於存儲構件）
- **CPU**: 4 核心（推薦）
- **網絡**: 需要訪問互聯網

## 安裝步驟

### 1. 更新系統

```bash
# 更新系統軟件包
sudo dnf update -y

# 安裝必要工具
sudo dnf install -y wget curl vim tar
```

### 2. 安裝 Java 17

Nexus 3 需要 Java 8 或 Java 17。推薦使用 Java 17。

```bash
# 安裝 OpenJDK 17
sudo dnf install -y java-17-openjdk java-17-openjdk-devel

# 驗證安裝
java -version

# 輸出應該類似:
# openjdk version "17.0.x" 2024-xx-xx LTS
# OpenJDK Runtime Environment (build 17.0.x+x)
# OpenJDK 64-Bit Server VM (build 17.0.x+x, mixed mode, sharing)

# 設置 JAVA_HOME
echo 'export JAVA_HOME=/usr/lib/jvm/java-17-openjdk' | sudo tee -a /etc/profile.d/java.sh
echo 'export PATH=$PATH:$JAVA_HOME/bin' | sudo tee -a /etc/profile.d/java.sh
source /etc/profile.d/java.sh

# 驗證 JAVA_HOME
echo $JAVA_HOME
```

### 3. 創建 Nexus 用戶

```bash
# 創建專用的 nexus 用戶（不允許登錄）
sudo useradd -r -m -U -d /opt/nexus -s /bin/bash nexus

# 設置密碼（可選，如果需要切換到 nexus 用戶）
# sudo passwd nexus
```

### 4. 下載並安裝 Nexus

```bash
# 下載最新版本的 Nexus（截至 2024 年 11 月）
NEXUS_VERSION=3.63.0-01
cd /opt

# 下載 Nexus
sudo wget https://download.sonatype.com/nexus/3/nexus-${NEXUS_VERSION}-unix.tar.gz

# 解壓
sudo tar -xzf nexus-${NEXUS_VERSION}-unix.tar.gz

# 創建符號鏈接（方便升級）
sudo ln -s nexus-${NEXUS_VERSION} nexus

# 查看目錄結構
ls -l /opt/

# 應該看到:
# nexus-3.63.0-01/  (實際目錄)
# nexus -> nexus-3.63.0-01  (符號鏈接)
# sonatype-work/  (數據目錄)
```

### 5. 配置 Nexus 數據目錄

```bash
# 創建數據目錄（如果不存在）
sudo mkdir -p /opt/sonatype-work/nexus3

# 設置目錄所有權
sudo chown -R nexus:nexus /opt/nexus-${NEXUS_VERSION}
sudo chown -R nexus:nexus /opt/nexus
sudo chown -R nexus:nexus /opt/sonatype-work

# 設置權限
sudo chmod -R 755 /opt/nexus
sudo chmod -R 755 /opt/sonatype-work
```

### 6. 配置 Nexus 運行用戶

```bash
# 編輯 nexus.rc 文件，指定運行用戶
sudo vim /opt/nexus/bin/nexus.rc

# 取消註釋並修改為:
run_as_user="nexus"

# 保存並退出
```

### 7. 配置 JVM 參數

```bash
# 編輯 nexus.vmoptions 文件
sudo vim /opt/nexus/bin/nexus.vmoptions

# 根據您的服務器配置調整以下參數:
-Xms2048m
-Xmx2048m
-XX:MaxDirectMemorySize=2048m
-XX:+UnlockDiagnosticVMOptions
-XX:+LogVMOutput
-XX:LogFile=../sonatype-work/nexus3/log/jvm.log
-XX:-OmitStackTraceInFastThrow
-Djava.net.preferIPv4Stack=true
-Dkaraf.home=.
-Dkaraf.base=.
-Dkaraf.etc=etc/karaf
-Djava.util.logging.config.file=etc/karaf/java.util.logging.properties
-Dkaraf.data=../sonatype-work/nexus3
-Dkaraf.log=../sonatype-work/nexus3/log
-Djava.io.tmpdir=../sonatype-work/nexus3/tmp

# 保存並退出
```

### 8. 配置 Nexus 端口（可選）

默認情況下，Nexus 使用端口 8081。如果需要更改：

```bash
# 編輯 nexus-default.properties
sudo vim /opt/nexus/etc/nexus-default.properties

# 找到並修改以下行:
application-port=8081
application-host=0.0.0.0

# 保存並退出
```

### 9. 創建 systemd 服務

```bash
# 創建 systemd 服務文件
sudo vim /etc/systemd/system/nexus.service
```

添加以下內容：

```ini
[Unit]
Description=Nexus Repository Manager
After=network.target

[Service]
Type=forking
LimitNOFILE=65536
User=nexus
Group=nexus
ExecStart=/opt/nexus/bin/nexus start
ExecStop=/opt/nexus/bin/nexus stop
Restart=on-abort
TimeoutSec=600

[Install]
WantedBy=multi-user.target
```

保存並退出。

### 10. 配置防火牆

```bash
# 開放 Nexus 端口 8081
sudo firewall-cmd --permanent --add-port=8081/tcp

# 開放 Docker Registry 端口（如果需要）
sudo firewall-cmd --permanent --add-port=8082/tcp
sudo firewall-cmd --permanent --add-port=8083/tcp

# 重新加載防火牆規則
sudo firewall-cmd --reload

# 驗證防火牆規則
sudo firewall-cmd --list-all
```

### 11. 啟動 Nexus 服務

```bash
# 重新加載 systemd 配置
sudo systemctl daemon-reload

# 啟動 Nexus
sudo systemctl start nexus

# 設置開機自啟
sudo systemctl enable nexus

# 檢查服務狀態
sudo systemctl status nexus

# 查看 Nexus 日誌
sudo tail -f /opt/sonatype-work/nexus3/log/nexus.log
```

**注意**: Nexus 首次啟動可能需要幾分鐘時間，請耐心等待。

### 12. 驗證安裝

```bash
# 檢查 Nexus 是否正在監聽端口
sudo netstat -tlnp | grep 8081

# 或使用 ss 命令
sudo ss -tlnp | grep 8081

# 檢查 Nexus 進程
ps aux | grep nexus

# 等待 Nexus 完全啟動（通常需要 2-3 分鐘）
# 您可以通過日誌確認啟動完成
sudo tail -f /opt/sonatype-work/nexus3/log/nexus.log
# 看到 "Started Sonatype Nexus" 表示啟動成功
```

### 13. 首次登錄

1. 在瀏覽器中打開: `http://YOUR_SERVER_IP:8081`

2. 點擊右上角的 "Sign In" 按鈕

3. 獲取初始管理員密碼:

```bash
sudo cat /opt/sonatype-work/nexus3/admin.password
```

4. 登錄信息:
   - **用戶名**: `admin`
   - **密碼**: 使用上面命令獲取的密碼

5. 首次登錄後，系統會提示您:
   - 設置新的管理員密碼（請使用強密碼）
   - 配置匿名訪問（建議禁用）
   - 完成設置向導

6. 完成設置後，刪除初始密碼文件:

```bash
sudo rm /opt/sonatype-work/nexus3/admin.password
```

## 配置 Nexus

### 1. 啟用 Realms

**設置** → **Security** → **Realms**

將以下 Realms 從左側移到右側（已激活）：
- Docker Bearer Token Realm
- npm Bearer Token Realm
- Maven Indexer

點擊 "Save" 保存。

### 2. 創建 Blob Stores

**設置** → **Repository** → **Blob Stores** → **Create blob store**

創建以下 Blob Stores：

#### Maven Blob Store
- **Name**: `maven-blob`
- **Type**: File
- **Path**: 默認（/opt/sonatype-work/nexus3/blobs/maven-blob）

#### Docker Blob Store
- **Name**: `docker-blob`
- **Type**: File
- **Path**: 默認（/opt/sonatype-work/nexus3/blobs/docker-blob）

#### NPM Blob Store（如果需要）
- **Name**: `npm-blob`
- **Type**: File
- **Path**: 默認（/opt/sonatype-work/nexus3/blobs/npm-blob）

### 3. 配置 Cleanup Policies（清理策略）

**設置** → **Repository** → **Cleanup Policies** → **Create cleanup policy**

#### 示例：清理舊的 SNAPSHOT 版本

- **Name**: `cleanup-maven-snapshots`
- **Format**: maven2
- **Criteria**:
  - Last blob updated: 30 days
  - Component usage: Release type matches `.*-SNAPSHOT`
- 點擊 "Create"

#### 示例：清理舊的 Docker 鏡像

- **Name**: `cleanup-docker-images`
- **Format**: docker
- **Criteria**:
  - Last blob updated: 60 days
  - Component usage: Last downloaded before 90 days
- 點擊 "Create"

### 4. 配置任務

**設置** → **System** → **Tasks**

創建以下任務：

#### Docker - Delete unused manifests and images

- **Task name**: `Docker cleanup`
- **Task frequency**: Daily at 2:00 AM
- **Docker repository**: 選擇您的 Docker 倉庫

#### Compact blob store

- **Task name**: `Compact blob stores`
- **Blob store**: 選擇所有 blob stores
- **Task frequency**: Weekly on Sunday at 3:00 AM

## 創建倉庫

### 1. Maven Hosted Repository（Maven 私有倉庫）

**設置** → **Repository** → **Repositories** → **Create repository** → **maven2 (hosted)**

#### Maven Releases（發布版本）

```
Name: maven-releases
Version policy: Release
Layout policy: Strict
Blob store: maven-blob
Deployment policy: Disable redeploy
```

#### Maven Snapshots（快照版本）

```
Name: maven-snapshots
Version policy: Snapshot
Layout policy: Strict
Blob store: maven-blob
Deployment policy: Allow redeploy
```

### 2. Maven Proxy Repository（Maven 代理倉庫）

**Create repository** → **maven2 (proxy)**

#### Maven Central Proxy

```
Name: maven-central
Remote storage: https://repo1.maven.org/maven2/
Blob store: maven-blob
Maximum component age: 1440 (minutes)
Maximum metadata age: 1440 (minutes)
```

#### Aliyun Maven Proxy（國內加速）

```
Name: maven-aliyun
Remote storage: https://maven.aliyun.com/repository/public
Blob store: maven-blob
Maximum component age: 1440 (minutes)
Maximum metadata age: 1440 (minutes)
```

### 3. Maven Group Repository（Maven 組倉庫）

**Create repository** → **maven2 (group)**

```
Name: maven-public
Blob store: maven-blob
Member repositories (按順序):
  1. maven-releases
  2. maven-snapshots
  3. maven-aliyun (或 maven-central)
```

這個組倉庫將作為您的主要 Maven 倉庫 URL。

### 4. Docker Hosted Repository（Docker 私有倉庫）

**Create repository** → **docker (hosted)**

```
Name: docker-hosted
HTTP: 8082 (或其他端口)
Enable Docker V1 API: 不勾選（V1 已廢棄）
Blob store: docker-blob
Deployment policy: Allow redeploy
```

保存後，確保防火牆開放 8082 端口。

### 5. Docker Proxy Repository（Docker Hub 代理）

**Create repository** → **docker (proxy)**

```
Name: docker-hub
HTTP: 不配置（僅通過 group 訪問）
Enable Docker V1 API: 不勾選
Remote storage: https://registry-1.docker.io
Docker Index: Use Docker Hub
Blob store: docker-blob
Maximum component age: 1440
Maximum metadata age: 1440
```

#### 國內 Docker 鏡像代理（可選）

```
Name: docker-aliyun
Remote storage: https://registry.cn-hangzhou.aliyuncs.com
```

### 6. Docker Group Repository（Docker 組倉庫）

**Create repository** → **docker (group)**

```
Name: docker-group
HTTP: 8083
Enable Docker V1 API: 不勾選
Blob store: docker-blob
Member repositories (按順序):
  1. docker-hosted
  2. docker-hub (或 docker-aliyun)
```

## 配置 Docker Registry

### 1. 配置 HTTP 連接器

編輯 Nexus 配置以支持多個 HTTP 連接器：

```bash
# 編輯 nexus-default.properties
sudo vim /opt/nexus/etc/nexus-default.properties
```

確保包含：

```properties
application-port-ssl=8443
nexus-args=${jetty.etc}/jetty.xml,${jetty.etc}/jetty-http.xml,${jetty.etc}/jetty-requestlog.xml
```

重啟 Nexus：

```bash
sudo systemctl restart nexus
```

### 2. 配置 Docker 客戶端

在 Docker 客戶端機器上：

```bash
# 對於 HTTP 連接（非 HTTPS），需要配置 Docker daemon
sudo vim /etc/docker/daemon.json
```

添加：

```json
{
  "insecure-registries": [
    "nexus.example.com:8082",
    "nexus.example.com:8083"
  ],
  "registry-mirrors": [
    "http://nexus.example.com:8083"
  ]
}
```

重啟 Docker：

```bash
sudo systemctl restart docker
```

### 3. 配置 HTTPS（生產環境推薦）

#### 方法 1: 使用 Nginx 反向代理

```bash
# 安裝 Nginx
sudo dnf install -y nginx

# 創建配置文件
sudo vim /etc/nginx/conf.d/nexus.conf
```

Nginx 配置內容：

```nginx
# Nexus Web UI
server {
    listen 80;
    server_name nexus.example.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name nexus.example.com;

    ssl_certificate /etc/nginx/ssl/nexus.crt;
    ssl_certificate_key /etc/nginx/ssl/nexus.key;

    client_max_body_size 1G;

    location / {
        proxy_pass http://127.0.0.1:8081;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Docker Hosted Registry
server {
    listen 443 ssl http2;
    server_name docker.example.com;

    ssl_certificate /etc/nginx/ssl/docker.crt;
    ssl_certificate_key /etc/nginx/ssl/docker.key;

    client_max_body_size 1G;

    location / {
        proxy_pass http://127.0.0.1:8082;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Docker Group Registry
server {
    listen 443 ssl http2;
    server_name docker-group.example.com;

    ssl_certificate /etc/nginx/ssl/docker-group.crt;
    ssl_certificate_key /etc/nginx/ssl/docker-group.key;

    client_max_body_size 1G;

    location / {
        proxy_pass http://127.0.0.1:8083;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

啟動 Nginx：

```bash
sudo systemctl start nginx
sudo systemctl enable nginx
```

#### 方法 2: 使用 Let's Encrypt 免費證書

```bash
# 安裝 Certbot
sudo dnf install -y certbot python3-certbot-nginx

# 獲取證書
sudo certbot --nginx -d nexus.example.com -d docker.example.com -d docker-group.example.com

# 證書會自動配置到 Nginx
```

## 使用 Nexus

### 1. Maven 配置

編輯 `~/.m2/settings.xml`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://maven.apache.org/SETTINGS/1.0.0
          http://maven.apache.org/xsd/settings-1.0.0.xsd">

    <servers>
        <server>
            <id>nexus</id>
            <username>admin</username>
            <password>your-password</password>
        </server>
        <server>
            <id>maven-releases</id>
            <username>admin</username>
            <password>your-password</password>
        </server>
        <server>
            <id>maven-snapshots</id>
            <username>admin</username>
            <password>your-password</password>
        </server>
    </servers>

    <mirrors>
        <mirror>
            <id>nexus</id>
            <mirrorOf>*</mirrorOf>
            <url>http://nexus.example.com:8081/repository/maven-public/</url>
        </mirror>
    </mirrors>

    <profiles>
        <profile>
            <id>nexus</id>
            <repositories>
                <repository>
                    <id>central</id>
                    <url>http://nexus.example.com:8081/repository/maven-public/</url>
                    <releases><enabled>true</enabled></releases>
                    <snapshots><enabled>true</enabled></snapshots>
                </repository>
            </repositories>
            <pluginRepositories>
                <pluginRepository>
                    <id>central</id>
                    <url>http://nexus.example.com:8081/repository/maven-public/</url>
                    <releases><enabled>true</enabled></releases>
                    <snapshots><enabled>true</enabled></snapshots>
                </pluginRepository>
            </pluginRepositories>
        </profile>
    </profiles>

    <activeProfiles>
        <activeProfile>nexus</activeProfile>
    </activeProfiles>
</settings>
```

在項目 `pom.xml` 中添加部署配置：

```xml
<distributionManagement>
    <repository>
        <id>maven-releases</id>
        <url>http://nexus.example.com:8081/repository/maven-releases/</url>
    </repository>
    <snapshotRepository>
        <id>maven-snapshots</id>
        <url>http://nexus.example.com:8081/repository/maven-snapshots/</url>
    </snapshotRepository>
</distributionManagement>
```

### 2. Docker 使用

```bash
# 登錄到 Nexus Docker Registry
docker login nexus.example.com:8082
# 輸入用戶名和密碼

# 標記鏡像
docker tag my-image:latest nexus.example.com:8082/my-image:latest

# 推送鏡像
docker push nexus.example.com:8082/my-image:latest

# 拉取鏡像
docker pull nexus.example.com:8082/my-image:latest

# 從 Docker Hub 通過 Nexus 拉取（使用 group repository）
docker pull nexus.example.com:8083/nginx:latest
```

## SELinux 配置（如果啟用）

```bash
# 檢查 SELinux 狀態
getenforce

# 如果是 Enforcing，配置 SELinux 策略
sudo semanage port -a -t http_port_t -p tcp 8081
sudo semanage port -a -t http_port_t -p tcp 8082
sudo semanage port -a -t http_port_t -p tcp 8083

# 設置文件上下文
sudo semanage fcontext -a -t bin_t "/opt/nexus/bin/nexus"
sudo restorecon -v /opt/nexus/bin/nexus
```

## 故障排除

### Nexus 無法啟動

```bash
# 查看 Nexus 日誌
sudo tail -f /opt/sonatype-work/nexus3/log/nexus.log

# 查看 JVM 日誌
sudo tail -f /opt/sonatype-work/nexus3/log/jvm.log

# 檢查 systemd 服務狀態
sudo systemctl status nexus

# 查看 systemd 日誌
sudo journalctl -u nexus -f
```

### 內存不足錯誤

```bash
# 增加 JVM 堆內存
sudo vim /opt/nexus/bin/nexus.vmoptions

# 調整以下值（根據服務器配置）:
-Xms4096m
-Xmx4096m
-XX:MaxDirectMemorySize=4096m

# 重啟 Nexus
sudo systemctl restart nexus
```

### 端口已被占用

```bash
# 檢查端口使用情況
sudo netstat -tlnp | grep 8081
sudo lsof -i :8081

# 修改 Nexus 端口
sudo vim /opt/nexus/etc/nexus-default.properties

# 修改 application-port
application-port=8090

# 重啟 Nexus
sudo systemctl restart nexus
```

### 磁盤空間不足

```bash
# 檢查磁盤使用
df -h
du -sh /opt/sonatype-work/nexus3/*

# 運行清理任務
# 在 Nexus Web UI 中: Administration → System → Tasks
# 手動執行 "Compact blob store" 和相關清理任務

# 或手動清理舊的構件（謹慎操作）
```

### 權限問題

```bash
# 重新設置權限
sudo chown -R nexus:nexus /opt/nexus
sudo chown -R nexus:nexus /opt/sonatype-work
sudo chmod -R 755 /opt/nexus
sudo chmod -R 755 /opt/sonatype-work
```

### Docker 登錄失敗

```bash
# 確保 Docker Bearer Token Realm 已啟用
# Web UI: Settings → Security → Realms

# 檢查防火牆
sudo firewall-cmd --list-all

# 檢查 Docker daemon 配置
cat /etc/docker/daemon.json

# 重啟 Docker
sudo systemctl restart docker
```

## 備份和恢復

### 創建備份腳本

```bash
sudo vim /usr/local/bin/nexus-backup.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/backup/nexus"
NEXUS_DATA="/opt/sonatype-work/nexus3"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# 停止 Nexus
sudo systemctl stop nexus

# 備份數據
tar -czf $BACKUP_DIR/nexus-data-$DATE.tar.gz $NEXUS_DATA

# 啟動 Nexus
sudo systemctl start nexus

# 保留最近 7 天的備份
find $BACKUP_DIR -name "nexus-data-*.tar.gz" -mtime +7 -delete

echo "Backup completed: nexus-data-$DATE.tar.gz"
```

```bash
# 設置執行權限
sudo chmod +x /usr/local/bin/nexus-backup.sh

# 添加到 crontab（每天凌晨 3 點執行）
sudo crontab -e
0 3 * * * /usr/local/bin/nexus-backup.sh
```

### 恢復備份

```bash
# 停止 Nexus
sudo systemctl stop nexus

# 恢復數據
sudo tar -xzf /backup/nexus/nexus-data-YYYYMMDD_HHMMSS.tar.gz -C /

# 設置權限
sudo chown -R nexus:nexus /opt/sonatype-work

# 啟動 Nexus
sudo systemctl start nexus
```

## 監控和維護

### 查看系統資源使用

```bash
# CPU 和內存使用
top -u nexus

# 磁盤使用
df -h
du -sh /opt/sonatype-work/nexus3/*

# 查看 Nexus 進程
ps aux | grep nexus
```

### 定期維護任務

1. 清理舊的構件和鏡像
2. 壓縮 Blob Stores
3. 檢查磁盤空間
4. 審查訪問日誌
5. 更新 Nexus 版本
6. 備份數據

## 升級 Nexus

```bash
# 備份當前版本
sudo /usr/local/bin/nexus-backup.sh

# 停止 Nexus
sudo systemctl stop nexus

# 下載新版本
NEW_VERSION=3.64.0-01
cd /opt
sudo wget https://download.sonatype.com/nexus/3/nexus-${NEW_VERSION}-unix.tar.gz
sudo tar -xzf nexus-${NEW_VERSION}-unix.tar.gz

# 更新符號鏈接
sudo rm /opt/nexus
sudo ln -s /opt/nexus-${NEW_VERSION} /opt/nexus

# 設置權限
sudo chown -R nexus:nexus /opt/nexus-${NEW_VERSION}

# 啟動 Nexus
sudo systemctl start nexus

# 查看日誌確認啟動成功
sudo tail -f /opt/sonatype-work/nexus3/log/nexus.log
```

## 總結

現在您已經在 Rocky Linux 9.6 上成功安裝並配置了 Nexus Repository Manager。下一步：

1. 配置用戶和角色權限
2. 創建更多倉庫類型（NPM、PyPI 等）
3. 集成到 CI/CD 流程（Jenkins）
4. 配置 HTTPS 和域名
5. 設置監控和告警

## 參考資源

- [Nexus 官方文檔](https://help.sonatype.com/repomanager3)
- [Nexus Docker Registry 指南](https://help.sonatype.com/repomanager3/nexus-repository-administration/formats/docker-registry)
- [Nexus Maven Repository 指南](https://help.sonatype.com/repomanager3/nexus-repository-administration/formats/maven-repositories)
- [Rocky Linux 文檔](https://docs.rockylinux.org/)
