# Monitoring and Observability Guide

## Overview
This guide covers monitoring, logging, and observability for the Todo App using Prometheus, Grafana, and Fluentd.

## Architecture

### Components
- **Prometheus**: Metrics collection and alerting
- **Grafana**: Visualization and dashboards
- **Fluentd**: Log aggregation
- **Elasticsearch**: Log storage and search
- **Alertmanager**: Alert routing and notification

## Metrics

### Application Metrics
- Request duration (p50, p95, p99)
- Request rate (RPS)
- Error rate (4xx, 5xx)
- Active users
- Task creation/update rate
- Database query performance

### Infrastructure Metrics
- CPU usage
- Memory usage
- Disk I/O
- Network I/O
- Pod restart count
- Container health

### Business Metrics
- Tasks created per day
- Tasks completed per day
- User engagement
- Feature usage
- Performance trends

## Dashboards

### 1. Application Overview
- Request rate and duration
- Error rate and types
- Active users
- Response time trends

### 2. Infrastructure Health
- Resource utilization
- Pod status
- Service health
- Network connectivity

### 3. Database Performance
- Query performance
- Connection pool status
- Slow queries
- Index usage

### 4. Business Metrics
- Task completion rate
- User activity
- Feature adoption
- Performance trends

## Alerts

### Critical Alerts
- Service down (5xx errors > 5%)
- High error rate (> 10%)
- High response time (p95 > 2s)
- Database connection failures
- Memory usage > 90%
- CPU usage > 90%

### Warning Alerts
- Error rate > 5%
- Response time (p95 > 1s)
- Memory usage > 80%
- CPU usage > 80%
- Disk usage > 80%

### Info Alerts
- Deployment successful
- High traffic (> 1000 RPS)
- New user registrations
- Task completion milestones

## Logging

### Log Levels
- **ERROR**: System errors, exceptions
- **WARN**: Warning conditions
- **INFO**: General information
- **DEBUG**: Detailed debugging information

### Log Sources
- Application logs
- Container logs
- System logs
- Database logs
- Nginx logs

### Log Aggregation
- Fluentd collects logs from all sources
- Logs are parsed and enriched with metadata
- Logs are stored in Elasticsearch
- Logs are searchable via Kibana

## Troubleshooting

### Common Issues

1. **High Error Rate**
   - Check application logs
   - Verify database connectivity
   - Check resource utilization
   - Review recent deployments

2. **High Response Time**
   - Check database query performance
   - Verify cache hit rates
   - Check network latency
   - Review resource utilization

3. **Memory Issues**
   - Check for memory leaks
   - Verify garbage collection
   - Review resource limits
   - Check for memory-intensive operations

4. **Database Issues**
   - Check connection pool status
   - Verify query performance
   - Check for deadlocks
   - Review slow query log

### Debugging Steps

1. **Check Metrics**
   ```bash
   # Access Prometheus
   kubectl port-forward svc/prometheus 9090:9090 -n monitoring
   # Open http://localhost:9090
   ```

2. **Check Logs**
   ```bash
   # Application logs
   kubectl logs -f deployment/backend -n todo-app
   
   # Database logs
   kubectl logs -f deployment/postgres -n todo-app
   ```

3. **Check Dashboards**
   ```bash
   # Access Grafana
   kubectl port-forward svc/grafana 3000:3000 -n monitoring
   # Open http://localhost:3000
   ```

## Performance Monitoring

### Key Performance Indicators (KPIs)
- **Availability**: 99.9% uptime
- **Response Time**: p95 < 500ms
- **Error Rate**: < 1%
- **Throughput**: > 1000 RPS

### Performance Testing
- Load testing with k6
- Stress testing
- End-to-end testing
- Performance regression testing

### Optimization
- Database query optimization
- Caching strategies
- CDN usage
- Resource optimization

## Security Monitoring

### Security Metrics
- Failed login attempts
- Suspicious activity
- API abuse
- Resource exhaustion

### Security Alerts
- Brute force attacks
- SQL injection attempts
- XSS attempts
- Unauthorized access

## Maintenance

### Regular Tasks
- Review alert rules
- Update dashboards
- Clean up old logs
- Optimize queries
- Update monitoring tools

### Capacity Planning
- Monitor resource usage trends
- Plan for growth
- Optimize resource allocation
- Implement auto-scaling

## Best Practices

### Monitoring
- Set up comprehensive alerts
- Use meaningful alert names
- Implement alert fatigue prevention
- Regular alert review

### Logging
- Use structured logging
- Include correlation IDs
- Log at appropriate levels
- Implement log rotation

### Dashboards
- Keep dashboards focused
- Use consistent naming
- Include context
- Regular updates

## Tools and Commands

### Prometheus Queries
```promql
# Request rate
rate(http_requests_total[5m])

# Error rate
rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m])

# Response time
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

### Grafana Variables
- `$cluster`: Cluster name
- `$namespace`: Namespace
- `$service`: Service name
- `$instance`: Instance

### Log Queries
```json
{
  "query": {
    "bool": {
      "must": [
        {"term": {"kubernetes.namespace_name": "todo-app"}},
        {"term": {"kubernetes.container_name": "backend"}},
        {"range": {"@timestamp": {"gte": "now-1h"}}}
      ]
    }
  }
}
```

## Support

For monitoring issues:
1. Check Prometheus targets
2. Verify alert rules
3. Review dashboard data
4. Check log aggregation
5. Contact the development team


