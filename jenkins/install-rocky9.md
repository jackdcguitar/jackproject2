# Jenkins 安裝指南 - Rocky Linux 9.6

本指南將引導您在 Rocky Linux 9.6 上完整安裝和配置 Jenkins。

## 目錄
- [系統要求](#系統要求)
- [安裝步驟](#安裝步驟)
- [配置 Jenkins](#配置-jenkins)
- [安裝插件](#安裝插件)
- [配置工具](#配置工具)
- [故障排除](#故障排除)

## 系統要求

- **操作系統**: Rocky Linux 9.6
- **最小內存**: 4GB RAM（推薦 8GB+）
- **磁盤空間**: 至少 50GB 可用空間
- **CPU**: 2 核心（推薦 4 核心+）
- **網絡**: 需要訪問互聯網

## 安裝步驟

### 1. 更新系統

```bash
# 更新系統軟件包
sudo dnf update -y

# 安裝必要工具
sudo dnf install -y wget curl vim git
```

### 2. 安裝 Java 17

Jenkins 需要 Java 17 LTS 版本。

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

### 3. 安裝 Jenkins

```bash
# 添加 Jenkins 官方倉庫
sudo wget -O /etc/yum.repos.d/jenkins.repo \
    https://pkg.jenkins.io/redhat-stable/jenkins.repo

# 導入 GPG 密鑰
sudo rpm --import https://pkg.jenkins.io/redhat-stable/jenkins.io-2023.key

# 升級倉庫
sudo dnf upgrade -y

# 安裝 Jenkins
sudo dnf install -y jenkins

# 檢查 Jenkins 版本
jenkins --version
```

### 4. 配置防火牆

```bash
# 開放 Jenkins 端口（默認 8080）
sudo firewall-cmd --permanent --add-port=8080/tcp
sudo firewall-cmd --reload

# 驗證防火牆規則
sudo firewall-cmd --list-all
```

### 5. 啟動 Jenkins 服務

```bash
# 啟動 Jenkins
sudo systemctl start jenkins

# 設置開機自啟
sudo systemctl enable jenkins

# 檢查服務狀態
sudo systemctl status jenkins

# 如果需要重啟
sudo systemctl restart jenkins

# 如果需要停止
sudo systemctl stop jenkins
```

### 6. 獲取初始管理員密碼

```bash
# 查看初始密碼
sudo cat /var/lib/jenkins/secrets/initialAdminPassword

# 複製顯示的密碼，用於首次登錄
```

### 7. 首次訪問 Jenkins

1. 在瀏覽器中打開: `http://YOUR_SERVER_IP:8080`
2. 輸入初始管理員密碼
3. 選擇 "Install suggested plugins" 或自定義插件

## 配置 Jenkins

### 1. 創建管理員用戶

在首次設置過程中，創建您的管理員賬戶：
- **用戶名**: admin
- **密碼**: 設置強密碼
- **全名**: Administrator
- **郵箱**: admin@example.com

### 2. 配置 Jenkins URL

設置 Jenkins 的訪問 URL：
- 默認: `http://YOUR_SERVER_IP:8080`
- 生產環境建議使用域名: `http://jenkins.example.com`

### 3. 調整 JVM 參數（可選但推薦）

```bash
# 編輯 Jenkins 配置文件
sudo vim /usr/lib/systemd/system/jenkins.service

# 找到 Environment="JAVA_OPTS=..." 行，修改為:
Environment="JAVA_OPTS=-Djava.awt.headless=true -Xmx2048m -Xms1024m -XX:MaxPermSize=512m"

# 重新加載 systemd 配置
sudo systemctl daemon-reload

# 重啟 Jenkins
sudo systemctl restart jenkins
```

### 4. 配置 Jenkins 工作目錄權限

```bash
# 確保 Jenkins 用戶有正確的權限
sudo chown -R jenkins:jenkins /var/lib/jenkins
sudo chmod -R 755 /var/lib/jenkins
```

## 安裝插件

### 必需插件

通過 Jenkins Web UI 安裝以下插件：

**Manage Jenkins** → **Manage Plugins** → **Available**

#### 1. Docker 相關插件

```
- Docker Pipeline
- Docker
- Docker Commons
- Docker API Plugin
```

安裝 Docker 到系統：

```bash
# 安裝 Docker
sudo dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
sudo dnf install -y docker-ce docker-ce-cli containerd.io

# 啟動 Docker
sudo systemctl start docker
sudo systemctl enable docker

# 將 Jenkins 用戶加入 docker 組
sudo usermod -aG docker jenkins

# 重啟 Jenkins 以應用組更改
sudo systemctl restart jenkins

# 驗證 Docker
docker --version
```

#### 2. Kubernetes 相關插件

```
- Kubernetes
- Kubernetes CLI
- Kubernetes Credentials Provider
```

安裝 kubectl：

```bash
# 下載 kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"

# 安裝 kubectl
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl

# 驗證安裝
kubectl version --client
```

#### 3. Maven 相關插件

```
- Maven Integration
- Pipeline Maven Integration
- Config File Provider
```

安裝 Maven：

```bash
# 安裝 Maven
sudo dnf install -y maven

# 驗證安裝
mvn -version

# 或手動安裝最新版本
MAVEN_VERSION=3.9.6
wget https://dlcdn.apache.org/maven/maven-3/${MAVEN_VERSION}/binaries/apache-maven-${MAVEN_VERSION}-bin.tar.gz
sudo tar -xzf apache-maven-${MAVEN_VERSION}-bin.tar.gz -C /opt
sudo ln -s /opt/apache-maven-${MAVEN_VERSION} /opt/maven

# 設置環境變量
echo 'export M2_HOME=/opt/maven' | sudo tee -a /etc/profile.d/maven.sh
echo 'export PATH=$PATH:$M2_HOME/bin' | sudo tee -a /etc/profile.d/maven.sh
source /etc/profile.d/maven.sh
```

#### 4. Nexus 相關插件

```
- Nexus Artifact Uploader
- Nexus Platform Plugin
```

#### 5. 代碼質量插件

```
- SonarQube Scanner
- Warnings Next Generation (代碼警告)
```

#### 6. 通知插件

```
- Slack Notification
- Email Extension Plugin
- Mailer Plugin
```

#### 7. 版本控制插件

```
- Git
- GitHub
- GitLab
- Bitbucket
```

#### 8. 其他實用插件

```
- Pipeline
- Pipeline: Stage View
- Blue Ocean (現代化 UI)
- Credentials Binding
- Build Timeout
- Timestamper
- Workspace Cleanup
- Config File Provider
- AnsiColor (彩色日誌輸出)
```

### 批量安裝插件（通過 CLI）

```bash
# 創建插件列表文件
cat > /tmp/jenkins-plugins.txt << 'EOF'
docker-workflow
docker-plugin
kubernetes
kubernetes-cli
maven-plugin
pipeline-maven
nexus-artifact-uploader
sonar
git
github
slack
email-ext
credentials-binding
workflow-aggregator
blueocean
timestamper
ws-cleanup
config-file-provider
ansicolor
EOF

# 使用 Jenkins CLI 安裝插件
JENKINS_URL="http://localhost:8080"
JENKINS_USER="admin"
JENKINS_TOKEN="YOUR_API_TOKEN"

while read plugin; do
    java -jar jenkins-cli.jar -s $JENKINS_URL -auth $JENKINS_USER:$JENKINS_TOKEN install-plugin $plugin
done < /tmp/jenkins-plugins.txt

# 重啟 Jenkins
java -jar jenkins-cli.jar -s $JENKINS_URL -auth $JENKINS_USER:$JENKINS_TOKEN safe-restart
```

## 配置工具

### 1. 配置 Maven

**Manage Jenkins** → **Global Tool Configuration** → **Maven**

- Name: `Maven-3.9.6`
- Install automatically: 勾選
- Version: 選擇最新版本

或使用系統安裝的 Maven：
- Name: `System Maven`
- MAVEN_HOME: `/opt/maven`

### 2. 配置 JDK

**Manage Jenkins** → **Global Tool Configuration** → **JDK**

- Name: `JDK-17`
- JAVA_HOME: `/usr/lib/jvm/java-17-openjdk`
- Install automatically: 取消勾選

### 3. 配置 Docker

**Manage Jenkins** → **Global Tool Configuration** → **Docker**

- Name: `Docker`
- Install automatically: 取消勾選（使用系統 Docker）

### 4. 配置 Git

通常 Git 會自動檢測，但也可以手動配置：

**Manage Jenkins** → **Global Tool Configuration** → **Git**

- Name: `Default`
- Path to Git executable: `/usr/bin/git`

### 5. 配置 Nexus 憑證

**Manage Jenkins** → **Manage Credentials** → **System** → **Global credentials**

點擊 "Add Credentials"：

- **Kind**: Username with password
- **Scope**: Global
- **Username**: nexus-user
- **Password**: your-nexus-password
- **ID**: nexus-credentials
- **Description**: Nexus Repository Credentials

### 6. 配置 Kubernetes 憑證

**Manage Jenkins** → **Manage Credentials** → **System** → **Global credentials**

點擊 "Add Credentials"：

- **Kind**: Secret file
- **Scope**: Global
- **File**: 上傳 kubeconfig 文件
- **ID**: kubeconfig
- **Description**: Kubernetes Config

或使用 Secret text：

- **Kind**: Secret text
- **Secret**: 粘貼 kubeconfig 內容
- **ID**: kubeconfig
- **Description**: Kubernetes Config

### 7. 配置 SonarQube

**Manage Jenkins** → **Configure System** → **SonarQube servers**

- Name: `SonarQube`
- Server URL: `http://sonarqube.example.com:9000`
- Server authentication token: 添加 SonarQube token

### 8. 配置郵件通知

**Manage Jenkins** → **Configure System** → **Extended E-mail Notification**

```
SMTP server: smtp.gmail.com
SMTP Port: 587
Use TLS: 勾選
Credentials: 添加郵箱憑證
Default user e-mail suffix: @example.com
```

### 9. 配置 Slack 通知

**Manage Jenkins** → **Configure System** → **Slack**

```
Workspace: your-workspace
Credential: 添加 Slack token
Default channel: #devops
```

## 配置 Maven Settings

創建 Maven settings.xml 配置：

**Manage Jenkins** → **Managed files** → **Add a new Config**

選擇 "Global Maven settings.xml"，內容如下：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://maven.apache.org/SETTINGS/1.0.0
          http://maven.apache.org/xsd/settings-1.0.0.xsd">

    <servers>
        <server>
            <id>nexus</id>
            <username>${env.NEXUS_USER}</username>
            <password>${env.NEXUS_PASS}</password>
        </server>
        <server>
            <id>maven-releases</id>
            <username>${env.NEXUS_USER}</username>
            <password>${env.NEXUS_PASS}</password>
        </server>
        <server>
            <id>maven-snapshots</id>
            <username>${env.NEXUS_USER}</username>
            <password>${env.NEXUS_PASS}</password>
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

保存時的 ID 設為: `maven-settings`

## SELinux 配置（如果啟用）

```bash
# 檢查 SELinux 狀態
getenforce

# 如果是 Enforcing，需要配置 SELinux 策略
sudo semanage port -a -t http_port_t -p tcp 8080

# 或者臨時禁用 SELinux（不推薦生產環境）
sudo setenforce 0

# 永久禁用 SELinux（修改配置文件）
sudo vim /etc/selinux/config
# 設置: SELINUX=disabled
```

## 故障排除

### Jenkins 無法啟動

```bash
# 查看 Jenkins 日誌
sudo journalctl -u jenkins -f

# 查看 Jenkins 日誌文件
sudo tail -f /var/log/jenkins/jenkins.log

# 檢查端口是否被占用
sudo netstat -tlnp | grep 8080
sudo lsof -i :8080
```

### 權限問題

```bash
# 修復 Jenkins 目錄權限
sudo chown -R jenkins:jenkins /var/lib/jenkins
sudo chown -R jenkins:jenkins /var/cache/jenkins
sudo chown -R jenkins:jenkins /var/log/jenkins

# 如果使用 Docker，確保 Jenkins 用戶在 docker 組
sudo usermod -aG docker jenkins
sudo systemctl restart jenkins
```

### 內存不足

```bash
# 調整 JVM 參數
sudo vim /usr/lib/systemd/system/jenkins.service

# 修改 JAVA_OPTS
Environment="JAVA_OPTS=-Xmx4096m -Xms2048m"

sudo systemctl daemon-reload
sudo systemctl restart jenkins
```

### 更改 Jenkins 端口

```bash
# 編輯 Jenkins 配置
sudo vim /usr/lib/systemd/system/jenkins.service

# 找到並修改:
Environment="JENKINS_PORT=8090"

# 重新加載並重啟
sudo systemctl daemon-reload
sudo systemctl restart jenkins

# 更新防火牆規則
sudo firewall-cmd --permanent --remove-port=8080/tcp
sudo firewall-cmd --permanent --add-port=8090/tcp
sudo firewall-cmd --reload
```

### 重置管理員密碼

```bash
# 停止 Jenkins
sudo systemctl stop jenkins

# 編輯配置文件，禁用安全性
sudo vim /var/lib/jenkins/config.xml

# 將 <useSecurity>true</useSecurity> 改為 false
# 刪除 <authorizationStrategy> 和 <securityRealm> 部分

# 啟動 Jenkins
sudo systemctl start jenkins

# 訪問 Jenkins，重新配置用戶
# 完成後重新啟用安全性
```

### 插件安裝失敗

```bash
# 清理插件緩存
sudo rm -rf /var/lib/jenkins/plugins/*.hpi.tmp
sudo rm -rf /var/lib/jenkins/plugins/*.jpi.tmp

# 重啟 Jenkins
sudo systemctl restart jenkins

# 手動下載插件並安裝
cd /var/lib/jenkins/plugins/
sudo wget https://updates.jenkins.io/download/plugins/PLUGIN_NAME/PLUGIN_VERSION/PLUGIN_NAME.hpi
sudo chown jenkins:jenkins PLUGIN_NAME.hpi
sudo systemctl restart jenkins
```

## 安全加固建議

### 1. 啟用 CSRF 保護

**Manage Jenkins** → **Configure Global Security**
- 勾選 "Prevent Cross Site Request Forgery exploits"

### 2. 配置授權策略

**Manage Jenkins** → **Configure Global Security** → **Authorization**
- 選擇 "Matrix-based security" 或 "Project-based Matrix Authorization Strategy"

### 3. 啟用代理設置

**Manage Jenkins** → **Configure Global Security** → **Agents**
- 設置 "TCP port for inbound agents" 為固定端口
- 勾選 "Enable Agent → Controller Access Control"

### 4. 使用 HTTPS（生產環境必需）

```bash
# 安裝 Nginx 作為反向代理
sudo dnf install -y nginx

# 配置 Nginx
sudo vim /etc/nginx/conf.d/jenkins.conf
```

Nginx 配置內容：

```nginx
upstream jenkins {
    server 127.0.0.1:8080 fail_timeout=0;
}

server {
    listen 80;
    server_name jenkins.example.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name jenkins.example.com;

    ssl_certificate /etc/nginx/ssl/jenkins.crt;
    ssl_certificate_key /etc/nginx/ssl/jenkins.key;

    location / {
        proxy_pass http://jenkins;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_redirect http:// https://;

        # Required for Jenkins websocket agents
        proxy_http_version 1.1;
        proxy_request_buffering off;
        proxy_buffering off;
    }
}
```

```bash
# 啟動 Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# 開放 HTTPS 端口
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

### 5. 定期備份

```bash
# 創建備份腳本
sudo vim /usr/local/bin/jenkins-backup.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/backup/jenkins"
JENKINS_HOME="/var/lib/jenkins"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# 備份 Jenkins 主目錄
tar -czf $BACKUP_DIR/jenkins-home-$DATE.tar.gz \
    --exclude='workspace' \
    --exclude='*.war' \
    $JENKINS_HOME

# 保留最近 7 天的備份
find $BACKUP_DIR -name "jenkins-home-*.tar.gz" -mtime +7 -delete

echo "Backup completed: jenkins-home-$DATE.tar.gz"
```

```bash
# 設置執行權限
sudo chmod +x /usr/local/bin/jenkins-backup.sh

# 添加到 crontab（每天凌晨 2 點執行）
sudo crontab -e
0 2 * * * /usr/local/bin/jenkins-backup.sh
```

## 監控和維護

### 查看系統資源使用

```bash
# CPU 和內存使用
top -u jenkins

# 磁盤使用
df -h
du -sh /var/lib/jenkins/*

# 查看 Jenkins 進程
ps aux | grep jenkins
```

### 定期維護任務

1. 清理舊的構建記錄
2. 更新插件
3. 檢查磁盤空間
4. 審查安全日誌
5. 更新 Jenkins 版本

## 總結

現在您已經在 Rocky Linux 9.6 上成功安裝並配置了 Jenkins。下一步：

1. 創建第一個 Pipeline 項目
2. 配置與 Nexus 和 Kubernetes 的集成
3. 設置自動化構建觸發器
4. 配置通知和監控

## 參考資源

- [Jenkins 官方文檔](https://www.jenkins.io/doc/)
- [Jenkins Pipeline 文檔](https://www.jenkins.io/doc/book/pipeline/)
- [Jenkins 插件索引](https://plugins.jenkins.io/)
- [Rocky Linux 文檔](https://docs.rockylinux.org/)
