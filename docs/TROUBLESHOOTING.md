# Troubleshooting Guide

## Common Issues and Solutions

### Application Issues

#### 1. Application Won't Start
**Symptoms:**
- Pods stuck in `Pending` or `CrashLoopBackOff` state
- Application logs show startup errors

**Solutions:**
```bash
# Check pod status
kubectl get pods -n todo-app

# Check pod logs
kubectl logs <pod-name> -n todo-app

# Check pod events
kubectl describe pod <pod-name> -n todo-app

# Check resource limits
kubectl top pods -n todo-app
```

#### 2. Database Connection Issues
**Symptoms:**
- Database connection timeouts
- "Connection refused" errors
- High database response times

**Solutions:**
```bash
# Check database pod status
kubectl get pods -n todo-app | grep postgres

# Check database logs
kubectl logs deployment/postgres -n todo-app

# Test database connectivity
kubectl exec -it <postgres-pod> -n todo-app -- psql -U todoapp -d todoapp

# Check database service
kubectl get svc -n todo-app | grep postgres

# Check database endpoints
kubectl get endpoints -n todo-app | grep postgres
```

#### 3. Redis Connection Issues
**Symptoms:**
- Cache operations failing
- Redis connection timeouts
- High Redis response times

**Solutions:**
```bash
# Check Redis pod status
kubectl get pods -n todo-app | grep redis

# Check Redis logs
kubectl logs deployment/redis -n todo-app

# Test Redis connectivity
kubectl exec -it <redis-pod> -n todo-app -- redis-cli ping

# Check Redis service
kubectl get svc -n todo-app | grep redis

# Check Redis endpoints
kubectl get endpoints -n todo-app | grep redis
```

#### 4. Frontend Not Loading
**Symptoms:**
- Frontend returns 404 or 500 errors
- Static assets not loading
- API calls failing

**Solutions:**
```bash
# Check frontend pod status
kubectl get pods -n todo-app | grep frontend

# Check frontend logs
kubectl logs deployment/frontend -n todo-app

# Check ingress configuration
kubectl get ingress -n todo-app

# Check ingress controller logs
kubectl logs -n ingress-nginx deployment/ingress-nginx-controller

# Test frontend connectivity
curl -I http://your-domain.com
```

### Infrastructure Issues

#### 1. Pod Scheduling Issues
**Symptoms:**
- Pods stuck in `Pending` state
- "Insufficient resources" errors

**Solutions:**
```bash
# Check node resources
kubectl top nodes

# Check pod resource requests
kubectl describe pod <pod-name> -n todo-app

# Check node capacity
kubectl describe nodes

# Check resource quotas
kubectl get resourcequota -n todo-app
```

#### 2. Network Connectivity Issues
**Symptoms:**
- Services can't communicate
- DNS resolution failures
- Network timeouts

**Solutions:**
```bash
# Check network policies
kubectl get networkpolicies -n todo-app

# Test service connectivity
kubectl exec -it <pod-name> -n todo-app -- nslookup <service-name>

# Check DNS configuration
kubectl get svc -n kube-system | grep dns

# Check pod network
kubectl exec -it <pod-name> -n todo-app -- ip route
```

#### 3. Storage Issues
**Symptoms:**
- Persistent volume mount failures
- Storage quota exceeded
- Data corruption

**Solutions:**
```bash
# Check persistent volumes
kubectl get pv

# Check persistent volume claims
kubectl get pvc -n todo-app

# Check storage class
kubectl get storageclass

# Check volume mounts
kubectl describe pod <pod-name> -n todo-app
```

### Monitoring Issues

#### 1. Metrics Not Appearing
**Symptoms:**
- Prometheus targets down
- Grafana dashboards empty
- Alerts not firing

**Solutions:**
```bash
# Check Prometheus status
kubectl get pods -n monitoring | grep prometheus

# Check Prometheus targets
kubectl port-forward svc/prometheus 9090:9090 -n monitoring
# Open http://localhost:9090/targets

# Check Grafana status
kubectl get pods -n monitoring | grep grafana

# Check Grafana datasources
kubectl port-forward svc/grafana 3000:3000 -n monitoring
# Open http://localhost:3000

# Check alert rules
kubectl get prometheusrules -n monitoring
```

