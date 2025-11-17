#!/bin/bash

###############################################################################
# Build and Push Script for Smart Access Control System
#
# This script builds the application (backend and frontend) and pushes
# Docker images to Nexus Docker Registry
#
# Usage:
#   ./build-and-push.sh [OPTIONS]
#
# Options:
#   -e, --env ENV          Environment (dev|staging|prod), default: dev
#   -v, --version VERSION  Version tag, default: latest
#   -b, --backend-only     Build and push backend only
#   -f, --frontend-only    Build and push frontend only
#   -s, --skip-tests       Skip running tests
#   -h, --help             Show this help message
###############################################################################

set -e  # Exit on error
set -o pipefail  # Exit on pipe failure

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Default values
ENVIRONMENT="dev"
VERSION="latest"
BUILD_BACKEND=true
BUILD_FRONTEND=true
SKIP_TESTS=false

# Nexus Configuration
NEXUS_DOCKER_REGISTRY="${NEXUS_DOCKER_REGISTRY:-nexus.example.com:8082}"
NEXUS_USER="${NEXUS_USER:-admin}"
NEXUS_PASS="${NEXUS_PASS:-}"

# Image names
BACKEND_IMAGE_NAME="smart-access-backend"
FRONTEND_IMAGE_NAME="smart-access-frontend"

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
Build and Push Script for Smart Access Control System

Usage:
    $0 [OPTIONS]

Options:
    -e, --env ENV          Environment (dev|staging|prod), default: dev
    -v, --version VERSION  Version tag, default: latest
    -b, --backend-only     Build and push backend only
    -f, --frontend-only    Build and push frontend only
    -s, --skip-tests       Skip running tests
    -h, --help             Show this help message

Environment Variables:
    NEXUS_DOCKER_REGISTRY  Nexus Docker registry URL (default: nexus.example.com:8082)
    NEXUS_USER             Nexus username (default: admin)
    NEXUS_PASS             Nexus password (required)

Examples:
    # Build and push with default settings
    $0

    # Build and push with specific version
    $0 -v 1.0.0

    # Build backend only for production
    $0 -e prod -v 1.0.0 -b

    # Build without running tests
    $0 -s

EOF
}

# Parse command line arguments
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -e|--env)
                ENVIRONMENT="$2"
                shift 2
                ;;
            -v|--version)
                VERSION="$2"
                shift 2
                ;;
            -b|--backend-only)
                BUILD_BACKEND=true
                BUILD_FRONTEND=false
                shift
                ;;
            -f|--frontend-only)
                BUILD_BACKEND=false
                BUILD_FRONTEND=true
                shift
                ;;
            -s|--skip-tests)
                SKIP_TESTS=true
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
        log_error "Must be one of: dev, staging, prod"
        exit 1
    fi
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."

    # Check Docker
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed"
        exit 1
    fi

    # Check Maven (for backend)
    if [[ "$BUILD_BACKEND" == true ]] && ! command -v mvn &> /dev/null; then
        log_error "Maven is not installed"
        exit 1
    fi

    # Check Node.js (for frontend)
    if [[ "$BUILD_FRONTEND" == true ]] && ! command -v node &> /dev/null; then
        log_error "Node.js is not installed"
        exit 1
    fi

    # Check Nexus password
    if [[ -z "$NEXUS_PASS" ]]; then
        log_error "NEXUS_PASS environment variable is not set"
        exit 1
    fi

    log_success "Prerequisites check passed"
}

# Login to Nexus Docker Registry
docker_login() {
    log_info "Logging in to Nexus Docker Registry..."

    if echo "$NEXUS_PASS" | docker login "$NEXUS_DOCKER_REGISTRY" -u "$NEXUS_USER" --password-stdin; then
        log_success "Successfully logged in to $NEXUS_DOCKER_REGISTRY"
    else
        log_error "Failed to login to Nexus Docker Registry"
        exit 1
    fi
}

# Build backend
build_backend() {
    log_info "Building backend..."

    cd "$PROJECT_ROOT/backend"

    # Clean and build with Maven
    if [[ "$SKIP_TESTS" == true ]]; then
        log_warning "Skipping tests"
        mvn clean package -DskipTests
    else
        log_info "Running tests..."
        mvn clean package
    fi

    if [[ $? -eq 0 ]]; then
        log_success "Backend build completed"
    else
        log_error "Backend build failed"
        exit 1
    fi

    cd "$PROJECT_ROOT"
}

# Build frontend
build_frontend() {
    log_info "Building frontend..."

    cd "$PROJECT_ROOT/frontend"

    # Install dependencies
    log_info "Installing npm dependencies..."
    npm install

    # Build
    log_info "Building frontend application..."
    npm run build

    if [[ $? -eq 0 ]]; then
        log_success "Frontend build completed"
    else
        log_error "Frontend build failed"
        exit 1
    fi

    cd "$PROJECT_ROOT"
}

