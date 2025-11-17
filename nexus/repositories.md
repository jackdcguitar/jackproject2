# Nexus Repository 配置詳解

本文檔詳細說明 Smart Access Control System 項目所需的各種 Nexus 倉庫配置。

## 目錄
- [倉庫類型說明](#倉庫類型說明)
- [Maven 倉庫配置](#maven-倉庫配置)
- [Docker 倉庫配置](#docker-倉庫配置)
- [NPM 倉庫配置](#npm-倉庫配置)
- [使用示例](#使用示例)
- [最佳實踐](#最佳實踐)

## 倉庫類型說明

### Hosted Repository（私有倉庫）
- 用於存儲內部開發的構件
- 支持上傳和部署
- 完全由組織控制

### Proxy Repository（代理倉庫）
- 緩存外部公共倉庫的構件
- 減少外網訪問，提高下載速度
- 可以配置多個代理源

### Group Repository（組倉庫）
- 聚合多個倉庫
- 提供統一的訪問入口
- 簡化客戶端配置

## Maven 倉庫配置

### 1. maven-releases（發布版本倉庫）

#### 用途
存儲項目的正式發布版本，版本號不包含 SNAPSHOT。

#### 配置步驟

1. **創建倉庫**
   - 登錄 Nexus → **Settings** → **Repository** → **Repositories**
   - 點擊 **Create repository** → 選擇 **maven2 (hosted)**

2. **基本配置**
   ```
   Name: maven-releases
   Version policy: Release
   Layout policy: Strict
   Content Disposition: Inline
   ```

3. **Storage 配置**
   ```
   Blob store: maven-blob
   Strict Content Type Validation: 勾選
   ```

4. **Hosted 配置**
   ```
   Deployment policy: Disable redeploy
   ```
   **說明**: 禁止重新部署，確保發布版本的不可變性。

5. **Cleanup 配置**
   ```
   Cleanup Policies: 不配置（發布版本通常長期保留）
   ```

#### URL
```
http://nexus.example.com:8081/repository/maven-releases/
```

### 2. maven-snapshots（快照版本倉庫）

#### 用途
存儲項目的開發快照版本，版本號包含 SNAPSHOT。

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **maven2 (hosted)**

2. **基本配置**
   ```
   Name: maven-snapshots
   Version policy: Snapshot
   Layout policy: Strict
   Content Disposition: Inline
   ```

3. **Storage 配置**
   ```
   Blob store: maven-blob
   Strict Content Type Validation: 勾選
   ```

4. **Hosted 配置**
   ```
   Deployment policy: Allow redeploy
   ```
   **說明**: 允許重新部署，因為快照版本會頻繁更新。

5. **Cleanup 配置**
   ```
   Cleanup Policies: cleanup-maven-snapshots
   ```
   保留策略：
   - 保留最近 30 天的快照
   - 刪除超過 30 天未更新的構件

#### URL
```
http://nexus.example.com:8081/repository/maven-snapshots/
```

### 3. maven-central（Maven Central 代理）

#### 用途
代理 Maven Central 公共倉庫，緩存外部依賴。

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **maven2 (proxy)**

2. **基本配置**
   ```
   Name: maven-central
   Version policy: Release
   Layout policy: Permissive
   ```

3. **Proxy 配置**
   ```
   Remote storage: https://repo1.maven.org/maven2/
   Use trust store: 不勾選
   ```

4. **Storage 配置**
   ```
   Blob store: maven-blob
   Strict Content Type Validation: 勾選
   ```

5. **HTTP 配置**
   ```
   Auto-block enabled: 勾選
   Blocked: 不勾選
   ```

6. **Negative Cache 配置**
   ```
   Not found cache enabled: 勾選
   Not found cache TTL: 1440 (24小時)
   ```

7. **Cache 配置**
   ```
   Maximum component age: 1440 (24小時)
   Maximum metadata age: 1440 (24小時)
   ```

#### URL
```
http://nexus.example.com:8081/repository/maven-central/
```

### 4. maven-aliyun（阿里雲 Maven 代理）

#### 用途
國內用戶使用阿里雲鏡像加速下載。

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **maven2 (proxy)**

2. **基本配置**
   ```
   Name: maven-aliyun
   Version policy: Mixed
   Layout policy: Permissive
   ```

3. **Proxy 配置**
   ```
   Remote storage: https://maven.aliyun.com/repository/public
   ```

4. **其他配置**
   同 maven-central

#### URL
```
http://nexus.example.com:8081/repository/maven-aliyun/
```

### 5. maven-public（Maven 組倉庫）

#### 用途
聚合所有 Maven 倉庫，提供統一訪問入口。

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **maven2 (group)**

2. **基本配置**
   ```
   Name: maven-public
   ```

3. **Storage 配置**
   ```
   Blob store: default
   ```

4. **Group 配置**
   ```
   Member repositories (按優先級順序):
     1. maven-releases
     2. maven-snapshots
     3. maven-aliyun
     4. maven-central
   ```

   **說明**:
   - 優先從私有倉庫查找
   - 然後從快照倉庫查找
   - 最後從代理倉庫查找
   - 國內環境優先使用阿里雲鏡像

#### URL（客戶端使用此 URL）
```
http://nexus.example.com:8081/repository/maven-public/
```

## Docker 倉庫配置

### 1. docker-hosted（Docker 私有倉庫）

#### 用途
存儲內部構建的 Docker 鏡像。

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **docker (hosted)**

2. **基本配置**
   ```
   Name: docker-hosted
   Online: 勾選
   ```

3. **Docker 配置**
   ```
   HTTP: 8082
   HTTPS: 不配置（使用 Nginx 反向代理）
   Enable Docker V1 API: 不勾選
   Force basic authentication: 勾選
   ```

4. **Storage 配置**
   ```
   Blob store: docker-blob
   Strict Content Type Validation: 勾選
   ```

5. **Hosted 配置**
   ```
   Deployment policy: Allow redeploy
   ```

6. **Cleanup 配置**
   ```
   Cleanup Policies: cleanup-docker-images
   ```

#### URL
```
http://nexus.example.com:8082
```

#### 使用示例
```bash
# 登錄
docker login nexus.example.com:8082 -u admin -p password

# 標記鏡像
docker tag smart-access-backend:latest nexus.example.com:8082/smart-access-backend:1.0.0

# 推送鏡像
docker push nexus.example.com:8082/smart-access-backend:1.0.0

# 拉取鏡像
docker pull nexus.example.com:8082/smart-access-backend:1.0.0
```

### 2. docker-hub（Docker Hub 代理）

#### 用途
緩存 Docker Hub 公共鏡像，減少外網訪問。

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **docker (proxy)**

2. **基本配置**
   ```
   Name: docker-hub
   Online: 勾選
   ```

3. **Docker 配置**
   ```
   HTTP: 不配置
   HTTPS: 不配置
   Enable Docker V1 API: 不勾選
   Force basic authentication: 勾選
   ```

4. **Proxy 配置**
   ```
   Remote storage: https://registry-1.docker.io
   Docker Index: Use Docker Hub
   ```

5. **Storage 配置**
   ```
   Blob store: docker-blob
   ```

6. **Docker Proxy 配置**
   ```
   Use Docker Hub: 勾選
   Index URL: https://index.docker.io/
   ```

7. **Cache 配置**
   ```
   Maximum component age: 1440
   Maximum metadata age: 1440
   ```

#### 配置 Docker Hub 認證（可選）

如果需要訪問私有倉庫或避免速率限制：

**Settings** → **Security** → **Realms** → 確保啟用 **Docker Bearer Token Realm**

然後在倉庫配置的 **HTTP request settings** 中：
```
Authentication type: Username
Username: your-dockerhub-username
Password: your-dockerhub-token
```

### 3. docker-aliyun（阿里雲 Docker 代理）

#### 用途
國內用戶使用阿里雲鏡像加速。

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **docker (proxy)**

2. **基本配置**
   ```
   Name: docker-aliyun
   Online: 勾選
   ```

3. **Proxy 配置**
   ```
   Remote storage: https://registry.cn-hangzhou.aliyuncs.com
   Docker Index: Custom
   Index URL: https://registry.cn-hangzhou.aliyuncs.com/
   ```

4. **其他配置**
   同 docker-hub

### 4. docker-group（Docker 組倉庫）

#### 用途
聚合所有 Docker 倉庫，提供統一訪問入口。

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **docker (group)**

2. **基本配置**
   ```
   Name: docker-group
   Online: 勾選
   ```

3. **Docker 配置**
   ```
   HTTP: 8083
   HTTPS: 不配置
   Enable Docker V1 API: 不勾選
   Force basic authentication: 勾選
   ```

4. **Storage 配置**
   ```
   Blob store: docker-blob
   ```

5. **Group 配置**
   ```
   Member repositories (按優先級順序):
     1. docker-hosted
     2. docker-aliyun (國內環境)
     3. docker-hub
   ```

#### URL
```
http://nexus.example.com:8083
```

#### 配置 Docker 客戶端

編輯 `/etc/docker/daemon.json`：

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

#### 使用示例

```bash
# 直接拉取（會通過 Nexus 代理）
docker pull nginx:latest
# 實際從 nexus.example.com:8083 拉取

# 明確指定倉庫
docker pull nexus.example.com:8083/nginx:latest

# 推送到私有倉庫
docker tag myapp:latest nexus.example.com:8082/myapp:1.0.0
docker push nexus.example.com:8082/myapp:1.0.0
```

## NPM 倉庫配置

### 1. npm-hosted（NPM 私有倉庫）

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **npm (hosted)**

2. **基本配置**
   ```
   Name: npm-hosted
   Online: 勾選
   ```

3. **Storage 配置**
   ```
   Blob store: npm-blob
   Strict Content Type Validation: 勾選
   ```

4. **Hosted 配置**
   ```
   Deployment policy: Allow redeploy
   ```

### 2. npm-proxy（NPM 代理倉庫）

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **npm (proxy)**

2. **基本配置**
   ```
   Name: npm-proxy
   ```

3. **Proxy 配置**
   ```
   Remote storage: https://registry.npmjs.org
   ```

4. **Storage 配置**
   ```
   Blob store: npm-blob
   ```

### 3. npm-group（NPM 組倉庫）

#### 配置步驟

1. **創建倉庫**
   - **Create repository** → **npm (group)**

2. **Group 配置**
   ```
   Member repositories:
     1. npm-hosted
     2. npm-proxy
   ```

#### 使用示例

```bash
# 配置 npm 使用 Nexus
npm config set registry http://nexus.example.com:8081/repository/npm-group/

# 登錄（如果需要）
npm login --registry=http://nexus.example.com:8081/repository/npm-group/

# 發布包
npm publish --registry=http://nexus.example.com:8081/repository/npm-hosted/

# 安裝包
npm install
```

## 使用示例

### Maven 項目配置

#### pom.xml 配置

```xml
<project>
    <!-- ... -->

    <distributionManagement>
        <repository>
            <id>maven-releases</id>
            <name>Nexus Release Repository</name>
            <url>http://nexus.example.com:8081/repository/maven-releases/</url>
        </repository>
        <snapshotRepository>
            <id>maven-snapshots</id>
            <name>Nexus Snapshot Repository</name>
            <url>http://nexus.example.com:8081/repository/maven-snapshots/</url>
        </snapshotRepository>
    </distributionManagement>

    <repositories>
        <repository>
            <id>maven-public</id>
            <url>http://nexus.example.com:8081/repository/maven-public/</url>
            <releases>
                <enabled>true</enabled>
            </releases>
            <snapshots>
                <enabled>true</enabled>
            </snapshots>
        </repository>
    </repositories>

    <pluginRepositories>
        <pluginRepository>
            <id>maven-public</id>
            <url>http://nexus.example.com:8081/repository/maven-public/</url>
            <releases>
                <enabled>true</enabled>
            </releases>
            <snapshots>
                <enabled>true</enabled>
            </snapshots>
        </pluginRepository>
    </pluginRepositories>
</project>
```

#### settings.xml 配置

```xml
<settings>
    <servers>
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
                    <url>http://central</url>
                    <releases><enabled>true</enabled></releases>
                    <snapshots><enabled>true</enabled></snapshots>
                </repository>
            </repositories>
            <pluginRepositories>
                <pluginRepository>
                    <id>central</id>
                    <url>http://central</url>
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

### Gradle 項目配置

#### build.gradle 配置

```gradle
repositories {
    maven {
        url "http://nexus.example.com:8081/repository/maven-public/"
        allowInsecureProtocol = true
    }
}

publishing {
    publications {
        maven(MavenPublication) {
            from components.java
        }
    }
    repositories {
        maven {
            def releasesRepoUrl = "http://nexus.example.com:8081/repository/maven-releases/"
            def snapshotsRepoUrl = "http://nexus.example.com:8081/repository/maven-snapshots/"
            url = version.endsWith('SNAPSHOT') ? snapshotsRepoUrl : releasesRepoUrl
            credentials {
                username = project.findProperty("nexusUsername") ?: "admin"
                password = project.findProperty("nexusPassword") ?: "password"
            }
            allowInsecureProtocol = true
        }
    }
}
```

## 最佳實踐

### 1. 命名規範

- **倉庫名稱**: 使用小寫字母和連字符，如 `maven-releases`
- **Blob Store**: 按類型分組，如 `maven-blob`、`docker-blob`
- **Cleanup Policy**: 描述性名稱，如 `cleanup-maven-snapshots`

### 2. 安全配置

#### 創建專用用戶

**Settings** → **Security** → **Users** → **Create user**

```
ID: ci-user
First name: CI
Last name: User
Email: ci@example.com
Status: Active
Roles:
  - nx-deployment (部署權限)
  - nx-repository-view-*-*-read (讀取權限)
  - nx-repository-view-*-*-browse (瀏覽權限)
```

#### 創建專用角色

**Settings** → **Security** → **Roles** → **Create role**

**開發者角色**:
```
Role ID: developer
Role name: Developer
Privileges:
  - nx-repository-view-maven-*-read
  - nx-repository-view-maven-*-browse
  - nx-repository-view-docker-*-read
  - nx-repository-view-docker-*-browse
```

**部署角色**:
```
Role ID: deployer
Role name: Deployer
Privileges:
  - nx-repository-view-maven-*-*
  - nx-repository-view-docker-*-*
```

### 3. 清理策略

#### Maven Snapshots 清理

```
Name: cleanup-maven-snapshots
Format: maven2
Criteria:
  - Last blob updated: 30 days ago
  - Component usage: Release type matches .*-SNAPSHOT
```

#### Docker Images 清理

```
Name: cleanup-docker-images
Format: docker
Criteria:
  - Last blob updated: 60 days ago
  - Last downloaded: 90 days ago
```

#### 創建清理任務

**Settings** → **System** → **Tasks** → **Create task**

```
Task type: Admin - Compact blob store
Task name: Compact blob stores
Blob store: All blob stores
Task frequency: Weekly on Sunday at 3:00 AM
```

### 4. 備份策略

- **每日備份**: Blob Store 數據
- **每週備份**: 完整的 Nexus 配置和數據
- **保留策略**: 保留最近 7 天的每日備份，最近 4 週的每週備份

### 5. 監控指標

定期檢查：
- 磁盤使用情況
- 倉庫大小
- 下載統計
- 錯誤日誌

### 6. 版本管理

- **發布版本**: 使用語義化版本號（如 1.0.0、1.1.0）
- **快照版本**: 使用 SNAPSHOT 後綴（如 1.0.0-SNAPSHOT）
- **Docker 鏡像**: 使用明確的標籤，避免僅使用 latest

### 7. 網絡配置

- **內網訪問**: 直接使用 HTTP
- **公網訪問**: 必須使用 HTTPS（通過 Nginx 反向代理）
- **防火牆規則**: 只開放必要的端口

### 8. 性能優化

- **緩存配置**: 合理設置 Maximum component age 和 Maximum metadata age
- **Blob Store**: 根據倉庫類型和大小分離 Blob Store
- **JVM 參數**: 根據服務器配置調整堆內存大小

## 故障排除

### 常見問題

#### 1. 無法推送構件到倉庫

**檢查項**:
- 用戶是否有部署權限
- 倉庫的 Deployment policy 設置
- 網絡連接是否正常

#### 2. Docker 登錄失敗

**解決方案**:
```bash
# 確保 Docker Bearer Token Realm 已啟用
# 檢查 /etc/docker/daemon.json 配置
# 重啟 Docker daemon
sudo systemctl restart docker
```

#### 3. Maven 構建失敗

**檢查項**:
- settings.xml 配置是否正確
- 倉庫 URL 是否可訪問
- 用戶憑證是否正確

#### 4. 磁盤空間不足

**解決方案**:
- 運行清理任務
- 壓縮 Blob Store
- 刪除不需要的舊版本

## 總結

通過合理配置 Nexus 倉庫，您可以：

1. 加速構建過程（本地緩存）
2. 統一管理構件版本
3. 控制訪問權限
4. 節省帶寬成本
5. 提高構建穩定性

記住定期維護和監控您的 Nexus 實例，確保其高效運行。

## 參考資源

- [Nexus Repository Manager 文檔](https://help.sonatype.com/repomanager3)
- [Maven 倉庫格式](https://help.sonatype.com/repomanager3/nexus-repository-administration/formats/maven-repositories)
- [Docker 倉庫格式](https://help.sonatype.com/repomanager3/nexus-repository-administration/formats/docker-registry)
- [NPM 倉庫格式](https://help.sonatype.com/repomanager3/nexus-repository-administration/formats/npm-registry)
