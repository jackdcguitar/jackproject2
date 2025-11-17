# CI/CD 配置文檔

本文檔說明 Smart Access Control System 項目的 Jenkins 和 Nexus 配置。

## 📁 文件結構

```
/home/user/jackproject2/
├── Jenkinsfile                          # Jenkins Pipeline 配置
├── jenkins/
│   ├── install-rocky9.md               # Jenkins 安裝指南（Rocky Linux 9.6）
│   └── config.xml                      # Jenkins 示範配置文件
├── nexus/
│   ├── install-rocky9.md               # Nexus 安裝指南（Rocky Linux 9.6）
│   └── repositories.md                 # Nexus 倉庫配置詳解
└── scripts/
    ├── build-and-push.sh               # 構建並推送到 Nexus 的腳本
    ├── deploy-to-k8s.sh                # 部署到 Kubernetes 的腳本
    └── cleanup.sh                      # 清理腳本
```

## 🚀 快速開始

### 1. 安裝 Jenkins 和 Nexus

#### 安裝 Jenkins
```bash
# 詳細步驟請參考：/home/user/jackproject2/jenkins/install-rocky9.md
sudo dnf install -y java-17-openjdk
# ... 按照文檔繼續安裝
```

#### 安裝 Nexus
```bash
# 詳細步驟請參考：/home/user/jackproject2/nexus/install-rocky9.md
sudo dnf install -y java-17-openjdk
# ... 按照文檔繼續安裝
```

### 2. 配置 Nexus 倉庫

參考 `/home/user/jackproject2/nexus/repositories.md` 創建以下倉庫：

- **Maven 倉庫**:
  - maven-releases（發布版本）
  - maven-snapshots（快照版本）
  - maven-public（組倉庫）

- **Docker 倉庫**:
  - docker-hosted（端口 8082）
  - docker-group（端口 8083）

### 3. 配置 Jenkins

#### 創建 Pipeline 項目

1. 登錄 Jenkins → **New Item**
2. 輸入項目名稱：`smart-access-control`
3. 選擇 **Pipeline**
4. 在 Pipeline 配置中：
   - Definition: **Pipeline script from SCM**
   - SCM: **Git**
   - Repository URL: 您的 Git 倉庫 URL
   - Script Path: `Jenkinsfile`

#### 配置環境變數

在 Jenkins 中設置以下環境變數：

**Manage Jenkins** → **Configure System** → **Global properties** → **Environment variables**

```
NEXUS_URL=http://nexus.example.com:8081
NEXUS_DOCKER_REGISTRY=nexus.example.com:8082
K8S_NAMESPACE=smart-access
```

#### 配置憑證

**Manage Jenkins** → **Manage Credentials** → **Global credentials**

1. **Nexus 憑證**:
   - Kind: Username with password
   - ID: `nexus-credentials`
   - Username: admin
   - Password: [您的 Nexus 密碼]

2. **Kubernetes 憑證**:
   - Kind: Secret file
   - ID: `kubeconfig`
   - File: 上傳 kubeconfig 文件

## 📜 使用腳本

### build-and-push.sh - 構建並推送

構建應用並推送 Docker 鏡像到 Nexus。

```bash
# 基本使用
export NEXUS_PASS="your-nexus-password"
./scripts/build-and-push.sh

# 指定版本
./scripts/build-and-push.sh -v 1.0.0

# 僅構建後端
./scripts/build-and-push.sh -b -v 1.0.0

# 跳過測試
./scripts/build-and-push.sh -s

# 完整示例：生產環境構建
./scripts/build-and-push.sh -e prod -v 1.0.0
```

**參數說明**:
- `-e, --env`: 環境 (dev|staging|prod)，默認 dev
- `-v, --version`: 版本標籤，默認 latest
- `-b, --backend-only`: 僅構建後端
- `-f, --frontend-only`: 僅構建前端
- `-s, --skip-tests`: 跳過測試

### deploy-to-k8s.sh - 部署到 Kubernetes

將應用部署到 Kubernetes 集群。

