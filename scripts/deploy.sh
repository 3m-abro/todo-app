#!/bin/bash

# Deployment script for Todo App
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT=${1:-staging}
NAMESPACE="todo-app"
IMAGE_TAG=${2:-latest}

echo -e "${BLUE}🚀 Starting deployment to ${ENVIRONMENT} environment${NC}"

# Check if kubectl is installed
if ! command -v kubectl &> /dev/null; then
    echo -e "${RED}❌ kubectl is not installed${NC}"
    exit 1
fi

# Check if helm is installed
if ! command -v helm &> /dev/null; then
    echo -e "${RED}❌ helm is not installed${NC}"
    exit 1
fi

# Check if docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ docker is not installed${NC}"
    exit 1
fi

# Build and push Docker image
echo -e "${YELLOW}🔧 Building Docker image...${NC}"
docker build -t todo-app:${IMAGE_TAG} .

if [ "$ENVIRONMENT" = "production" ]; then
    echo -e "${YELLOW}📤 Pushing image to registry...${NC}"
    docker tag todo-app:${IMAGE_TAG} ghcr.io/your-org/todo-app:${IMAGE_TAG}
    docker push ghcr.io/your-org/todo-app:${IMAGE_TAG}
fi

# Create namespace if it doesn't exist
echo -e "${YELLOW}📁 Creating namespace...${NC}"
kubectl create namespace ${NAMESPACE} --dry-run=client -o yaml | kubectl apply -f -

# Apply Kubernetes manifests
echo -e "${YELLOW}📋 Applying Kubernetes manifests...${NC}"
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/redis-deployment.yaml
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/ingress.yaml

# Wait for deployments to be ready
echo -e "${YELLOW}⏳ Waiting for deployments to be ready...${NC}"
kubectl wait --for=condition=available --timeout=300s deployment/postgres -n ${NAMESPACE}
kubectl wait --for=condition=available --timeout=300s deployment/redis -n ${NAMESPACE}
kubectl wait --for=condition=available --timeout=300s deployment/todo-backend -n ${NAMESPACE}
kubectl wait --for=condition=available --timeout=300s deployment/todo-frontend -n ${NAMESPACE}

# Run database migrations
echo -e "${YELLOW}🔄 Running database migrations...${NC}"
kubectl run db-migration --image=todo-app:${IMAGE_TAG} --rm -i --restart=Never -n ${NAMESPACE} -- \
  npx prisma migrate deploy

# Check deployment status
echo -e "${YELLOW}📊 Checking deployment status...${NC}"
kubectl get pods -n ${NAMESPACE}
kubectl get services -n ${NAMESPACE}
kubectl get ingress -n ${NAMESPACE}

# Run health checks
echo -e "${YELLOW}🏥 Running health checks...${NC}"
kubectl run health-check --image=curlimages/curl --rm -i --restart=Never -n ${NAMESPACE} -- \
  curl -f http://todo-backend-service:3001/api/health

# Get service URLs
echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
echo -e "${BLUE}📱 Frontend URL: http://localhost:3000${NC}"
echo -e "${BLUE}🔧 Backend API: http://localhost:3001${NC}"
echo -e "${BLUE}📊 Health Check: http://localhost:3001/api/health${NC}"

# Show logs
echo -e "${YELLOW}📝 Recent logs:${NC}"
kubectl logs -l app=todo-backend -n ${NAMESPACE} --tail=10
kubectl logs -l app=todo-frontend -n ${NAMESPACE} --tail=10

echo -e "${GREEN}🎉 Todo App is now running in ${ENVIRONMENT} environment!${NC}"

