# Todo App - Operational Runbooks

## Overview

This document provides comprehensive operational runbooks for common tasks, troubleshooting procedures, and maintenance activities for the Todo App.

## Table of Contents

1. [Deployment Procedures](#deployment-procedures)
2. [Monitoring and Alerting](#monitoring-and-alerting)
3. [Database Operations](#database-operations)
4. [Security Operations](#security-operations)
5. [Performance Optimization](#performance-optimization)
6. [Troubleshooting Guide](#troubleshooting-guide)
7. [Maintenance Procedures](#maintenance-procedures)
8. [Emergency Procedures](#emergency-procedures)

## Deployment Procedures

### Blue-Green Deployment

#### Prerequisites
- Kubernetes cluster access
- Docker images built and pushed
- Database migrations completed
- Health checks configured

#### Deployment Steps

```bash
# 1. Deploy to green environment
kubectl apply -f k8s/blue-green/green-deployment.yaml
kubectl apply -f k8s/blue-green/green-service.yaml

# 2. Wait for green deployment to be ready
kubectl rollout status deployment/todo-app-backend-green
kubectl rollout status deployment/todo-app-frontend-green

# 3. Run smoke tests against green environment
kubectl port-forward service/todo-app-backend-green 3001:3001 &
kubectl port-forward service/todo-app-frontend-green 3000:3000 &

# Run tests
npm run test:smoke

# 4. Switch traffic to green environment
kubectl patch service todo-app-backend -p '{"spec":{"selector":{"version":"green"}}}'
kubectl patch service todo-app-frontend -p '{"spec":{"selector":{"version":"green"}}}'

# 5. Monitor green environment
kubectl get pods -l version=green
kubectl logs -f deployment/todo-app-backend-green

# 6. Clean up blue environment (after verification)
kubectl delete deployment todo-app-backend-blue
kubectl delete deployment todo-app-frontend-blue
```

#### Rollback Procedure

```bash
# 1. Switch traffic back to blue environment
kubectl patch service todo-app-backend -p '{"spec":{"selector":{"version":"blue"}}}'
kubectl patch service todo-app-frontend -p '{"spec":{"selector":{"version":"blue"}}}'

# 2. Scale down green environment
kubectl scale deployment todo-app-backend-green --replicas=0
kubectl scale deployment todo-app-frontend-green --replicas=0

# 3. Investigate issues in green environment
kubectl logs deployment/todo-app-backend-green
kubectl describe pod -l version=green
```

### Canary Deployment

#### Prerequisites
- Istio service mesh installed
- Traffic splitting configured
- Monitoring and alerting set up

#### Deployment Steps

```bash
# 1. Deploy canary version
kubectl apply -f k8s/canary/canary-deployment.yaml

# 2. Configure traffic splitting (5% to canary)
kubectl apply -f k8s/canary/traffic-splitting.yaml

# 3. Monitor canary metrics
kubectl get virtualservice todo-app
kubectl get destinationrule todo-app

# 4. Gradually increase traffic
# 10% traffic
kubectl patch virtualservice todo-app -p '{"spec":{"http":[{"route":[{"destination":{"host":"todo-app-backend","subset":"canary"},"weight":10},{"destination":{"host":"todo-app-backend","subset":"stable"},"weight":90}]}]}}'

# 25% traffic
kubectl patch virtualservice todo-app -p '{"spec":{"http":[{"route":[{"destination":{"host":"todo-app-backend","subset":"canary"},"weight":25},{"destination":{"host":"todo-app-backend","subset":"stable"},"weight":75}]}]}}'

# 50% traffic
kubectl patch virtualservice todo-app -p '{"spec":{"http":[{"route":[{"destination":{"host":"todo-app-backend","subset":"canary"},"weight":50},{"destination":{"host":"todo-app-backend","subset":"stable"},"weight":50}]}]}}'

# 5. Promote to stable (100% traffic)
kubectl patch virtualservice todo-app -p '{"spec":{"http":[{"route":[{"destination":{"host":"todo-app-backend","subset":"canary"},"weight":100}]}]}}'
```

## Monitoring and Alerting

### Health Check Procedures

#### Application Health Check

```bash
# Check application health
curl -f http://localhost:3001/api/health

# Expected response
{
  "status": "UP",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "components": {
    "database": {
      "status": "UP",
      "message": "Database connection successful"
    },
    "redis": {
      "status": "UP",
      "message": "Redis connection successful"
    }
  }
}
```

#### Database Health Check

```bash
# Check database connectivity
kubectl exec -it postgres-pod -- psql -c "SELECT 1;"

# Check database size
kubectl exec -it postgres-pod -- psql -c "SELECT pg_size_pretty(pg_database_size('todo_app'));"

# Check active connections
kubectl exec -it postgres-pod -- psql -c "SELECT count(*) FROM pg_stat_activity;"
```

#### Redis Health Check

```bash
# Check Redis connectivity
kubectl exec -it redis-pod -- redis-cli ping

# Check Redis memory usage
kubectl exec -it redis-pod -- redis-cli info memory

# Check Redis keys
kubectl exec -it redis-pod -- redis-cli dbsize
```

### Alert Investigation

#### High Error Rate Alert

```bash
# 1. Check error logs
kubectl logs -f deployment/todo-app-backend --since=5m | grep ERROR

# 2. Check application metrics
kubectl exec -it prometheus-pod -- curl http://localhost:9090/api/v1/query?query=rate(http_requests_total{status=~"5.."}[5m])

# 3. Check system resources
kubectl top pods
kubectl describe pod -l app=todo-app-backend

# 4. Check database connections
kubectl exec -it postgres-pod -- psql -c "SELECT count(*) FROM pg_stat_activity WHERE state = 'active';"
```

#### High Memory Usage Alert

```bash
# 1. Check memory usage
kubectl top pods
kubectl describe pod -l app=todo-app-backend

# 2. Check for memory leaks
kubectl exec -it todo-app-backend-pod -- ps aux --sort=-%mem

# 3. Check garbage collection
kubectl logs deployment/todo-app-backend | grep -i "gc\|memory"

# 4. Restart if necessary
kubectl rollout restart deployment/todo-app-backend
```

## Database Operations

### Backup Procedures

#### Automated Backup

```bash
# Check backup status
kubectl get cronjob database-backup
kubectl describe cronjob database-backup

# Manual backup
kubectl create job --from=cronjob/database-backup manual-backup-$(date +%Y%m%d%H%M%S)

# Check backup logs
kubectl logs job/manual-backup-$(date +%Y%m%d%H%M%S)
```

#### Manual Backup

```bash
# 1. Create backup
kubectl exec -it postgres-pod -- pg_dump -U postgres todo_app > backup_$(date +%Y%m%d%H%M%S).sql

# 2. Compress backup
gzip backup_$(date +%Y%m%d%H%M%S).sql

# 3. Upload to S3
aws s3 cp backup_$(date +%Y%m%d%H%M%S).sql.gz s3://todo-app-backups/

# 4. Verify backup
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT pg_restore --list backup_$(date +%Y%m%d%H%M%S).sql"
```

### Restore Procedures

#### Point-in-Time Recovery

```bash
# 1. Stop application
kubectl scale deployment todo-app-backend --replicas=0

# 2. Restore from backup
kubectl exec -it postgres-pod -- psql -U postgres -c "DROP DATABASE IF EXISTS todo_app;"
kubectl exec -it postgres-pod -- psql -U postgres -c "CREATE DATABASE todo_app;"
kubectl exec -it postgres-pod -- psql -U postgres todo_app < backup_20240101120000.sql

# 3. Verify restore
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT count(*) FROM tasks;"

# 4. Restart application
kubectl scale deployment todo-app-backend --replicas=3
```

### Database Maintenance

#### Index Maintenance

```bash
# Check index usage
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch FROM pg_stat_user_indexes ORDER BY idx_scan DESC;"

# Reindex if necessary
kubectl exec -it postgres-pod -- psql -U postgres -c "REINDEX DATABASE todo_app;"

# Update statistics
kubectl exec -it postgres-pod -- psql -U postgres -c "ANALYZE;"
```

#### Vacuum Operations

```bash
# Check table bloat
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT schemaname, tablename, n_dead_tup, n_live_tup FROM pg_stat_user_tables ORDER BY n_dead_tup DESC;"

# Run vacuum
kubectl exec -it postgres-pod -- psql -U postgres -c "VACUUM ANALYZE;"

# Check vacuum progress
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT pid, datname, query FROM pg_stat_activity WHERE query LIKE '%VACUUM%';"
```

## Security Operations

### Security Scanning

#### Vulnerability Scanning

```bash
# Scan container images
trivy image todo-app-backend:latest
trivy image todo-app-frontend:latest

# Scan filesystem
trivy fs .

# Scan Kubernetes cluster
trivy k8s cluster
```

#### Security Audit

```bash
# Check pod security policies
kubectl get psp
kubectl describe psp todo-app-psp

# Check network policies
kubectl get networkpolicies
kubectl describe networkpolicy todo-app-network-policy

# Check RBAC
kubectl get roles
kubectl get rolebindings
kubectl describe role todo-app-role
```

### Access Management

#### User Access Review

```bash
# List all users
kubectl get users
kubectl get serviceaccounts

# Check user permissions
kubectl auth can-i get pods --as=user:john.doe
kubectl auth can-i create deployments --as=user:john.doe

# Review role bindings
kubectl get rolebindings --all-namespaces
kubectl describe rolebinding todo-app-rolebinding
```

#### Access Revocation

```bash
# Revoke user access
kubectl delete user john.doe
kubectl delete serviceaccount john.doe

# Revoke role binding
kubectl delete rolebinding john.doe-rolebinding

# Verify access removal
kubectl auth can-i get pods --as=user:john.doe
```

## Performance Optimization

### Resource Optimization

#### CPU Optimization

```bash
# Check CPU usage
kubectl top pods
kubectl describe pod -l app=todo-app-backend

# Adjust CPU limits
kubectl patch deployment todo-app-backend -p '{"spec":{"template":{"spec":{"containers":[{"name":"backend","resources":{"limits":{"cpu":"500m"}}}]}}}}'

# Check HPA status
kubectl get hpa
kubectl describe hpa todo-app-hpa
```

#### Memory Optimization

```bash
# Check memory usage
kubectl top pods
kubectl exec -it todo-app-backend-pod -- ps aux --sort=-%mem

# Adjust memory limits
kubectl patch deployment todo-app-backend -p '{"spec":{"template":{"spec":{"containers":[{"name":"backend","resources":{"limits":{"memory":"512Mi"}}}]}}}}'

# Check memory leaks
kubectl logs deployment/todo-app-backend | grep -i "out of memory\|heap"
```

### Database Optimization

#### Query Optimization

```bash
# Check slow queries
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT query, mean_time, calls FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"

# Check index usage
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT schemaname, tablename, indexname, idx_scan FROM pg_stat_user_indexes WHERE idx_scan = 0;"

# Analyze query plans
kubectl exec -it postgres-pod -- psql -U postgres -c "EXPLAIN ANALYZE SELECT * FROM tasks WHERE user_id = '123';"
```

#### Connection Pool Optimization

```bash
# Check connection pool status
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT count(*) FROM pg_stat_activity;"

# Check connection limits
kubectl exec -it postgres-pod -- psql -U postgres -c "SHOW max_connections;"

# Adjust connection pool settings
kubectl patch configmap todo-app-config -p '{"data":{"DATABASE_POOL_SIZE":"20"}}'
```

## Troubleshooting Guide

### Common Issues

#### Application Won't Start

```bash
# Check pod status
kubectl get pods
kubectl describe pod todo-app-backend-pod

# Check logs
kubectl logs todo-app-backend-pod

# Check configuration
kubectl get configmap todo-app-config -o yaml
kubectl get secret todo-app-secret -o yaml

# Check resource limits
kubectl describe pod todo-app-backend-pod | grep -A 5 "Limits:"
```

#### Database Connection Issues

```bash
# Check database pod status
kubectl get pods -l app=postgres
kubectl describe pod postgres-pod

# Check database logs
kubectl logs postgres-pod

# Test database connectivity
kubectl exec -it todo-app-backend-pod -- nc -zv postgres-service 5432

# Check database configuration
kubectl exec -it postgres-pod -- psql -U postgres -c "SHOW all;"
```

#### Performance Issues

```bash
# Check resource usage
kubectl top pods
kubectl top nodes

# Check application metrics
kubectl exec -it prometheus-pod -- curl http://localhost:9090/api/v1/query?query=rate(http_requests_total[5m])

# Check database performance
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"

# Check network issues
kubectl get networkpolicies
kubectl describe networkpolicy todo-app-network-policy
```

### Debugging Procedures

#### Application Debugging

```bash
# Enable debug logging
kubectl patch deployment todo-app-backend -p '{"spec":{"template":{"spec":{"containers":[{"name":"backend","env":[{"name":"LOG_LEVEL","value":"debug"}]}]}}}}'

# Check debug logs
kubectl logs -f deployment/todo-app-backend

# Access application shell
kubectl exec -it todo-app-backend-pod -- /bin/bash

# Check application configuration
kubectl exec -it todo-app-backend-pod -- env | grep -E "(DATABASE|REDIS|JWT)"
```

#### Database Debugging

```bash
# Enable query logging
kubectl exec -it postgres-pod -- psql -U postgres -c "ALTER SYSTEM SET log_statement = 'all';"
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT pg_reload_conf();"

# Check query logs
kubectl logs postgres-pod | grep -i "query"

# Check database locks
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT * FROM pg_locks WHERE NOT granted;"

# Check database size
kubectl exec -it postgres-pod -- psql -U postgres -c "SELECT pg_size_pretty(pg_database_size('todo_app'));"
```

## Maintenance Procedures

### Regular Maintenance

#### Daily Tasks

```bash
# Check system health
kubectl get pods
kubectl top pods
kubectl get events --sort-by=.metadata.creationTimestamp

# Check backup status
kubectl get cronjob database-backup
kubectl logs job/$(kubectl get jobs -l job-name=database-backup --sort-by=.metadata.creationTimestamp -o jsonpath='{.items[-1].metadata.name}')

# Check security alerts
kubectl get events --field-selector type=Warning
```

#### Weekly Tasks

```bash
# Update dependencies
npm audit
npm update

# Check security vulnerabilities
trivy image todo-app-backend:latest
trivy image todo-app-frontend:latest

# Review logs for issues
kubectl logs deployment/todo-app-backend --since=7d | grep -i error
kubectl logs deployment/todo-app-frontend --since=7d | grep -i error
```

#### Monthly Tasks

```bash
# Database maintenance
kubectl exec -it postgres-pod -- psql -U postgres -c "VACUUM ANALYZE;"
kubectl exec -it postgres-pod -- psql -U postgres -c "REINDEX DATABASE todo_app;"

# Security audit
kubectl get psp
kubectl get networkpolicies
kubectl get roles
kubectl get rolebindings

# Performance review
kubectl top pods
kubectl exec -it prometheus-pod -- curl http://localhost:9090/api/v1/query?query=rate(http_requests_total[30d])
```

### Emergency Procedures

#### Service Recovery

```bash
# Restart all services
kubectl rollout restart deployment/todo-app-backend
kubectl rollout restart deployment/todo-app-frontend

# Scale up services
kubectl scale deployment todo-app-backend --replicas=5
kubectl scale deployment todo-app-frontend --replicas=5

# Check service status
kubectl get pods
kubectl get services
```

#### Data Recovery

```bash
# Stop application
kubectl scale deployment todo-app-backend --replicas=0

# Restore from backup
kubectl exec -it postgres-pod -- psql -U postgres -c "DROP DATABASE IF EXISTS todo_app;"
kubectl exec -it postgres-pod -- psql -U postgres -c "CREATE DATABASE todo_app;"
kubectl exec -it postgres-pod -- psql -U postgres todo_app < backup_latest.sql

# Restart application
kubectl scale deployment todo-app-backend --replicas=3
```

## Conclusion

These operational runbooks provide comprehensive procedures for managing the Todo App in production. Regular review and updates of these procedures are essential to maintain operational excellence.
