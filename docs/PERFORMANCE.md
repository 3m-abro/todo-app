# Todo App - Performance Optimization Guide

## Performance Overview

This document outlines the comprehensive performance optimization strategies implemented in the Todo App to ensure fast, responsive, and scalable application performance.

## Performance Architecture

### Frontend Performance

#### Code Splitting & Lazy Loading

```typescript
// Dynamic imports for code splitting
const LazyKanbanBoard = lazy(() => import('./components/lazy/LazyKanbanBoard'));
const LazyTaskDetailModal = lazy(() => import('./components/lazy/LazyTaskDetailModal'));

// Route-based code splitting
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const TasksPage = lazy(() => import('./pages/TasksPage'));
```

#### Component Optimization

```typescript
// Memoized components to prevent unnecessary re-renders
const MemoizedTaskCard = memo(({ task, onUpdate, onDelete }) => {
  return (
    <TaskCard
      task={task}
      onUpdate={onUpdate}
      onDelete={onDelete}
    />
  );
}, (prevProps, nextProps) => {
  return prevProps.task.id === nextProps.task.id &&
         prevProps.task.updatedAt === nextProps.task.updatedAt;
});

// Optimized list rendering
const TaskList = memo(({ tasks }) => {
  return (
    <VirtualizedList
      items={tasks}
      itemHeight={80}
      renderItem={({ item }) => <MemoizedTaskCard task={item} />}
    />
  );
});
```

#### State Management Optimization

```typescript
// Custom hooks for optimized state management
const useTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Debounced search to reduce API calls
  const debouncedSearch = useDebounce(searchTerm, 300);

  // Memoized filtered tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => 
      task.title.toLowerCase().includes(debouncedSearch.toLowerCase())
    );
  }, [tasks, debouncedSearch]);

  return { tasks: filteredTasks, loading, error };
};
```

### Backend Performance

#### Database Optimization

```sql
-- Performance indexes
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_tasks_created_at ON tasks(created_at);
CREATE INDEX idx_tasks_updated_at ON tasks(updated_at);

-- Composite indexes for common queries
CREATE INDEX idx_tasks_user_status ON tasks(user_id, status);
CREATE INDEX idx_tasks_user_priority ON tasks(user_id, priority);
CREATE INDEX idx_tasks_status_priority ON tasks(status, priority);
```

#### Query Optimization

```typescript
// Optimized Prisma queries
const getTasksWithPagination = async (userId: string, page: number, limit: number) => {
  return await prisma.task.findMany({
    where: { userId },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      dueDate: true,
      createdAt: true,
      updatedAt: true,
      // Only select necessary fields
    },
    skip: (page - 1) * limit,
    take: limit,
    orderBy: { createdAt: 'desc' },
    // Use indexes for sorting
  });
};

// Batch operations for better performance
const bulkUpdateTasks = async (taskIds: string[], updates: Partial<Task>) => {
  return await prisma.task.updateMany({
    where: { id: { in: taskIds } },
    data: updates,
  });
};
```

#### Caching Strategy

```typescript
// Redis caching implementation
class CacheService {
  async get<T>(key: string): Promise<T | null> {
    const cached = await this.client.get(key);
    return cached ? JSON.parse(cached) : null;
  }

  async set(key: string, value: any, ttlSeconds: number = 3600): Promise<void> {
    await this.client.setex(key, ttlSeconds, JSON.stringify(value));
  }

  // Cache invalidation patterns
  async invalidatePattern(pattern: string): Promise<void> {
    const keys = await this.client.keys(pattern);
    if (keys.length > 0) {
      await this.client.del(...keys);
    }
  }
}

// Cache usage in services
const getTaskStats = async (userId: string) => {
  const cacheKey = `task_stats:${userId}`;
  const cached = await cacheService.get(cacheKey);
  
  if (cached) {
    return cached;
  }

  const stats = await calculateTaskStats(userId);
  await cacheService.set(cacheKey, stats, 300); // 5 minutes TTL
  return stats;
};
```

### Infrastructure Performance

#### Container Optimization

```dockerfile
# Multi-stage build for smaller images
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:18-alpine AS runtime
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .

# Non-root user for security
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001
USER nextjs

# Health checks
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1
```

#### Kubernetes Resource Management

```yaml
# Resource limits and requests
resources:
  requests:
    memory: "128Mi"
    cpu: "100m"
  limits:
    memory: "256Mi"
    cpu: "200m"

# Horizontal Pod Autoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: todo-app-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: todo-app-backend
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

## Performance Monitoring

### Metrics Collection

```typescript
// Custom performance metrics
const performanceMetrics = {
  requestDuration: new prometheus.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
  }),
  
  activeConnections: new prometheus.Gauge({
    name: 'active_connections',
    help: 'Number of active connections'
  }),
  
  cacheHitRate: new prometheus.Counter({
    name: 'cache_hits_total',
    help: 'Total number of cache hits'
  })
};

