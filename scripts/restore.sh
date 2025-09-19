#!/bin/bash

# Restore script for Todo App
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BACKUP_FILE=${1}
NAMESPACE="todo-app"

if [ -z "$BACKUP_FILE" ]; then
    echo -e "${RED}❌ Please provide backup file path${NC}"
    echo "Usage: $0 <backup_file.tar.gz>"
    exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}❌ Backup file not found: $BACKUP_FILE${NC}"
    exit 1
fi

echo -e "${BLUE}🔄 Starting restore process...${NC}"

# Extract backup
echo -e "${YELLOW}📦 Extracting backup...${NC}"
TEMP_DIR=$(mktemp -d)
tar -xzf ${BACKUP_FILE} -C ${TEMP_DIR}

# Check if namespace exists
if ! kubectl get namespace ${NAMESPACE} &> /dev/null; then
    echo -e "${YELLOW}📁 Creating namespace...${NC}"
    kubectl create namespace ${NAMESPACE}
fi

# Restore Kubernetes manifests
echo -e "${YELLOW}📋 Restoring Kubernetes manifests...${NC}"
kubectl apply -f ${TEMP_DIR}/k8s_manifests_*.yaml

# Restore ConfigMaps and Secrets
echo -e "${YELLOW}🔧 Restoring ConfigMaps and Secrets...${NC}"
kubectl apply -f ${TEMP_DIR}/configmaps_*.yaml
kubectl apply -f ${TEMP_DIR}/secrets_*.yaml

# Wait for services to be ready
echo -e "${YELLOW}⏳ Waiting for services to be ready...${NC}"
kubectl wait --for=condition=available --timeout=300s deployment/postgres -n ${NAMESPACE}
kubectl wait --for=condition=available --timeout=300s deployment/redis -n ${NAMESPACE}

# Restore PostgreSQL database
echo -e "${YELLOW}🗄️ Restoring PostgreSQL database...${NC}"
kubectl exec -i -n ${NAMESPACE} deployment/postgres -- psql -U todoapp -d todoapp < ${TEMP_DIR}/postgres_*.sql

# Restore Redis data
echo -e "${YELLOW}🔴 Restoring Redis data...${NC}"
kubectl cp ${TEMP_DIR}/redis_*.rdb ${NAMESPACE}/redis-xxx:/tmp/dump.rdb
kubectl exec -n ${NAMESPACE} deployment/redis -- redis-cli --rdb /tmp/dump.rdb

# Restart applications
echo -e "${YELLOW}🔄 Restarting applications...${NC}"
kubectl rollout restart deployment/todo-backend -n ${NAMESPACE}
kubectl rollout restart deployment/todo-frontend -n ${NAMESPACE}

# Wait for applications to be ready
kubectl wait --for=condition=available --timeout=300s deployment/todo-backend -n ${NAMESPACE}
kubectl wait --for=condition=available --timeout=300s deployment/todo-frontend -n ${NAMESPACE}

# Clean up temporary directory
rm -rf ${TEMP_DIR}

# Run health checks
echo -e "${YELLOW}🏥 Running health checks...${NC}"
kubectl run health-check --image=curlimages/curl --rm -i --restart=Never -n ${NAMESPACE} -- \
  curl -f http://todo-backend-service:3001/api/health

echo -e "${GREEN}✅ Restore completed successfully!${NC}"
echo -e "${BLUE}📱 Frontend URL: http://localhost:3000${NC}"
echo -e "${BLUE}🔧 Backend API: http://localhost:3001${NC}"