```bash
# 基本使用
./scripts/deploy-to-k8s.sh

# 部署特定版本
./scripts/deploy-to-k8s.sh -v 1.0.0

# 部署到生產環境並等待完成
./scripts/deploy-to-k8s.sh -e prod -v 1.0.0 -w

# 僅部署後端
./scripts/deploy-to-k8s.sh -b -v 1.0.0

# 預覽部署（不實際執行）
./scripts/deploy-to-k8s.sh -d
```

**參數說明**:
- `-e, --env`: 環境 (dev|staging|prod)
- `-n, --namespace`: Kubernetes 命名空間
- `-v, --version`: 鏡像版本
- `-b, --backend-only`: 僅部署後端
- `-f, --frontend-only`: 僅部署前端
- `-d, --dry-run`: 預覽模式
- `-w, --wait`: 等待部署完成

### cleanup.sh - 清理資源

清理 Docker、Kubernetes 和構建產物。

```bash
# 清理所有資源
./scripts/cleanup.sh -a

# 僅清理 Docker 資源
./scripts/cleanup.sh -d

# 僅清理 Kubernetes 資源
./scripts/cleanup.sh -k

# 僅清理構建產物
./scripts/cleanup.sh -b

# 強制清理（不詢問確認）
./scripts/cleanup.sh -d -f
```

**參數說明**:
- `-a, --all`: 清理所有資源
- `-d, --docker`: 清理 Docker 資源
- `-k, --k8s`: 清理 Kubernetes 資源
- `-b, --build`: 清理構建產物
- `-f, --force`: 強制清理
- `-n, --namespace`: 指定 K8s 命名空間

## 🔄 CI/CD 流程

### Pipeline 階段

Jenkinsfile 定義了完整的 CI/CD 流程：

1. **Checkout**: 檢出源代碼
2. **Environment Check**: 檢查環境配置
3. **Build & Test**: 並行構建後端和前端
4. **Code Quality Analysis**: SonarQube 代碼質量分析（可選）
5. **Quality Gate**: 質量門檻檢查
6. **Publish to Nexus**: 發布 Maven 構件到 Nexus
7. **Build Docker Images**: 並行構建 Docker 鏡像
8. **Security Scan**: 使用 Trivy 掃描鏡像安全漏洞
9. **Push to Nexus Docker Registry**: 推送鏡像到 Nexus
10. **Deploy to Kubernetes**: 部署到 K8s 集群（僅 main 分支）
11. **Smoke Test**: 冒煙測試驗證部署

### 自動觸發

配置 Webhook 實現自動觸發：

#### GitHub Webhook
1. GitHub 倉庫 → **Settings** → **Webhooks** → **Add webhook**
2. Payload URL: `http://jenkins.example.com:8080/github-webhook/`
3. Content type: `application/json`
4. 選擇觸發事件: `Push events`

#### GitLab Webhook
1. GitLab 項目 → **Settings** → **Webhooks**
2. URL: `http://jenkins.example.com:8080/project/smart-access-control`
3. 選擇觸發事件: `Push events`

## 🔧 配置 Maven

### pom.xml 配置

在項目的 `pom.xml` 中添加：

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

### settings.xml 配置

配置 Maven 使用 Nexus 作為鏡像：

```xml
<settings>
    <servers>
        <server>
            <id>maven-releases</id>
            <username>admin</username>
            <password>your-nexus-password</password>
        </server>
    </servers>

    <mirrors>
        <mirror>
            <id>nexus</id>
            <mirrorOf>*</mirrorOf>
            <url>http://nexus.example.com:8081/repository/maven-public/</url>
        </mirror>
    </mirrors>
</settings>
```

## 🐳 配置 Docker

### Docker Daemon 配置

在 Docker 客戶端機器上配置 `/etc/docker/daemon.json`：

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

### 使用 Docker Registry

```bash
# 登錄到 Nexus Docker Registry
docker login nexus.example.com:8082

# 標記鏡像
docker tag smart-access-backend:latest nexus.example.com:8082/smart-access-backend:1.0.0

# 推送鏡像
docker push nexus.example.com:8082/smart-access-backend:1.0.0

# 拉取鏡像
docker pull nexus.example.com:8082/smart-access-backend:1.0.0
```

## 📊 監控和通知

### Slack 通知

在 Jenkinsfile 中配置了 Slack 通知：

