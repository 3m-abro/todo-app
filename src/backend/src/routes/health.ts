import { Router } from 'express';
import { prisma } from '../config/database';
import { config } from '../config/env';

const router = Router();

router.get('/health', async (req, res) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      database: 'connected',
      rateLimit: {
        windowMs: config.rateLimit.windowMs,
        max: config.rateLimit.max,
        windowMinutes: Math.round(config.rateLimit.windowMs / 60000),
        requestsPerMinute: Math.round((config.rateLimit.max * 60000) / config.rateLimit.windowMs),
      },
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
      database: 'disconnected',
    });
  }
});

export default router;
