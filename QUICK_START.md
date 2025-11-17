# CI/CD 快速開始指南

## 📋 概覽

本項目包含完整的 Jenkins 和 Nexus CI/CD 配置，用於 Smart Access Control System 的自動化構建、測試和部署。

## 🎯 核心組件

### 1. Jenkins Pipeline
- **位置**: `/home/user/jackproject2/Jenkinsfile`
- **功能**: 完整的 CI/CD 流程，包括構建、測試、代碼質量檢查、Docker 鏡像構建、推送和部署

### 2. Nexus Repository Manager
- **Maven 倉庫**: 管理 Java 構件
- **Docker Registry**: 存儲 Docker 鏡像

### 3. 自動化腳本
- `build-and-push.sh`: 構建並推送鏡像
- `deploy-to-k8s.sh`: 部署到 Kubernetes
- `cleanup.sh`: 清理資源

## ⚡ 5 分鐘快速部署

### 步驟 1: 安裝 Jenkins 和 Nexus

```bash
# 1. 安裝 Jenkins（詳見 jenkins/install-rocky9.md）
sudo dnf install -y java-17-openjdk
# ... 按照文檔繼續

# 2. 安裝 Nexus（詳見 nexus/install-rocky9.md）
cd /opt
sudo wget https://download.sonatype.com/nexus/3/nexus-3.63.0-01-unix.tar.gz
# ... 按照文檔繼續
```

### 步驟 2: 配置 Nexus 倉庫

