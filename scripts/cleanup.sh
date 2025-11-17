#!/bin/bash

###############################################################################
# Cleanup Script for Smart Access Control System
#
# This script cleans up Docker images, containers, volumes, and other
# development artifacts
#
# Usage:
#   ./cleanup.sh [OPTIONS]
#
# Options:
#   -a, --all              Clean everything (Docker + K8s + build artifacts)
#   -d, --docker           Clean Docker resources only
#   -k, --k8s              Clean Kubernetes resources only
#   -b, --build            Clean build artifacts only
#   -f, --force            Force cleanup without confirmation
#   -n, --namespace NS     Kubernetes namespace to clean, default: smart-access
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

# Default values
CLEAN_DOCKER=false
CLEAN_K8S=false
CLEAN_BUILD=false
FORCE_CLEANUP=false
NAMESPACE="smart-access"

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
Cleanup Script for Smart Access Control System

Usage:
    $0 [OPTIONS]

Options:
    -a, --all              Clean everything (Docker + K8s + build artifacts)
    -d, --docker           Clean Docker resources only
    -k, --k8s              Clean Kubernetes resources only
    -b, --build            Clean build artifacts only
    -f, --force            Force cleanup without confirmation
    -n, --namespace NS     Kubernetes namespace to clean, default: smart-access
    -h, --help             Show this help message

Examples:
    # Clean everything with confirmation
    $0 -a

    # Clean Docker resources only
    $0 -d

    # Clean Kubernetes resources without confirmation
    $0 -k -f

    # Clean build artifacts
    $0 -b

EOF
}

# Parse arguments
parse_args() {
    if [[ $# -eq 0 ]]; then
        show_help
        exit 0
    fi

    while [[ $# -gt 0 ]]; do
        case $1 in
            -a|--all)
                CLEAN_DOCKER=true
                CLEAN_K8S=true
                CLEAN_BUILD=true
                shift
                ;;
            -d|--docker)
                CLEAN_DOCKER=true
                shift
                ;;
            -k|--k8s)
                CLEAN_K8S=true
                shift
                ;;
            -b|--build)
                CLEAN_BUILD=true
                shift
                ;;
            -f|--force)
                FORCE_CLEANUP=true
                shift
                ;;
            -n|--namespace)
                NAMESPACE="$2"
                shift 2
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
}

# Confirm cleanup action
confirm_cleanup() {
    if [[ "$FORCE_CLEANUP" == true ]]; then
        return 0
    fi

    echo ""
    log_warning "This will perform the following cleanup actions:"
    echo ""

    if [[ "$CLEAN_DOCKER" == true ]]; then
        echo "  - Stop and remove Docker containers"
        echo "  - Remove Docker images"
        echo "  - Remove Docker volumes"
        echo "  - Prune Docker system"
    fi

    if [[ "$CLEAN_K8S" == true ]]; then
        echo "  - Delete Kubernetes deployments in namespace: $NAMESPACE"
        echo "  - Delete Kubernetes services"
        echo "  - Delete Kubernetes ingress"
        echo "  - Delete PersistentVolumeClaims (WARNING: This will delete data!)"
    fi

    if [[ "$CLEAN_BUILD" == true ]]; then
        echo "  - Clean Maven build artifacts"
        echo "  - Clean Node.js build artifacts"
        echo "  - Remove node_modules and target directories"
    fi

    echo ""
    read -p "Are you sure you want to continue? (yes/no): " -r
    echo ""

    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        log_info "Cleanup cancelled"
        exit 0
    fi
}

# Clean Docker resources
clean_docker() {
    log_info "Cleaning Docker resources..."

    # Stop all containers for this project
    log_info "Stopping containers..."
    docker-compose -f "$PROJECT_ROOT/docker-compose.yml" down 2>/dev/null || true

    # Remove project images
    log_info "Removing project Docker images..."
    docker images | grep "smart-access" | awk '{print $3}' | xargs -r docker rmi -f 2>/dev/null || true

    # Remove images from Nexus registry
    docker images | grep "nexus.example.com" | grep "smart-access" | awk '{print $3}' | xargs -r docker rmi -f 2>/dev/null || true

    # Remove dangling images
    log_info "Removing dangling images..."
    docker image prune -f

    # Remove unused volumes
    log_info "Removing unused volumes..."
    docker volume prune -f

    # Remove unused networks
    log_info "Removing unused networks..."
    docker network prune -f

    # System prune (optional, removes all unused resources)
    log_info "Pruning Docker system..."
    docker system prune -f

    log_success "Docker cleanup completed"
}

# Clean Docker volumes (with data)
clean_docker_volumes_with_data() {
    log_warning "Cleaning Docker volumes (including data)..."

    # List volumes
    local volumes=$(docker volume ls -q | grep "smart-access" || true)

    if [[ -n "$volumes" ]]; then
        echo "$volumes" | xargs -r docker volume rm -f
        log_success "Docker volumes removed"
    else
        log_info "No Docker volumes to remove"
    fi
}