// Middleware for collecting metrics
const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    performanceMetrics.requestDuration
      .labels(req.method, req.route?.path || req.path, res.statusCode.toString())
      .observe(duration);
  });
  
  next();
};
```

### Performance Testing

```javascript
// k6 performance test
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  stages: [
    { duration: '2m', target: 10 },
    { duration: '5m', target: 10 },
    { duration: '2m', target: 20 },
    { duration: '5m', target: 20 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.1'],
  },
};

export default function() {
  const response = http.get('http://localhost:3001/api/tasks');
  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });
  sleep(1);
}
```

## Performance Optimization Techniques

### Frontend Optimizations

#### Bundle Size Optimization

```typescript
// Tree shaking configuration
// webpack.config.js
module.exports = {
  optimization: {
    usedExports: true,
    sideEffects: false,
  },
  resolve: {
    alias: {
      'lodash': 'lodash-es', // Use ES modules for better tree shaking
    }
  }
};

// Dynamic imports for large libraries
const loadChartLibrary = async () => {
  const { Chart } = await import('chart.js');
  return Chart;
};
```

#### Image Optimization

```typescript
// Lazy loading images
const LazyImage = ({ src, alt, ...props }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsLoaded(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={imgRef} {...props}>
      {isLoaded && <img src={src} alt={alt} />}
    </div>
  );
};
```

### Backend Optimizations

#### Connection Pooling

```typescript
// Database connection pooling
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  log: ['query', 'info', 'warn', 'error'],
  // Connection pool configuration
  __internal: {
    engine: {
      connectTimeout: 60000,
      queryTimeout: 60000,
    },
  },
});
```

#### Async Processing

```typescript
// Background job processing
import Queue from 'bull';

const taskQueue = new Queue('task processing', {
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
  },
});

// Process tasks in background
taskQueue.process('send-notification', async (job) => {
  const { userId, taskId } = job.data;
  await sendTaskNotification(userId, taskId);
});

// Add job to queue
const addNotificationJob = (userId: string, taskId: string) => {
  taskQueue.add('send-notification', { userId, taskId }, {
    delay: 5000, // 5 second delay
    attempts: 3,
    backoff: 'exponential',
  });
};
```

## Performance Best Practices

### Frontend Best Practices

1. **Minimize Re-renders**: Use React.memo, useMemo, and useCallback
2. **Code Splitting**: Implement route-based and component-based code splitting
3. **Lazy Loading**: Load components and resources on demand
4. **Image Optimization**: Use WebP format and lazy loading
5. **Bundle Analysis**: Regular bundle size analysis and optimization

### Backend Best Practices

1. **Database Indexing**: Proper indexing for query optimization
2. **Query Optimization**: Use efficient queries and avoid N+1 problems
3. **Caching**: Implement appropriate caching strategies
4. **Connection Pooling**: Optimize database connections
5. **Async Processing**: Use background jobs for heavy operations

### Infrastructure Best Practices

1. **Resource Limits**: Set appropriate CPU and memory limits
2. **Auto-scaling**: Implement horizontal and vertical scaling
3. **Load Balancing**: Distribute traffic efficiently
4. **CDN**: Use content delivery networks for static assets
5. **Monitoring**: Continuous performance monitoring

## Performance Metrics

### Key Performance Indicators (KPIs)

- **Response Time**: 95th percentile < 500ms
- **Throughput**: > 1000 requests/second
- **Error Rate**: < 0.1%
- **Availability**: 99.9% uptime
- **Bundle Size**: < 500KB initial bundle
- **Time to Interactive**: < 3 seconds
- **First Contentful Paint**: < 1.5 seconds

### Monitoring Dashboards

- **Application Performance**: Response times, error rates, throughput
- **Infrastructure Performance**: CPU, memory, disk, network usage
- **Database Performance**: Query performance, connection pool usage
- **User Experience**: Page load times, user interactions

## Performance Testing Strategy

### Load Testing

- **Normal Load**: Expected user traffic
- **Peak Load**: Maximum expected traffic
- **Stress Testing**: Beyond normal capacity
- **Spike Testing**: Sudden traffic increases

### Performance Regression Testing

- **Automated Testing**: CI/CD pipeline performance tests
- **Baseline Comparison**: Compare against previous versions
- **Threshold Monitoring**: Alert on performance degradation

## Conclusion

The Todo App implements comprehensive performance optimization strategies to ensure fast, responsive, and scalable application performance. Regular monitoring, testing, and optimization are essential to maintain optimal performance.
