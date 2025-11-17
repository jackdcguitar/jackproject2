#!/bin/bash

###############################################################################
# Kubernetes Deployment Script for Smart Access Control System
#
# This script deploys the application to Kubernetes cluster
#
# Usage:
#   ./deploy-to-k8s.sh [OPTIONS]
#
# Options:
#   -e, --env ENV          Environment (dev|staging|prod), default: dev
#   -n, --namespace NS     Kubernetes namespace, default: smart-access
#   -v, --version VERSION  Image version to deploy, default: latest
#   -b, --backend-only     Deploy backend only
#   -f, --frontend-only    Deploy frontend only
#   -d, --dry-run          Show what would be deployed without applying
#   -w, --wait             Wait for deployment to complete
#   -h, --help             Show this help message
###############################################################################

set -e
set -o pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
K8S_DIR="$PROJECT_ROOT/k8s"

# Default values
ENVIRONMENT="dev"
NAMESPACE="smart-access"
VERSION="latest"
DEPLOY_BACKEND=true
DEPLOY_FRONTEND=true
DRY_RUN=false
WAIT_FOR_DEPLOYMENT=false

# Image configuration
NEXUS_DOCKER_REGISTRY="${NEXUS_DOCKER_REGISTRY:-nexus.example.com:8082}"
BACKEND_IMAGE="$NEXUS_DOCKER_REGISTRY/smart-access-backend"
FRONTEND_IMAGE="$NEXUS_DOCKER_REGISTRY/smart-access-frontend"

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Help message
show_help() {
    cat << EOF
Kubernetes Deployment Script for Smart Access Control System

Usage:
    $0 [OPTIONS]

Options:
    -e, --env ENV          Environment (dev|staging|prod), default: dev
    -n, --namespace NS     Kubernetes namespace, default: smart-access
    -v, --version VERSION  Image version to deploy, default: latest
    -b, --backend-only     Deploy backend only
    -f, --frontend-only    Deploy frontend only
    -d, --dry-run          Show what would be deployed without applying
    -w, --wait             Wait for deployment to complete
    -h, --help             Show this help message

Environment Variables:
    KUBECONFIG            Path to kubeconfig file
    NEXUS_DOCKER_REGISTRY Nexus Docker registry URL

Examples:
    # Deploy with default settings
    $0

    # Deploy specific version to production
    $0 -e prod -v 1.0.0 -w

    # Deploy backend only
    $0 -b -v 1.0.0

    # Dry run to see what would be deployed
    $0 -d

EOF
}

# Parse arguments
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -e|--env)
                ENVIRONMENT="$2"
                shift 2
                ;;
            -n|--namespace)
                NAMESPACE="$2"
                shift 2
                ;;
            -v|--version)
                VERSION="$2"
                shift 2
                ;;
            -b|--backend-only)
                DEPLOY_BACKEND=true
                DEPLOY_FRONTEND=false
                shift
                ;;
            -f|--frontend-only)
                DEPLOY_BACKEND=false
                DEPLOY_FRONTEND=true
                shift
                ;;
            -d|--dry-run)
                DRY_RUN=true
                shift
                ;;
            -w|--wait)
                WAIT_FOR_DEPLOYMENT=true
                shift
                ;;
            -h|--help)
                show_help
                exit 0
                ;;
            *)
                log_error "Unknown option: $1"
                show_help
                exit 1
                ;;
        esac
    done

    # Validate environment
    if [[ ! "$ENVIRONMENT" =~ ^(dev|staging|prod)$ ]]; then
        log_error "Invalid environment: $ENVIRONMENT"
        exit 1
    fi
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."

    # Check kubectl
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl is not installed"
        exit 1
    fi

    # Check cluster connectivity
    if ! kubectl cluster-info &> /dev/null; then
        log_error "Cannot connect to Kubernetes cluster"
        log_error "Please check your kubeconfig"
        exit 1
    fi

    # Check if K8s manifests directory exists
    if [[ ! -d "$K8S_DIR" ]]; then
        log_error "Kubernetes manifests directory not found: $K8S_DIR"
        exit 1
    fi

    log_success "Prerequisites check passed"
}

# Create namespace if not exists
create_namespace() {
    log_info "Checking namespace: $NAMESPACE"

    if kubectl get namespace "$NAMESPACE" &> /dev/null; then
        log_info "Namespace $NAMESPACE already exists"
    else
        log_info "Creating namespace: $NAMESPACE"

        if [[ "$DRY_RUN" == true ]]; then
            log_info "[DRY RUN] Would create namespace: $NAMESPACE"
        else
            kubectl apply -f "$K8S_DIR/namespace/namespace.yml"
            log_success "Namespace created: $NAMESPACE"
        fi
    fi
}