1. 安裝 Slack 插件
2. 配置 Slack Webhook
3. 設置環境變數 `SLACK_CHANNEL`

### Email 通知

配置郵件通知：

1. **Manage Jenkins** → **Configure System** → **Extended E-mail Notification**
2. 配置 SMTP 服務器
3. 設置環境變數 `EMAIL_RECIPIENTS`

## 🔒 安全最佳實踐

### 1. 使用 HTTPS

生產環境必須使用 HTTPS：

- 為 Jenkins 配置 SSL（通過 Nginx 反向代理）
- 為 Nexus 配置 SSL（通過 Nginx 反向代理）
- 為 Docker Registry 配置 SSL

### 2. 憑證管理

- 不要在代碼中硬編碼憑證
- 使用 Jenkins Credentials Plugin
- 使用 Kubernetes Secrets

### 3. 鏡像安全

- 定期掃描鏡像安全漏洞（Trivy）
- 使用最小化的基礎鏡像
- 及時更新依賴包

### 4. 訪問控制

- 配置 Nexus 用戶角色
- 啟用 Jenkins 授權策略
- 限制 Kubernetes RBAC 權限

## 🛠️ 故障排除

### Jenkins 構建失敗

```bash
# 查看 Jenkins 日誌
sudo tail -f /var/log/jenkins/jenkins.log

# 查看 Pipeline 日誌
# 在 Jenkins Web UI 中查看具體的 build 日誌
```

### Nexus 連接失敗

```bash
# 檢查 Nexus 服務狀態
sudo systemctl status nexus

# 查看 Nexus 日誌
sudo tail -f /opt/sonatype-work/nexus3/log/nexus.log

# 檢查端口
sudo netstat -tlnp | grep 8081
```

### Docker 推送失敗

```bash
# 檢查 Docker 登錄狀態
docker login nexus.example.com:8082

# 檢查 daemon.json 配置
cat /etc/docker/daemon.json

# 重啟 Docker
sudo systemctl restart docker
```

### Kubernetes 部署失敗

```bash
# 查看 Pod 狀態
kubectl get pods -n smart-access

# 查看 Pod 日誌
kubectl logs <pod-name> -n smart-access

# 查看 Pod 事件
kubectl describe pod <pod-name> -n smart-access

# 查看 Deployment 狀態
kubectl rollout status deployment/backend-deployment -n smart-access
```

## 📚 參考文檔

### Jenkins
- [Jenkins 官方文檔](https://www.jenkins.io/doc/)
- [Pipeline 語法參考](https://www.jenkins.io/doc/book/pipeline/syntax/)
- [插件索引](https://plugins.jenkins.io/)

### Nexus
- [Nexus 官方文檔](https://help.sonatype.com/repomanager3)
- [Maven Repository 配置](https://help.sonatype.com/repomanager3/nexus-repository-administration/formats/maven-repositories)
- [Docker Registry 配置](https://help.sonatype.com/repomanager3/nexus-repository-administration/formats/docker-registry)

### Kubernetes
- [Kubernetes 文檔](https://kubernetes.io/docs/)
- [kubectl 參考](https://kubernetes.io/docs/reference/kubectl/)

### Docker
- [Docker 文檔](https://docs.docker.com/)
- [Dockerfile 最佳實踐](https://docs.docker.com/develop/develop-images/dockerfile_best-practices/)

## 📝 維護檢查清單

### 每日任務
- [ ] 檢查 Jenkins 構建狀態
- [ ] 查看錯誤日誌
- [ ] 監控磁盤使用情況

### 每週任務
- [ ] 清理舊的 Docker 鏡像
- [ ] 清理舊的快照版本
- [ ] 備份 Jenkins 和 Nexus 配置

### 每月任務
- [ ] 更新 Jenkins 插件
- [ ] 更新 Nexus 版本
- [ ] 審查安全漏洞掃描報告
- [ ] 檢查和更新證書

## 🤝 貢獻指南

1. Fork 項目
2. 創建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 創建 Pull Request

## 📄 許可證

本項目使用 MIT 許可證。

## 👥 聯繫方式

如有問題，請聯繫：
- Email: dev-team@example.com
- Slack: #devops 頻道

---

**最後更新**: 2025-11-17
**維護者**: DevOps Team