登錄 Nexus Web UI (http://nexus.example.com:8081)，創建倉庫：

1. **Maven 倉庫**:
   - maven-releases (Release 版本)
   - maven-snapshots (Snapshot 版本)
   - maven-public (組倉庫)

2. **Docker 倉庫**:
   - docker-hosted (端口 8082)
   - docker-group (端口 8083)

詳細步驟參考: `/home/user/jackproject2/nexus/repositories.md`

### 步驟 3: 配置 Jenkins

```bash
# 1. 登錄 Jenkins (http://jenkins.example.com:8080)

# 2. 創建 Pipeline 項目
#    New Item → Pipeline → 配置 Git 倉庫 → Script Path: Jenkinsfile

# 3. 添加憑證
#    Manage Jenkins → Manage Credentials
#    - nexus-credentials (Nexus 用戶名/密碼)
#    - kubeconfig (Kubernetes 配置文件)
```

### 步驟 4: 配置環境變數

編輯 Jenkinsfile 中的環境變數或在 Jenkins 全局配置中設置：

```groovy
NEXUS_URL = 'http://nexus.example.com:8081'
NEXUS_DOCKER_REGISTRY = 'nexus.example.com:8082'
K8S_NAMESPACE = 'smart-access'
```

### 步驟 5: 運行 Pipeline

```bash
# 方法 1: 在 Jenkins UI 中點擊 "Build Now"

# 方法 2: 使用命令行
curl -X POST http://jenkins.example.com:8080/job/smart-access-control/build \
  --user admin:your-api-token
```

## 🔨 手動構建和部署

### 使用腳本構建

```bash
# 設置環境變數
export NEXUS_PASS="your-nexus-password"

# 構建並推送（版本 1.0.0）
./scripts/build-and-push.sh -v 1.0.0

# 部署到 Kubernetes
./scripts/deploy-to-k8s.sh -v 1.0.0 -w
```

### 使用 Docker Compose (本地開發)

```bash
# 啟動所有服務
docker-compose up -d

# 查看日誌
docker-compose logs -f

# 停止服務
docker-compose down
```

## 📊 Pipeline 流程圖

```
┌─────────────────┐
│   Checkout      │ ← 檢出代碼
└────────┬────────┘
         │
┌────────▼────────┐
│ Environment     │ ← 檢查環境
│ Check           │
└────────┬────────┘
         │
    ┌────▼────┐
    │ Parallel│
    ├────┬────┤
┌───▼───┐ ┌──▼────┐
│Backend│ │Frontend│ ← 構建和測試
│Build  │ │Build   │
└───┬───┘ └──┬────┘
    │        │
    └────┬───┘
         │
┌────────▼────────┐
│ Code Quality    │ ← SonarQube 分析
│ Analysis        │
└────────┬────────┘
         │
┌────────▼────────┐
│ Publish to      │ ← 發布 Maven 構件
│ Nexus           │
└────────┬────────┘
         │
    ┌────▼────┐
    │ Parallel│
    ├────┬────┤
┌───▼───┐ ┌──▼────┐
│Backend│ │Frontend│ ← 構建 Docker 鏡像
│Docker │ │Docker  │
└───┬───┘ └──┬────┘
    │        │
    └────┬───┘
         │
┌────────▼────────┐
│ Security Scan   │ ← Trivy 安全掃描
└────────┬────────┘
         │
┌────────▼────────┐
│ Push to Nexus   │ ← 推送到 Docker Registry
│ Docker Registry │
└────────┬────────┘
         │
┌────────▼────────┐
│ Deploy to K8s   │ ← 部署到 Kubernetes
└────────┬────────┘
         │
┌────────▼────────┐
│ Smoke Test      │ ← 健康檢查
└─────────────────┘
```

## 🎓 常用命令

### Docker Registry 操作

```bash
# 登錄
docker login nexus.example.com:8082

# 標記鏡像
docker tag myapp:latest nexus.example.com:8082/myapp:1.0.0

# 推送鏡像
docker push nexus.example.com:8082/myapp:1.0.0

# 拉取鏡像
docker pull nexus.example.com:8082/myapp:1.0.0
```

### Maven 操作

```bash
# 編譯
mvn clean compile

# 測試
mvn test

# 打包
mvn clean package

# 部署到 Nexus
mvn deploy
```

### Kubernetes 操作

```bash
# 查看所有資源
kubectl get all -n smart-access

# 查看 Pod 日誌
kubectl logs <pod-name> -n smart-access

# 進入 Pod
kubectl exec -it <pod-name> -n smart-access -- /bin/bash

# 查看 Deployment 狀態
kubectl rollout status deployment/backend-deployment -n smart-access

# 回滾 Deployment
kubectl rollout undo deployment/backend-deployment -n smart-access
```

### 清理操作

```bash
# 清理所有資源
./scripts/cleanup.sh -a

# 僅清理 Docker
./scripts/cleanup.sh -d

# 僅清理 Kubernetes
./scripts/cleanup.sh -k
```

## 🔍 監控和日誌

### Jenkins 日誌

```bash
# 服務日誌
sudo journalctl -u jenkins -f

# 應用日誌
sudo tail -f /var/log/jenkins/jenkins.log
```

### Nexus 日誌

```bash
# 服務日誌
sudo journalctl -u nexus -f

# 應用日誌
sudo tail -f /opt/sonatype-work/nexus3/log/nexus.log
```

### Kubernetes 日誌

```bash
# 查看所有 Pod
kubectl get pods -n smart-access

# 查看特定 Pod 日誌
kubectl logs -f <pod-name> -n smart-access

# 查看上一個容器的日誌
kubectl logs <pod-name> -n smart-access --previous
```

## 🚨 常見問題

### Q1: Jenkins 構建失敗怎麼辦？

```bash
# 1. 查看構建日誌
# 在 Jenkins UI 中查看 Console Output

# 2. 檢查環境變數
# Manage Jenkins → Configure System → Environment variables

# 3. 驗證憑證
# Manage Jenkins → Manage Credentials
```

### Q2: Docker 推送失敗怎麼辦？

```bash
# 1. 檢查是否登錄
docker login nexus.example.com:8082

# 2. 檢查 daemon.json 配置
cat /etc/docker/daemon.json

# 3. 重啟 Docker
sudo systemctl restart docker
```

### Q3: Kubernetes 部署失敗怎麼辦？

```bash
# 1. 查看 Pod 狀態
kubectl get pods -n smart-access

# 2. 查看詳細信息
kubectl describe pod <pod-name> -n smart-access

# 3. 查看日誌
kubectl logs <pod-name> -n smart-access
```

## 📚 文檔索引

| 文檔 | 路徑 | 說明 |
|------|------|------|
| **Jenkins 安裝指南** | `/home/user/jackproject2/jenkins/install-rocky9.md` | Rocky Linux 9.6 上安裝 Jenkins 的完整步驟 |
| **Jenkins 配置** | `/home/user/jackproject2/jenkins/config.xml` | Jenkins 示範配置文件 |
| **Nexus 安裝指南** | `/home/user/jackproject2/nexus/install-rocky9.md` | Rocky Linux 9.6 上安裝 Nexus 的完整步驟 |
| **Nexus 倉庫配置** | `/home/user/jackproject2/nexus/repositories.md` | 詳細的倉庫配置說明 |
| **Jenkinsfile** | `/home/user/jackproject2/Jenkinsfile` | 完整的 Pipeline 定義 |
| **構建腳本** | `/home/user/jackproject2/scripts/build-and-push.sh` | 構建並推送到 Nexus |
| **部署腳本** | `/home/user/jackproject2/scripts/deploy-to-k8s.sh` | 部署到 Kubernetes |
| **清理腳本** | `/home/user/jackproject2/scripts/cleanup.sh` | 清理資源 |
| **詳細文檔** | `/home/user/jackproject2/CI_CD_README.md` | 完整的 CI/CD 文檔 |

## 🎯 下一步

1. ✅ 安裝 Jenkins 和 Nexus
2. ✅ 配置倉庫和憑證
3. ✅ 運行第一個 Pipeline
4. 🔲 配置自動觸發（Webhook）
5. 🔲 啟用 HTTPS
6. 🔲 配置監控和告警
7. 🔲 設置備份策略

## 💡 提示

- **開發環境**: 使用 docker-compose 進行本地開發
- **測試環境**: 使用 Jenkins Pipeline 自動部署
- **生產環境**: 需要手動審批後部署
- **版本管理**: 使用語義化版本號（如 1.0.0）

## 📞 獲取幫助

- 查看詳細文檔: `CI_CD_README.md`
- Jenkins 問題: 查看 `jenkins/install-rocky9.md`
- Nexus 問題: 查看 `nexus/install-rocky9.md`
- 倉庫配置: 查看 `nexus/repositories.md`

---

**祝您使用愉快！** 🚀