# Deploy ConfigMaps and Secrets
deploy_configs() {
    log_info "Deploying ConfigMaps and Secrets..."

    local cmd="kubectl apply"
    if [[ "$DRY_RUN" == true ]]; then
        cmd="kubectl apply --dry-run=client"
    fi

    # Deploy ConfigMaps
    if [[ -d "$K8S_DIR/configmaps" ]]; then
        log_info "Applying ConfigMaps..."
        $cmd -f "$K8S_DIR/configmaps/" -n "$NAMESPACE"
    fi

    # Deploy Secrets
    if [[ -d "$K8S_DIR/secrets" ]]; then
        log_info "Applying Secrets..."
        $cmd -f "$K8S_DIR/secrets/" -n "$NAMESPACE"
    fi

    log_success "ConfigMaps and Secrets deployed"
}

# Deploy PersistentVolumeClaims
deploy_volumes() {
    log_info "Deploying PersistentVolumeClaims..."

    local cmd="kubectl apply"
    if [[ "$DRY_RUN" == true ]]; then
        cmd="kubectl apply --dry-run=client"
    fi

    if [[ -d "$K8S_DIR/volumes" ]]; then
        $cmd -f "$K8S_DIR/volumes/" -n "$NAMESPACE"
        log_success "PersistentVolumeClaims deployed"
    else
        log_warning "Volumes directory not found, skipping..."
    fi
}

# Deploy databases
deploy_databases() {
    log_info "Deploying database services..."

    local cmd="kubectl apply"
    if [[ "$DRY_RUN" == true ]]; then
        cmd="kubectl apply --dry-run=client"
    fi

    # Deploy MySQL
    log_info "Deploying MySQL..."
    $cmd -f "$K8S_DIR/deployments/mysql-deployment.yml" -n "$NAMESPACE"

    # Deploy MongoDB
    log_info "Deploying MongoDB..."
    $cmd -f "$K8S_DIR/deployments/mongodb-deployment.yml" -n "$NAMESPACE"

    # Deploy Redis
    log_info "Deploying Redis..."
    $cmd -f "$K8S_DIR/deployments/redis-deployment.yml" -n "$NAMESPACE"

    log_success "Database services deployed"

    # Wait for databases to be ready
    if [[ "$WAIT_FOR_DEPLOYMENT" == true ]] && [[ "$DRY_RUN" == false ]]; then
        log_info "Waiting for databases to be ready..."
        kubectl wait --for=condition=ready pod -l app=mysql -n "$NAMESPACE" --timeout=300s || log_warning "MySQL timeout"
        kubectl wait --for=condition=ready pod -l app=mongodb -n "$NAMESPACE" --timeout=300s || log_warning "MongoDB timeout"
        kubectl wait --for=condition=ready pod -l app=redis -n "$NAMESPACE" --timeout=300s || log_warning "Redis timeout"
        log_success "Databases are ready"
    fi
}

# Update deployment image
update_deployment_image() {
    local deployment=$1
    local container=$2
    local image=$3

    log_info "Updating $deployment with image: $image"

    if [[ "$DRY_RUN" == true ]]; then
        log_info "[DRY RUN] Would update $deployment to use image: $image"
    else
        kubectl set image "deployment/$deployment" \
            "$container=$image" \
            -n "$NAMESPACE" \
            --record
    fi
}

# Deploy backend
deploy_backend() {
    log_info "Deploying backend..."

    local backend_image_full="$BACKEND_IMAGE:$VERSION"

    # Update image in deployment
    update_deployment_image "backend-deployment" "backend" "$backend_image_full"

    # Apply deployment manifest
    local cmd="kubectl apply"
    if [[ "$DRY_RUN" == true ]]; then
        cmd="kubectl apply --dry-run=client"
    fi

    $cmd -f "$K8S_DIR/deployments/backend-deployment.yml" -n "$NAMESPACE"
    $cmd -f "$K8S_DIR/services/backend-service.yml" -n "$NAMESPACE"

    log_success "Backend deployed with image: $backend_image_full"

    # Wait for rollout
    if [[ "$WAIT_FOR_DEPLOYMENT" == true ]] && [[ "$DRY_RUN" == false ]]; then
        log_info "Waiting for backend deployment to complete..."
        kubectl rollout status deployment/backend-deployment -n "$NAMESPACE" --timeout=600s
        log_success "Backend deployment completed"
    fi
}

# Deploy frontend
deploy_frontend() {
    log_info "Deploying frontend..."

    local frontend_image_full="$FRONTEND_IMAGE:$VERSION"

    # Update image in deployment
    update_deployment_image "frontend-deployment" "frontend" "$frontend_image_full"

    # Apply deployment manifest
    local cmd="kubectl apply"
    if [[ "$DRY_RUN" == true ]]; then
        cmd="kubectl apply --dry-run=client"
    fi

    $cmd -f "$K8S_DIR/deployments/frontend-deployment.yml" -n "$NAMESPACE"
    $cmd -f "$K8S_DIR/services/frontend-service.yml" -n "$NAMESPACE"

    log_success "Frontend deployed with image: $frontend_image_full"

    # Wait for rollout
    if [[ "$WAIT_FOR_DEPLOYMENT" == true ]] && [[ "$DRY_RUN" == false ]]; then
        log_info "Waiting for frontend deployment to complete..."
        kubectl rollout status deployment/frontend-deployment -n "$NAMESPACE" --timeout=600s
        log_success "Frontend deployment completed"
    fi
}