#### 2. Log Aggregation Issues
**Symptoms:**
- Logs not appearing in Elasticsearch
- Fluentd errors
- Log parsing failures

**Solutions:**
```bash
# Check Fluentd status
kubectl get pods -n monitoring | grep fluentd

# Check Fluentd logs
kubectl logs -n monitoring daemonset/fluentd

# Check Elasticsearch status
kubectl get pods -n monitoring | grep elasticsearch

# Check Elasticsearch logs
kubectl logs -n monitoring deployment/elasticsearch
```

### Security Issues

#### 1. Authentication Failures
**Symptoms:**
- Login attempts failing
- JWT token errors
- Session timeouts

**Solutions:**
```bash
# Check JWT secret
kubectl get secret todo-app-secrets -n todo-app -o yaml

# Check authentication logs
kubectl logs deployment/backend -n todo-app | grep auth

# Verify JWT configuration
kubectl exec -it <backend-pod> -n todo-app -- env | grep JWT
```

#### 2. Authorization Issues
**Symptoms:**
- Access denied errors
- Permission denied
- RBAC failures

**Solutions:**
```bash
# Check RBAC configuration
kubectl get roles -n todo-app
kubectl get rolebindings -n todo-app

# Check service account
kubectl get serviceaccounts -n todo-app

# Check pod security context
kubectl describe pod <pod-name> -n todo-app
```

### Performance Issues

#### 1. High Response Times
**Symptoms:**
- Slow API responses
- High latency
- Timeout errors

**Solutions:**
```bash
# Check resource usage
kubectl top pods -n todo-app

# Check database performance
kubectl exec -it <postgres-pod> -n todo-app -- psql -U todoapp -d todoapp -c "SELECT * FROM pg_stat_activity;"

# Check Redis performance
kubectl exec -it <redis-pod> -n todo-app -- redis-cli info stats

# Check network latency
kubectl exec -it <pod-name> -n todo-app -- ping <service-name>
```

#### 2. Memory Issues
**Symptoms:**
- Out of memory errors
- Pod restarts
- High memory usage

**Solutions:**
```bash
# Check memory usage
kubectl top pods -n todo-app

# Check memory limits
kubectl describe pod <pod-name> -n todo-app

# Check memory leaks
kubectl logs <pod-name> -n todo-app | grep memory

# Check garbage collection
kubectl exec -it <pod-name> -n todo-app -- node -e "console.log(process.memoryUsage())"
```

### Deployment Issues

#### 1. Deployment Failures
**Symptoms:**
- Deployment stuck in progress
- Rollout failures
- Image pull errors

**Solutions:**
```bash
# Check deployment status
kubectl get deployments -n todo-app

# Check rollout status
kubectl rollout status deployment/<deployment-name> -n todo-app

# Check rollout history
kubectl rollout history deployment/<deployment-name> -n todo-app

# Rollback deployment
kubectl rollout undo deployment/<deployment-name> -n todo-app
```

#### 2. Image Issues
**Symptoms:**
- Image pull errors
- Container startup failures
- Image not found errors

**Solutions:**
```bash
# Check image pull secrets
kubectl get secrets -n todo-app | grep regcred

# Check image tags
kubectl describe pod <pod-name> -n todo-app | grep Image

# Check registry connectivity
kubectl exec -it <pod-name> -n todo-app -- docker pull <image-name>
```

### Backup and Recovery Issues

#### 1. Backup Failures
**Symptoms:**
- Backup jobs failing
- S3 upload errors
- Database backup timeouts

**Solutions:**
```bash
# Check backup cronjob
kubectl get cronjobs -n todo-app

# Check backup job logs
kubectl logs -n todo-app job/<backup-job-name>

# Check S3 connectivity
kubectl exec -it <backup-pod> -n todo-app -- aws s3 ls s3://your-backup-bucket

# Check database connectivity
kubectl exec -it <backup-pod> -n todo-app -- pg_dump -h postgres -U todoapp todoapp
```

