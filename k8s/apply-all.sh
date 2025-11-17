#!/bin/bash

# Smart Access Control System - Kubernetes Deployment Script
# This script deploys the entire application to Docker Desktop Kubernetes

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Smart Access Control System${NC}"
echo -e "${BLUE}Kubernetes Deployment${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if kubectl is installed
if ! command -v kubectl &> /dev/null; then
    echo -e "${RED}Error: kubectl is not installed${NC}"
    exit 1
fi

# Check if Kubernetes cluster is running
if ! kubectl cluster-info &> /dev/null; then
    echo -e "${RED}Error: Kubernetes cluster is not running${NC}"
    echo -e "${YELLOW}Please start Docker Desktop Kubernetes${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Kubernetes cluster is running${NC}"
echo ""

# Function to apply and wait
apply_and_wait() {
    local file=$1
    local resource_type=$2
    local wait_condition=$3

    echo -e "${YELLOW}Applying: $file${NC}"
    kubectl apply -f "$file"

    if [ -n "$resource_type" ] && [ -n "$wait_condition" ]; then
        echo -e "${YELLOW}Waiting for $resource_type to be $wait_condition...${NC}"
        kubectl wait -n smart-access "$resource_type" --for="$wait_condition" --timeout=300s 2>/dev/null || true
    fi
    echo ""
}

# Step 1: Create Namespace
echo -e "${BLUE}[1/9] Creating Namespace...${NC}"
apply_and_wait "$SCRIPT_DIR/namespace/namespace.yml"

# Step 2: Apply ConfigMaps
echo -e "${BLUE}[2/9] Creating ConfigMaps...${NC}"
apply_and_wait "$SCRIPT_DIR/configmaps/app-config.yml"

# Step 3: Apply Secrets
echo -e "${BLUE}[3/9] Creating Secrets...${NC}"
apply_and_wait "$SCRIPT_DIR/secrets/app-secrets.yml"

# Step 4: Apply Persistent Volume Claims
echo -e "${BLUE}[4/9] Creating Persistent Volume Claims...${NC}"
apply_and_wait "$SCRIPT_DIR/volumes/mysql-pvc.yml" "pvc/mysql-pvc" "condition=Bound"
apply_and_wait "$SCRIPT_DIR/volumes/mongodb-pvc.yml" "pvc/mongodb-pvc" "condition=Bound"
apply_and_wait "$SCRIPT_DIR/volumes/redis-pvc.yml" "pvc/redis-pvc" "condition=Bound"

# Step 5: Deploy MySQL
echo -e "${BLUE}[5/9] Deploying MySQL...${NC}"
apply_and_wait "$SCRIPT_DIR/deployments/mysql-deployment.yml"
kubectl wait -n smart-access deployment/mysql --for=condition=Available --timeout=300s

# Step 6: Deploy MongoDB
echo -e "${BLUE}[6/9] Deploying MongoDB...${NC}"
apply_and_wait "$SCRIPT_DIR/deployments/mongodb-deployment.yml"
kubectl wait -n smart-access deployment/mongodb --for=condition=Available --timeout=300s

# Step 7: Deploy Redis
echo -e "${BLUE}[7/9] Deploying Redis...${NC}"
apply_and_wait "$SCRIPT_DIR/deployments/redis-deployment.yml"
kubectl wait -n smart-access deployment/redis --for=condition=Available --timeout=300s

# Wait a bit for databases to be fully ready
echo -e "${YELLOW}Waiting for databases to be fully ready...${NC}"
sleep 10

# Step 8: Deploy Backend
echo -e "${BLUE}[8/9] Deploying Backend...${NC}"
apply_and_wait "$SCRIPT_DIR/deployments/backend-deployment.yml"
apply_and_wait "$SCRIPT_DIR/services/backend-service.yml"
kubectl wait -n smart-access deployment/backend --for=condition=Available --timeout=300s

# Step 9: Deploy Frontend
echo -e "${BLUE}[9/9] Deploying Frontend...${NC}"
apply_and_wait "$SCRIPT_DIR/deployments/frontend-deployment.yml"
apply_and_wait "$SCRIPT_DIR/services/frontend-service.yml"
kubectl wait -n smart-access deployment/frontend --for=condition=Available --timeout=300s

# Deploy Ingress
echo -e "${BLUE}Deploying Ingress...${NC}"
apply_and_wait "$SCRIPT_DIR/ingress/ingress.yml"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# Display deployment status
echo -e "${BLUE}Deployment Status:${NC}"
kubectl get all -n smart-access

echo ""
echo -e "${BLUE}Persistent Volume Claims:${NC}"
kubectl get pvc -n smart-access

echo ""
echo -e "${BLUE}Ingress:${NC}"
kubectl get ingress -n smart-access

echo ""
echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}Access Information${NC}"
echo -e "${YELLOW}========================================${NC}"
echo ""
echo -e "${GREEN}Add this line to your /etc/hosts file:${NC}"
echo -e "${BLUE}127.0.0.1 smart-access.local api.smart-access.local${NC}"
echo ""
echo -e "${GREEN}Access the application:${NC}"
echo -e "  Frontend: ${BLUE}http://smart-access.local${NC}"
echo -e "  Backend:  ${BLUE}http://smart-access.local/api${NC}"
echo -e "  API Only: ${BLUE}http://api.smart-access.local${NC}"
echo ""
echo -e "${GREEN}Useful Commands:${NC}"
echo -e "  View logs:        ${BLUE}kubectl logs -n smart-access -l app=smart-access-control${NC}"
echo -e "  View pods:        ${BLUE}kubectl get pods -n smart-access${NC}"
echo -e "  Describe pod:     ${BLUE}kubectl describe pod -n smart-access <pod-name>${NC}"
echo -e "  Delete all:       ${BLUE}kubectl delete namespace smart-access${NC}"
echo ""
echo -e "${YELLOW}Note: Make sure nginx-ingress controller is installed in your cluster${NC}"
echo -e "${YELLOW}For Docker Desktop, enable it in Settings > Kubernetes${NC}"
echo ""