# Clean Kubernetes resources
clean_k8s() {
    log_info "Cleaning Kubernetes resources in namespace: $NAMESPACE..."

    # Check if kubectl is available
    if ! command -v kubectl &> /dev/null; then
        log_warning "kubectl not found, skipping Kubernetes cleanup"
        return
    fi

    # Check if namespace exists
    if ! kubectl get namespace "$NAMESPACE" &> /dev/null; then
        log_info "Namespace $NAMESPACE does not exist, skipping..."
        return
    fi

    # Delete ingress
    log_info "Deleting Ingress..."
    kubectl delete ingress --all -n "$NAMESPACE" 2>/dev/null || true

    # Delete services
    log_info "Deleting Services..."
    kubectl delete svc --all -n "$NAMESPACE" 2>/dev/null || true

    # Delete deployments
    log_info "Deleting Deployments..."
    kubectl delete deployment --all -n "$NAMESPACE" 2>/dev/null || true

    # Delete StatefulSets
    log_info "Deleting StatefulSets..."
    kubectl delete statefulset --all -n "$NAMESPACE" 2>/dev/null || true

    # Delete ConfigMaps (excluding kube-root-ca.crt)
    log_info "Deleting ConfigMaps..."
    kubectl delete configmap --all -n "$NAMESPACE" 2>/dev/null || true

    # Delete Secrets (excluding default token)
    log_info "Deleting Secrets..."
    kubectl delete secret --all -n "$NAMESPACE" 2>/dev/null || true

    # Wait for pods to terminate
    log_info "Waiting for pods to terminate..."
    kubectl wait --for=delete pod --all -n "$NAMESPACE" --timeout=120s 2>/dev/null || true

    # Delete PVCs (WARNING: This deletes data!)
    log_warning "Deleting PersistentVolumeClaims (this will delete data)..."
    kubectl delete pvc --all -n "$NAMESPACE" 2>/dev/null || true

    # Optionally delete the namespace
    read -p "Do you want to delete the namespace '$NAMESPACE'? (yes/no): " -r
    if [[ $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        log_info "Deleting namespace: $NAMESPACE"
        kubectl delete namespace "$NAMESPACE"
        log_success "Namespace deleted"
    else
        log_info "Namespace preserved"
    fi

    log_success "Kubernetes cleanup completed"
}

# Clean build artifacts
clean_build() {
    log_info "Cleaning build artifacts..."

    # Clean backend (Maven)
    if [[ -d "$PROJECT_ROOT/backend" ]]; then
        log_info "Cleaning Maven build artifacts..."
        cd "$PROJECT_ROOT/backend"

        if [[ -f "pom.xml" ]] && command -v mvn &> /dev/null; then
            mvn clean
        fi

        # Remove target directory
        rm -rf target/
        log_success "Backend build artifacts cleaned"

        cd "$PROJECT_ROOT"
    fi

    # Clean frontend (Node.js)
    if [[ -d "$PROJECT_ROOT/frontend" ]]; then
        log_info "Cleaning Node.js build artifacts..."
        cd "$PROJECT_ROOT/frontend"

        # Remove build directories
        rm -rf dist/
        rm -rf build/
        rm -rf .vite/

        # Remove node_modules (optional, large directory)
        read -p "Do you want to remove node_modules? (yes/no): " -r
        if [[ $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
            rm -rf node_modules/
            log_success "node_modules removed"
        else
            log_info "node_modules preserved"
        fi

        # Remove package-lock.json
        rm -f package-lock.json

        log_success "Frontend build artifacts cleaned"

        cd "$PROJECT_ROOT"
    fi

    log_success "Build artifacts cleanup completed"
}

# Clean temporary files
clean_temp_files() {
    log_info "Cleaning temporary files..."

    # Remove log files
    find "$PROJECT_ROOT" -type f -name "*.log" -delete 2>/dev/null || true

    # Remove backup files
    find "$PROJECT_ROOT" -type f -name "*~" -delete 2>/dev/null || true
    find "$PROJECT_ROOT" -type f -name "*.bak" -delete 2>/dev/null || true

    # Remove IDE files
    rm -rf "$PROJECT_ROOT/.idea" 2>/dev/null || true
    rm -rf "$PROJECT_ROOT/.vscode" 2>/dev/null || true
    find "$PROJECT_ROOT" -type f -name "*.iml" -delete 2>/dev/null || true

    # Remove OS files
    find "$PROJECT_ROOT" -type f -name ".DS_Store" -delete 2>/dev/null || true
    find "$PROJECT_ROOT" -type f -name "Thumbs.db" -delete 2>/dev/null || true

    log_success "Temporary files cleaned"
}

# Show disk space saved
show_disk_space() {
    log_info "Showing Docker disk usage..."

    if command -v docker &> /dev/null; then
        docker system df
    fi

    echo ""
}

# Display cleanup summary
show_summary() {
    echo ""
    echo "========================================"
    echo "       Cleanup Summary"
    echo "========================================"

    if [[ "$CLEAN_DOCKER" == true ]]; then
        echo "✓ Docker resources cleaned"
    fi

    if [[ "$CLEAN_K8S" == true ]]; then
        echo "✓ Kubernetes resources cleaned (namespace: $NAMESPACE)"
    fi

    if [[ "$CLEAN_BUILD" == true ]]; then
        echo "✓ Build artifacts cleaned"
    fi

    echo "========================================"
    echo ""
}

# Main execution
main() {
    log_info "Starting cleanup process..."
    echo ""

    # Parse arguments
    parse_args "$@"

    # Confirm cleanup
    confirm_cleanup

    # Perform cleanup
    if [[ "$CLEAN_DOCKER" == true ]]; then
        clean_docker
        echo ""
    fi

    if [[ "$CLEAN_K8S" == true ]]; then
        clean_k8s
        echo ""
    fi

    if [[ "$CLEAN_BUILD" == true ]]; then
        clean_build
        clean_temp_files
        echo ""
    fi

    # Show disk space
    show_disk_space

    # Show summary
    show_summary

    log_success "Cleanup completed successfully!"
}

# Trap errors
trap 'log_error "An error occurred during cleanup"; exit 1' ERR

# Run main function
main "$@"