#### 2. Recovery Issues
**Symptoms:**
- Data restoration failures
- Backup corruption
- Recovery timeouts

**Solutions:**
```bash
# Check backup files
kubectl exec -it <backup-pod> -n todo-app -- aws s3 ls s3://your-backup-bucket

# Test backup integrity
kubectl exec -it <backup-pod> -n todo-app -- pg_restore --list backup.sql

# Check database status
kubectl exec -it <postgres-pod> -n todo-app -- psql -U todoapp -d todoapp -c "SELECT 1;"
```

## Debugging Commands

### General Debugging
```bash
# Get all resources
kubectl get all -n todo-app

# Get events
kubectl get events -n todo-app --sort-by='.lastTimestamp'

# Get resource usage
kubectl top pods -n todo-app
kubectl top nodes

# Get detailed resource information
kubectl describe <resource-type> <resource-name> -n todo-app
```

### Log Analysis
```bash
# Get logs from all pods
kubectl logs -l app=backend -n todo-app

# Get logs with timestamps
kubectl logs <pod-name> -n todo-app --timestamps

# Get logs from previous container
kubectl logs <pod-name> -n todo-app --previous

# Follow logs
kubectl logs -f <pod-name> -n todo-app
```

### Network Debugging
```bash
# Test DNS resolution
kubectl exec -it <pod-name> -n todo-app -- nslookup <service-name>

# Test connectivity
kubectl exec -it <pod-name> -n todo-app -- curl <service-url>

# Check network policies
kubectl get networkpolicies -n todo-app

# Test port connectivity
kubectl exec -it <pod-name> -n todo-app -- telnet <host> <port>
```

### Database Debugging
```bash
# Connect to database
kubectl exec -it <postgres-pod> -n todo-app -- psql -U todoapp -d todoapp

# Check database status
kubectl exec -it <postgres-pod> -n todo-app -- psql -U todoapp -d todoapp -c "SELECT version();"

# Check active connections
kubectl exec -it <postgres-pod> -n todo-app -- psql -U todoapp -d todoapp -c "SELECT * FROM pg_stat_activity;"

# Check database size
kubectl exec -it <postgres-pod> -n todo-app -- psql -U todoapp -d todoapp -c "SELECT pg_size_pretty(pg_database_size('todoapp'));"
```

## Emergency Procedures

### 1. Rollback Deployment
```bash
# Rollback to previous version
kubectl rollout undo deployment/<deployment-name> -n todo-app

# Rollback to specific revision
kubectl rollout undo deployment/<deployment-name> --to-revision=<revision> -n todo-app
```

### 2. Scale Down Services
```bash
# Scale down to 0 replicas
kubectl scale deployment <deployment-name> --replicas=0 -n todo-app

# Scale up to desired replicas
kubectl scale deployment <deployment-name> --replicas=3 -n todo-app
```

### 3. Restart Services
```bash
# Restart deployment
kubectl rollout restart deployment/<deployment-name> -n todo-app

# Delete and recreate pod
kubectl delete pod <pod-name> -n todo-app
```

### 4. Emergency Maintenance
```bash
# Drain node
kubectl drain <node-name> --ignore-daemonsets

# Uncordon node
kubectl uncordon <node-name>
```

## Support Contacts

- **On-call Engineer**: oncall@todo-app.com
- **DevOps Team**: devops@todo-app.com
- **Development Team**: dev@todo-app.com
- **Security Team**: security@todo-app.com

## Escalation Procedures

1. **Level 1**: Check logs and basic troubleshooting
2. **Level 2**: Contact on-call engineer
3. **Level 3**: Escalate to DevOps team
4. **Level 4**: Escalate to development team
5. **Level 5**: Escalate to management

## Documentation Updates

This troubleshooting guide should be updated whenever:
- New issues are discovered
- Solutions are found
- New tools or procedures are added
- Infrastructure changes are made