# Deploy Ingress
deploy_ingress() {
    log_info "Deploying Ingress..."

    local cmd="kubectl apply"
    if [[ "$DRY_RUN" == true ]]; then
        cmd="kubectl apply --dry-run=client"
    fi

    if [[ -f "$K8S_DIR/ingress/ingress.yml" ]]; then
        $cmd -f "$K8S_DIR/ingress/ingress.yml" -n "$NAMESPACE"
        log_success "Ingress deployed"
    else
        log_warning "Ingress manifest not found, skipping..."
    fi
}

# Show deployment status
show_deployment_status() {
    if [[ "$DRY_RUN" == true ]]; then
        log_info "Dry run completed. No changes were made."
        return
    fi

    log_info "Deployment status:"
    echo ""

    # Show pods
    echo "=== Pods ==="
    kubectl get pods -n "$NAMESPACE" -o wide

    echo ""
    echo "=== Services ==="
    kubectl get svc -n "$NAMESPACE"

    echo ""
    echo "=== Ingress ==="
    kubectl get ingress -n "$NAMESPACE" 2>/dev/null || echo "No ingress found"

    echo ""
}

# Verify deployment health
verify_deployment() {
    if [[ "$DRY_RUN" == true ]]; then
        return
    fi

    log_info "Verifying deployment health..."

    local failed=false

    # Check backend
    if [[ "$DEPLOY_BACKEND" == true ]]; then
        local backend_ready=$(kubectl get deployment backend-deployment -n "$NAMESPACE" -o jsonpath='{.status.readyReplicas}' 2>/dev/null || echo "0")
        local backend_desired=$(kubectl get deployment backend-deployment -n "$NAMESPACE" -o jsonpath='{.spec.replicas}' 2>/dev/null || echo "0")

        if [[ "$backend_ready" == "$backend_desired" ]] && [[ "$backend_ready" != "0" ]]; then
            log_success "Backend: $backend_ready/$backend_desired pods ready"
        else
            log_error "Backend: $backend_ready/$backend_desired pods ready"
            failed=true
        fi
    fi

    # Check frontend
    if [[ "$DEPLOY_FRONTEND" == true ]]; then
        local frontend_ready=$(kubectl get deployment frontend-deployment -n "$NAMESPACE" -o jsonpath='{.status.readyReplicas}' 2>/dev/null || echo "0")
        local frontend_desired=$(kubectl get deployment frontend-deployment -n "$NAMESPACE" -o jsonpath='{.spec.replicas}' 2>/dev/null || echo "0")

        if [[ "$frontend_ready" == "$frontend_desired" ]] && [[ "$frontend_ready" != "0" ]]; then
            log_success "Frontend: $frontend_ready/$frontend_desired pods ready"
        else
            log_error "Frontend: $frontend_ready/$frontend_desired pods ready"
            failed=true
        fi
    fi

    if [[ "$failed" == true ]]; then
        log_warning "Some deployments are not fully ready"
        log_info "Run 'kubectl get pods -n $NAMESPACE' for more details"
    else
        log_success "All deployments are healthy"
    fi
}

# Rollback deployment
rollback_deployment() {
    local deployment=$1

    log_warning "Rolling back $deployment..."
    kubectl rollout undo "deployment/$deployment" -n "$NAMESPACE"
    kubectl rollout status "deployment/$deployment" -n "$NAMESPACE" --timeout=300s
    log_success "Rollback completed for $deployment"
}

# Display deployment summary
show_summary() {
    echo ""
    echo "========================================"
    echo "      Deployment Summary"
    echo "========================================"
    echo "Environment: $ENVIRONMENT"
    echo "Namespace: $NAMESPACE"
    echo "Version: $VERSION"
    echo ""

    if [[ "$DEPLOY_BACKEND" == true ]]; then
        echo "Backend Image: $BACKEND_IMAGE:$VERSION"
    fi

    if [[ "$DEPLOY_FRONTEND" == true ]]; then
        echo "Frontend Image: $FRONTEND_IMAGE:$VERSION"
    fi

    echo ""
    echo "========================================"
}

# Main execution
main() {
    log_info "Starting Kubernetes deployment..."
    echo ""

    # Parse arguments
    parse_args "$@"

    # Check prerequisites
    check_prerequisites

    # Create namespace
    create_namespace

    # Deploy configurations
    deploy_configs

    # Deploy volumes (first time setup)
    deploy_volumes

    # Deploy databases (first time setup)
    deploy_databases

    # Deploy backend
    if [[ "$DEPLOY_BACKEND" == true ]]; then
        deploy_backend
    fi

    # Deploy frontend
    if [[ "$DEPLOY_FRONTEND" == true ]]; then
        deploy_frontend
    fi

    # Deploy Ingress
    deploy_ingress

    # Show deployment status
    show_deployment_status

    # Verify deployment
    verify_deployment

    # Show summary
    show_summary

    log_success "Deployment completed!"
}

# Trap errors
trap 'log_error "An error occurred. Exiting..."; exit 1' ERR

# Run main function
main "$@"