# Build Docker image
build_docker_image() {
    local service=$1
    local image_name=$2
    local dockerfile_path=$3

    log_info "Building Docker image for $service..."

    local full_image_name="$NEXUS_DOCKER_REGISTRY/$image_name:$VERSION"
    local latest_image_name="$NEXUS_DOCKER_REGISTRY/$image_name:latest"

    # Build with version tag
    docker build \
        -t "$full_image_name" \
        -t "$latest_image_name" \
        -f "$dockerfile_path" \
        "$PROJECT_ROOT/$service"

    if [[ $? -eq 0 ]]; then
        log_success "Successfully built $full_image_name"
    else
        log_error "Failed to build Docker image for $service"
        exit 1
    fi
}

# Push Docker image
push_docker_image() {
    local image_name=$1

    log_info "Pushing Docker image: $image_name:$VERSION..."

    # Push version tag
    docker push "$NEXUS_DOCKER_REGISTRY/$image_name:$VERSION"

    if [[ $? -eq 0 ]]; then
        log_success "Successfully pushed $image_name:$VERSION"
    else
        log_error "Failed to push $image_name:$VERSION"
        exit 1
    fi

    # Push latest tag
    if [[ "$VERSION" != "latest" ]]; then
        log_info "Pushing latest tag..."
        docker push "$NEXUS_DOCKER_REGISTRY/$image_name:latest"

        if [[ $? -eq 0 ]]; then
            log_success "Successfully pushed $image_name:latest"
        else
            log_warning "Failed to push $image_name:latest"
        fi
    fi
}

# Cleanup Docker images
cleanup_docker_images() {
    log_info "Cleaning up local Docker images..."

    # Remove version tagged images
    if [[ "$BUILD_BACKEND" == true ]]; then
        docker rmi "$NEXUS_DOCKER_REGISTRY/$BACKEND_IMAGE_NAME:$VERSION" 2>/dev/null || true
    fi

    if [[ "$BUILD_FRONTEND" == true ]]; then
        docker rmi "$NEXUS_DOCKER_REGISTRY/$FRONTEND_IMAGE_NAME:$VERSION" 2>/dev/null || true
    fi

    # Prune dangling images
    docker image prune -f

    log_success "Cleanup completed"
}

# Display build summary
show_summary() {
    echo ""
    echo "========================================"
    echo "         Build Summary"
    echo "========================================"
    echo "Environment: $ENVIRONMENT"
    echo "Version: $VERSION"
    echo "Registry: $NEXUS_DOCKER_REGISTRY"
    echo ""

    if [[ "$BUILD_BACKEND" == true ]]; then
        echo "Backend Image:"
        echo "  - $NEXUS_DOCKER_REGISTRY/$BACKEND_IMAGE_NAME:$VERSION"
        if [[ "$VERSION" != "latest" ]]; then
            echo "  - $NEXUS_DOCKER_REGISTRY/$BACKEND_IMAGE_NAME:latest"
        fi
        echo ""
    fi

    if [[ "$BUILD_FRONTEND" == true ]]; then
        echo "Frontend Image:"
        echo "  - $NEXUS_DOCKER_REGISTRY/$FRONTEND_IMAGE_NAME:$VERSION"
        if [[ "$VERSION" != "latest" ]]; then
            echo "  - $NEXUS_DOCKER_REGISTRY/$FRONTEND_IMAGE_NAME:latest"
        fi
        echo ""
    fi

    echo "========================================"
}

# Main execution
main() {
    log_info "Starting build and push process..."
    echo ""

    # Parse arguments
    parse_args "$@"

    # Check prerequisites
    check_prerequisites

    # Login to Docker registry
    docker_login

    # Build backend
    if [[ "$BUILD_BACKEND" == true ]]; then
        build_backend
        build_docker_image "backend" "$BACKEND_IMAGE_NAME" "backend/Dockerfile"
        push_docker_image "$BACKEND_IMAGE_NAME"
    fi

    # Build frontend
    if [[ "$BUILD_FRONTEND" == true ]]; then
        build_frontend
        build_docker_image "frontend" "$FRONTEND_IMAGE_NAME" "frontend/Dockerfile"
        push_docker_image "$FRONTEND_IMAGE_NAME"
    fi

    # Cleanup
    cleanup_docker_images

    # Show summary
    show_summary

    log_success "Build and push completed successfully!"
}

# Trap errors
trap 'log_error "An error occurred. Exiting..."; exit 1' ERR

# Run main function
main "$@"
