# Todo App Deployment Guide

## Overview
This guide covers deploying the Todo App to production using Kubernetes on AWS EKS.

## Prerequisites
- AWS CLI configured with appropriate permissions
- kubectl configured for EKS cluster
- Terraform installed
- Docker installed
- Node.js 18+ installed

## Infrastructure Setup

### 1. Deploy Infrastructure with Terraform
```bash
cd terraform
terraform init
terraform plan
terraform apply
```

### 2. Configure kubectl
```bash
aws eks update-kubeconfig --region us-west-2 --name todo-app-cluster
```

## Application Deployment

### 1. Create Namespace
```bash
kubectl apply -f k8s/namespace.yaml
```

### 2. Deploy Secrets
```bash
kubectl apply -f k8s/secret.yaml
```

### 3. Deploy ConfigMap
```bash
kubectl apply -f k8s/configmap.yaml
```

### 4. Deploy Database
```bash
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/postgres-service.yaml
```

### 5. Deploy Redis
```bash
kubectl apply -f k8s/redis-deployment.yaml
kubectl apply -f k8s/redis-service.yaml
```

### 6. Deploy Backend
```bash
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/backend-service.yaml
```

### 7. Deploy Frontend
```bash
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/frontend-service.yaml
```

### 8. Deploy Ingress
```bash
kubectl apply -f k8s/ingress.yaml
```

## Monitoring Setup

### 1. Deploy Prometheus
```bash
kubectl apply -f monitoring/prometheus/
```

### 2. Deploy Grafana
```bash
kubectl apply -f monitoring/grafana/
```

### 3. Deploy Fluentd
```bash
kubectl apply -f monitoring/fluentd/
```

## Verification

### 1. Check Pod Status
```bash
kubectl get pods -n todo-app
```

### 2. Check Services
```bash
kubectl get services -n todo-app
```

### 3. Check Ingress
```bash
kubectl get ingress -n todo-app
```

### 4. Test Application
```bash
curl http://your-domain.com/health
```

## Scaling

### Horizontal Pod Autoscaler
```bash
kubectl apply -f k8s/hpa.yaml
```

### Manual Scaling
```bash
kubectl scale deployment backend --replicas=3 -n todo-app
kubectl scale deployment frontend --replicas=3 -n todo-app
```

## Troubleshooting

### Common Issues

1. **Pods not starting**
   ```bash
   kubectl describe pod <pod-name> -n todo-app
   kubectl logs <pod-name> -n todo-app
   ```

2. **Database connection issues**
   ```bash
   kubectl logs deployment/postgres -n todo-app
   kubectl exec -it <postgres-pod> -n todo-app -- psql -U todoapp
   ```

3. **Service discovery issues**
   ```bash
   kubectl get endpoints -n todo-app
   kubectl get services -n todo-app
   ```

### Logs
```bash
# Application logs
kubectl logs -f deployment/backend -n todo-app
kubectl logs -f deployment/frontend -n todo-app

# Database logs
kubectl logs -f deployment/postgres -n todo-app

# Redis logs
kubectl logs -f deployment/redis -n todo-app
```

## Security

### Network Policies
```bash
kubectl apply -f k8s/security/network-policy.yaml
```

### Pod Security Policies
```bash
kubectl apply -f k8s/security/pod-security-policy.yaml
```

### RBAC
```bash
kubectl apply -f k8s/security/rbac.yaml
```

## Backup and Recovery

### Database Backup
```bash
kubectl apply -f k8s/backup/cronjob.yaml
```

### Manual Backup
```bash
kubectl exec -it <postgres-pod> -n todo-app -- pg_dump -U todoapp todoapp > backup.sql
```

## Performance Optimization

### Resource Limits
- Backend: 512Mi memory, 500m CPU
- Frontend: 256Mi memory, 250m CPU
- Database: 1Gi memory, 500m CPU
- Redis: 128Mi memory, 100m CPU

### Monitoring
- Prometheus metrics: http://prometheus.monitoring.svc.cluster.local:9090
- Grafana dashboards: http://grafana.monitoring.svc.cluster.local:3000
- Application logs: Elasticsearch

## Maintenance

### Updates
```bash
# Update image
kubectl set image deployment/backend backend=your-registry/todo-backend:v2.0.0 -n todo-app
kubectl set image deployment/frontend frontend=your-registry/todo-frontend:v2.0.0 -n todo-app

# Rollback
kubectl rollout undo deployment/backend -n todo-app
kubectl rollout undo deployment/frontend -n todo-app
```

### Health Checks
```bash
# Check deployment status
kubectl rollout status deployment/backend -n todo-app
kubectl rollout status deployment/frontend -n todo-app

# Check pod health
kubectl get pods -n todo-app -o wide
```

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review logs
3. Check monitoring dashboards
4. Contact the development team