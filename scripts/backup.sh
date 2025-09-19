#!/bin/bash

# Backup script for Todo App
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BACKUP_DIR="/backups"
DATE=$(date +%Y%m%d_%H%M%S)
NAMESPACE="todo-app"

echo -e "${BLUE}💾 Starting backup process...${NC}"

# Create backup directory
mkdir -p ${BACKUP_DIR}

# Backup PostgreSQL database
echo -e "${YELLOW}🗄️ Backing up PostgreSQL database...${NC}"
kubectl exec -n ${NAMESPACE} deployment/postgres -- pg_dump -U todoapp todoapp > ${BACKUP_DIR}/postgres_${DATE}.sql

# Backup Redis data
echo -e "${YELLOW}🔴 Backing up Redis data...${NC}"
kubectl exec -n ${NAMESPACE} deployment/redis -- redis-cli --rdb /tmp/dump.rdb
kubectl cp ${NAMESPACE}/redis-xxx:/tmp/dump.rdb ${BACKUP_DIR}/redis_${DATE}.rdb

# Backup Kubernetes manifests
echo -e "${YELLOW}📋 Backing up Kubernetes manifests...${NC}"
kubectl get all -n ${NAMESPACE} -o yaml > ${BACKUP_DIR}/k8s_manifests_${DATE}.yaml

# Backup ConfigMaps and Secrets
kubectl get configmap -n ${NAMESPACE} -o yaml > ${BACKUP_DIR}/configmaps_${DATE}.yaml
kubectl get secret -n ${NAMESPACE} -o yaml > ${BACKUP_DIR}/secrets_${DATE}.yaml

# Compress backup
echo -e "${YELLOW}📦 Compressing backup...${NC}"
tar -czf ${BACKUP_DIR}/todo_app_backup_${DATE}.tar.gz -C ${BACKUP_DIR} \
  postgres_${DATE}.sql \
  redis_${DATE}.rdb \
  k8s_manifests_${DATE}.yaml \
  configmaps_${DATE}.yaml \
  secrets_${DATE}.yaml

# Clean up individual files
rm ${BACKUP_DIR}/postgres_${DATE}.sql
rm ${BACKUP_DIR}/redis_${DATE}.rdb
rm ${BACKUP_DIR}/k8s_manifests_${DATE}.yaml
rm ${BACKUP_DIR}/configmaps_${DATE}.yaml
rm ${BACKUP_DIR}/secrets_${DATE}.yaml

# Upload to S3 (if configured)
if [ ! -z "$AWS_S3_BUCKET" ]; then
    echo -e "${YELLOW}☁️ Uploading backup to S3...${NC}"
    aws s3 cp ${BACKUP_DIR}/todo_app_backup_${DATE}.tar.gz s3://${AWS_S3_BUCKET}/backups/
fi

# Clean up old backups (keep last 7 days)
echo -e "${YELLOW}🧹 Cleaning up old backups...${NC}"
find ${BACKUP_DIR} -name "todo_app_backup_*.tar.gz" -mtime +7 -delete

echo -e "${GREEN}✅ Backup completed successfully!${NC}"
echo -e "${BLUE}📁 Backup location: ${BACKUP_DIR}/todo_app_backup_${DATE}.tar.gz${NC}"

