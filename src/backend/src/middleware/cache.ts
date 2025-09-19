import { Request, Response, NextFunction } from 'express';
import { cacheService } from '../services/CacheService';
import logger from '../utils/logger';

interface CacheOptions {
  ttl?: number; // Time to live in seconds
  keyGenerator?: (req: Request) => string;
  condition?: (req: Request, res: Response) => boolean;
  skipCache?: (req: Request) => boolean;
}

const defaultKeyGenerator = (req: Request): string => {
  const { method, originalUrl, query, body } = req;
  const userId = (req as any).user?.id || 'anonymous';
  
  // Create a unique key based on method, URL, query params, body, and user
  const key = `${method}:${originalUrl}:${JSON.stringify(query)}:${JSON.stringify(body)}:${userId}`;
  
  // Hash the key to avoid issues with special characters
  return Buffer.from(key).toString('base64').replace(/[^a-zA-Z0-9]/g, '');
};

const defaultCondition = (req: Request, res: Response): boolean => {
  // Only cache successful GET requests
  return req.method === 'GET' && res.statusCode >= 200 && res.statusCode < 300;
};

const defaultSkipCache = (req: Request): boolean => {
  // Skip cache for requests with no-cache header
  return req.headers['cache-control']?.includes('no-cache') || false;
};

export const cacheMiddleware = (options: CacheOptions = {}) => {
  const {
    ttl = 300, // 5 minutes default
    keyGenerator = defaultKeyGenerator,
    condition = defaultCondition,
    skipCache = defaultSkipCache,
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Skip cache if condition is met
      if (skipCache(req)) {
        return next();
      }

      // Generate cache key
      const cacheKey = `cache:${keyGenerator(req)}`;

      // Try to get from cache
      const cachedResponse = await cacheService.get(cacheKey);
      if (cachedResponse) {
        logger.debug('Cache hit', { cacheKey, url: req.originalUrl });
        return res.json(cachedResponse);
      }

      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json method to cache response
      res.json = function(body: any) {
        // Only cache if condition is met
        if (condition(req, res)) {
          cacheService.set(cacheKey, body, ttl).catch(err => {
            logger.error('Failed to cache response', { error: err, cacheKey });
          });
          logger.debug('Response cached', { cacheKey, ttl, url: req.originalUrl });
        }
        
        // Call original json method
        return originalJson(body);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware error', { error, url: req.originalUrl });
      next();
    }
  };
};

// Specific cache configurations for different endpoints
export const taskCacheMiddleware = cacheMiddleware({
  ttl: 60, // 1 minute for tasks
  keyGenerator: (req) => {
    const userId = (req as any).user?.id || 'anonymous';
    const { search, status, priority, projectId, page, limit } = req.query;
    return `tasks:${userId}:${JSON.stringify({ search, status, priority, projectId, page, limit })}`;
  },
});

export const projectCacheMiddleware = cacheMiddleware({
  ttl: 300, // 5 minutes for projects
  keyGenerator: (req) => {
    const userId = (req as any).user?.id || 'anonymous';
    return `projects:${userId}`;
  },
});

export const statsCacheMiddleware = cacheMiddleware({
  ttl: 60, // 1 minute for stats
  keyGenerator: (req) => {
    const userId = (req as any).user?.id || 'anonymous';
    return `stats:${userId}`;
  },
});

// Cache invalidation helpers
export const invalidateUserCache = async (userId: string) => {
  try {
    const pattern = `cache:*:${userId}:*`;
    await cacheService.invalidatePattern(pattern);
    logger.info('User cache invalidated', { userId });
  } catch (error) {
    logger.error('Failed to invalidate user cache', { error, userId });
  }
};

export const invalidateTaskCache = async (userId: string, taskId?: number) => {
  try {
    if (taskId) {
      const pattern = `cache:tasks:${userId}:*`;
      await cacheService.invalidatePattern(pattern);
    } else {
      const pattern = `cache:*:${userId}:*`;
      await cacheService.invalidatePattern(pattern);
    }
    logger.info('Task cache invalidated', { userId, taskId });
  } catch (error) {
    logger.error('Failed to invalidate task cache', { error, userId, taskId });
  }
};

export const invalidateProjectCache = async (userId: string, projectId?: number) => {
  try {
    if (projectId) {
      const pattern = `cache:projects:${userId}:*`;
      await cacheService.invalidatePattern(pattern);
    } else {
      const pattern = `cache:*:${userId}:*`;
      await cacheService.invalidatePattern(pattern);
    }
    logger.info('Project cache invalidated', { userId, projectId });
  } catch (error) {
    logger.error('Failed to invalidate project cache', { error, userId, projectId });
  }
};
