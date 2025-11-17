pipeline {
    agent any

    environment {
        // Nexus 配置
        NEXUS_URL = 'http://nexus.example.com:8081'
        NEXUS_DOCKER_REGISTRY = 'nexus.example.com:8082'
        NEXUS_CREDENTIAL_ID = 'nexus-credentials'

        // Maven 倉庫
        MAVEN_RELEASES_REPO = 'maven-releases'
        MAVEN_SNAPSHOTS_REPO = 'maven-snapshots'

        // Kubernetes 配置
        K8S_NAMESPACE = 'smart-access'
        K8S_CREDENTIAL_ID = 'kubeconfig'

        // Docker 鏡像版本
        IMAGE_TAG = "${env.BUILD_NUMBER}"
        BACKEND_IMAGE = "${NEXUS_DOCKER_REGISTRY}/smart-access-backend"
        FRONTEND_IMAGE = "${NEXUS_DOCKER_REGISTRY}/smart-access-frontend"

        // SonarQube 配置（可選）
        SONAR_HOST_URL = 'http://sonarqube.example.com:9000'
        SONAR_PROJECT_KEY = 'smart-access-control'

        // 通知配置
        SLACK_CHANNEL = '#devops'
        EMAIL_RECIPIENTS = 'dev-team@example.com'
    }

    options {
        buildDiscarder(logRotator(numToKeepStr: '10'))
        disableConcurrentBuilds()
        timeout(time: 1, unit: 'HOURS')
        timestamps()
    }

    stages {
        stage('Checkout') {
            steps {
                script {
                    echo "=== Checkout Source Code ==="
                    checkout scm

                    // 顯示當前分支和 commit 信息
                    sh '''
                        git branch
                        git log -1 --pretty=format:"%h - %an, %ar : %s"
                    '''
                }
            }
        }

        stage('Environment Check') {
            steps {
                script {
                    echo "=== Environment Check ==="
                    sh '''
                        echo "Java Version:"
                        java -version

                        echo "Maven Version:"
                        mvn -version

                        echo "Docker Version:"
                        docker --version

                        echo "Kubectl Version:"
                        kubectl version --client
                    '''
                }
            }
        }

        stage('Build & Test') {
            parallel {
                stage('Backend Build') {
                    steps {
                        script {
                            echo "=== Building Backend ==="
                            dir('backend') {
                                sh '''
                                    mvn clean package \
                                        -DskipTests=false \
                                        -Dmaven.test.failure.ignore=false
                                '''
                            }
                        }
                    }
                    post {
                        always {
                            junit 'backend/target/surefire-reports/*.xml'
                        }
                    }
                }

                stage('Frontend Build') {
                    steps {
                        script {
                            echo "=== Building Frontend ==="
                            dir('frontend') {
                                sh '''
                                    npm install
                                    npm run build
                                '''
                            }
                        }
                    }
                }
            }
        }

        stage('Code Quality Analysis') {
            when {
                expression { return env.BRANCH_NAME == 'main' || env.BRANCH_NAME == 'develop' }
            }
            steps {
                script {
                    echo "=== Running SonarQube Analysis ==="
                    withSonarQubeEnv('SonarQube') {
                        dir('backend') {
                            sh '''
                                mvn sonar:sonar \
                                    -Dsonar.projectKey=${SONAR_PROJECT_KEY} \
                                    -Dsonar.host.url=${SONAR_HOST_URL}
                            '''
                        }
                    }
                }
            }
        }

        stage('Quality Gate') {
            when {
                expression { return env.BRANCH_NAME == 'main' || env.BRANCH_NAME == 'develop' }
            }
            steps {
                script {
                    echo "=== Waiting for Quality Gate ==="
                    timeout(time: 10, unit: 'MINUTES') {
                        def qg = waitForQualityGate()
                        if (qg.status != 'OK') {
                            error "Pipeline aborted due to quality gate failure: ${qg.status}"
                        }
                    }
                }
            }
        }

        stage('Publish to Nexus') {
            when {
                expression { return env.BRANCH_NAME == 'main' || env.BRANCH_NAME == 'develop' }
            }
            steps {
                script {
                    echo "=== Publishing Artifacts to Nexus ==="
                    dir('backend') {
                        configFileProvider([configFile(fileId: 'maven-settings', variable: 'MAVEN_SETTINGS')]) {
                            sh '''
                                mvn deploy \
                                    -s $MAVEN_SETTINGS \
                                    -DskipTests=true \
                                    -DaltDeploymentRepository=nexus::default::${NEXUS_URL}/repository/${MAVEN_SNAPSHOTS_REPO}
                            '''
                        }
                    }
                }
            }
        }

        stage('Build Docker Images') {
            parallel {
                stage('Backend Docker Image') {
                    steps {
                        script {
                            echo "=== Building Backend Docker Image ==="
                            dir('backend') {
                                sh """
                                    docker build \
                                        -t ${BACKEND_IMAGE}:${IMAGE_TAG} \
                                        -t ${BACKEND_IMAGE}:latest \
                                        --build-arg JAR_FILE=target/*.jar \
                                        -f Dockerfile .
                                """
                            }
                        }
                    }
                }

                stage('Frontend Docker Image') {
                    steps {
                        script {
                            echo "=== Building Frontend Docker Image ==="
                            dir('frontend') {
                                sh """
                                    docker build \
                                        -t ${FRONTEND_IMAGE}:${IMAGE_TAG} \
                                        -t ${FRONTEND_IMAGE}:latest \
                                        -f Dockerfile .
                                """
                            }
                        }
                    }
                }
            }
        }

        stage('Security Scan') {
            parallel {
                stage('Scan Backend Image') {
                    steps {
                        script {
                            echo "=== Scanning Backend Image ==="
                            sh """
                                docker run --rm \
                                    -v /var/run/docker.sock:/var/run/docker.sock \
                                    aquasec/trivy image \
                                    --severity HIGH,CRITICAL \
                                    --exit-code 0 \
                                    ${BACKEND_IMAGE}:${IMAGE_TAG}
                            """
                        }
                    }
                }

                stage('Scan Frontend Image') {
                    steps {
                        script {
                            echo "=== Scanning Frontend Image ==="
                            sh """
                                docker run --rm \
                                    -v /var/run/docker.sock:/var/run/docker.sock \
                                    aquasec/trivy image \
                                    --severity HIGH,CRITICAL \
                                    --exit-code 0 \
                                    ${FRONTEND_IMAGE}:${IMAGE_TAG}
                            """
                        }
                    }
                }
            }
        }

        stage('Push to Nexus Docker Registry') {
            when {
                expression { return env.BRANCH_NAME == 'main' || env.BRANCH_NAME == 'develop' }
            }
            steps {
                script {
                    echo "=== Pushing Docker Images to Nexus ==="
                    withCredentials([usernamePassword(
                        credentialsId: "${NEXUS_CREDENTIAL_ID}",
                        usernameVariable: 'NEXUS_USER',
                        passwordVariable: 'NEXUS_PASS'
                    )]) {
                        sh '''
                            echo $NEXUS_PASS | docker login -u $NEXUS_USER --password-stdin ${NEXUS_DOCKER_REGISTRY}

                            # Push Backend Images
                            docker push ${BACKEND_IMAGE}:${IMAGE_TAG}
                            docker push ${BACKEND_IMAGE}:latest

                            # Push Frontend Images
                            docker push ${FRONTEND_IMAGE}:${IMAGE_TAG}
                            docker push ${FRONTEND_IMAGE}:latest

                            docker logout ${NEXUS_DOCKER_REGISTRY}
                        '''
                    }
                }
            }
        }

        stage('Deploy to Kubernetes') {
            when {
                expression { return env.BRANCH_NAME == 'main' }
            }
            steps {
                script {
                    echo "=== Deploying to Kubernetes ==="
                    withKubeConfig([credentialsId: "${K8S_CREDENTIAL_ID}"]) {
                        sh """
                            # 更新 ConfigMap 和 Secret（如果需要）
                            kubectl apply -f k8s/namespace/namespace.yml
                            kubectl apply -f k8s/configmaps/app-config.yml -n ${K8S_NAMESPACE}
                            kubectl apply -f k8s/secrets/app-secrets.yml -n ${K8S_NAMESPACE}

                            # 更新 PVC（首次部署）
                            kubectl apply -f k8s/volumes/ -n ${K8S_NAMESPACE}

                            # 部署數據庫服務
                            kubectl apply -f k8s/deployments/mysql-deployment.yml -n ${K8S_NAMESPACE}
                            kubectl apply -f k8s/deployments/mongodb-deployment.yml -n ${K8S_NAMESPACE}
                            kubectl apply -f k8s/deployments/redis-deployment.yml -n ${K8S_NAMESPACE}

                            # 等待數據庫就緒
                            kubectl wait --for=condition=ready pod -l app=mysql -n ${K8S_NAMESPACE} --timeout=300s
                            kubectl wait --for=condition=ready pod -l app=mongodb -n ${K8S_NAMESPACE} --timeout=300s
                            kubectl wait --for=condition=ready pod -l app=redis -n ${K8S_NAMESPACE} --timeout=300s

                            # 更新應用鏡像版本
                            kubectl set image deployment/backend-deployment \
                                backend=${BACKEND_IMAGE}:${IMAGE_TAG} \
                                -n ${K8S_NAMESPACE}

                            kubectl set image deployment/frontend-deployment \
                                frontend=${FRONTEND_IMAGE}:${IMAGE_TAG} \
                                -n ${K8S_NAMESPACE}

                            # 部署應用
                            kubectl apply -f k8s/deployments/backend-deployment.yml -n ${K8S_NAMESPACE}
                            kubectl apply -f k8s/deployments/frontend-deployment.yml -n ${K8S_NAMESPACE}

                            # 部署 Service
                            kubectl apply -f k8s/services/ -n ${K8S_NAMESPACE}

                            # 部署 Ingress
                            kubectl apply -f k8s/ingress/ingress.yml -n ${K8S_NAMESPACE}

                            # 等待應用部署完成
                            kubectl rollout status deployment/backend-deployment -n ${K8S_NAMESPACE} --timeout=600s
                            kubectl rollout status deployment/frontend-deployment -n ${K8S_NAMESPACE} --timeout=600s

                            # 檢查 Pod 狀態
                            kubectl get pods -n ${K8S_NAMESPACE}
                            kubectl get svc -n ${K8S_NAMESPACE}
                            kubectl get ingress -n ${K8S_NAMESPACE}
                        """
                    }
                }
            }
        }

        stage('Smoke Test') {
            when {
                expression { return env.BRANCH_NAME == 'main' }
            }
            steps {
                script {
                    echo "=== Running Smoke Tests ==="
                    sh '''
                        # 等待服務完全啟動
                        sleep 30

                        # 檢查 Backend Health
                        BACKEND_URL="http://smart-access.example.com/api/actuator/health"
                        HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" $BACKEND_URL)

                        if [ "$HTTP_CODE" = "200" ]; then
                            echo "Backend health check passed"
                        else
                            echo "Backend health check failed with HTTP code: $HTTP_CODE"
                            exit 1
                        fi

                        # 檢查 Frontend
                        FRONTEND_URL="http://smart-access.example.com"
                        HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" $FRONTEND_URL)

                        if [ "$HTTP_CODE" = "200" ]; then
                            echo "Frontend health check passed"
                        else
                            echo "Frontend health check failed with HTTP code: $HTTP_CODE"
                            exit 1
                        fi
                    '''
                }
            }
        }
    }

    post {
        always {
            script {
                echo "=== Cleaning Up ==="
                // 清理本地 Docker 鏡像
                sh """
                    docker rmi ${BACKEND_IMAGE}:${IMAGE_TAG} || true
                    docker rmi ${FRONTEND_IMAGE}:${IMAGE_TAG} || true
                    docker system prune -f || true
                """
            }
        }

        success {
            script {
                echo "=== Pipeline Success ==="

                // Slack 通知
                slackSend(
                    channel: "${SLACK_CHANNEL}",
                    color: 'good',
                    message: """
                        ✅ *Build Success*
                        *Project:* ${env.JOB_NAME}
                        *Build:* #${env.BUILD_NUMBER}
                        *Branch:* ${env.BRANCH_NAME}
                        *Image Tag:* ${IMAGE_TAG}
                        *Duration:* ${currentBuild.durationString}
                        *URL:* ${env.BUILD_URL}
                    """.stripIndent()
                )

                // Email 通知
                emailext(
                    subject: "✅ Jenkins Build Success: ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                    body: """
                        <h2>Build Success</h2>
                        <p><strong>Project:</strong> ${env.JOB_NAME}</p>
                        <p><strong>Build Number:</strong> #${env.BUILD_NUMBER}</p>
                        <p><strong>Branch:</strong> ${env.BRANCH_NAME}</p>
                        <p><strong>Image Tag:</strong> ${IMAGE_TAG}</p>
                        <p><strong>Duration:</strong> ${currentBuild.durationString}</p>
                        <p><strong>URL:</strong> <a href="${env.BUILD_URL}">${env.BUILD_URL}</a></p>
                    """,
                    to: "${EMAIL_RECIPIENTS}",
                    mimeType: 'text/html'
                )
            }
        }

        failure {
            script {
                echo "=== Pipeline Failed ==="

                // Slack 通知
                slackSend(
                    channel: "${SLACK_CHANNEL}",
                    color: 'danger',
                    message: """
                        ❌ *Build Failed*
                        *Project:* ${env.JOB_NAME}
                        *Build:* #${env.BUILD_NUMBER}
                        *Branch:* ${env.BRANCH_NAME}
                        *Duration:* ${currentBuild.durationString}
                        *URL:* ${env.BUILD_URL}
                    """.stripIndent()
                )

                // Email 通知
                emailext(
                    subject: "❌ Jenkins Build Failed: ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                    body: """
                        <h2>Build Failed</h2>
                        <p><strong>Project:</strong> ${env.JOB_NAME}</p>
                        <p><strong>Build Number:</strong> #${env.BUILD_NUMBER}</p>
                        <p><strong>Branch:</strong> ${env.BRANCH_NAME}</p>
                        <p><strong>Duration:</strong> ${currentBuild.durationString}</p>
                        <p><strong>URL:</strong> <a href="${env.BUILD_URL}">${env.BUILD_URL}</a></p>
                        <p>Please check the build logs for details.</p>
                    """,
                    to: "${EMAIL_RECIPIENTS}",
                    mimeType: 'text/html'
                )
            }
        }

        unstable {
            script {
                echo "=== Pipeline Unstable ==="

                slackSend(
                    channel: "${SLACK_CHANNEL}",
                    color: 'warning',
                    message: """
                        ⚠️ *Build Unstable*
                        *Project:* ${env.JOB_NAME}
                        *Build:* #${env.BUILD_NUMBER}
                        *Branch:* ${env.BRANCH_NAME}
                        *URL:* ${env.BUILD_URL}
                    """.stripIndent()
                )
            }
        }
    }
}
