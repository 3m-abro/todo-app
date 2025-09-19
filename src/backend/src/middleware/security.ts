import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { config } from '../config/env';
import logger from '../utils/logger';

// Enhanced security headers configuration
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
});

// Rate limiting for authentication endpoints
export const authRateLimit = rateLimit({
  windowMs: config.nodeEnv === 'development' ? 5 * 60 * 1000 : 15 * 60 * 1000, // 5 minutes for dev, 15 minutes for prod
  max: config.nodeEnv === 'development' ? 1000 : 5, // 1000 attempts for dev (effectively no limit), 5 for prod
  message: {
    error: 'Too Many Requests',
    message: 'Too many authentication attempts, please try again later',
    statusCode: 429,
    timestamp: new Date().toISOString(),
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for general API endpoints
export const apiRateLimit = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    error: 'Too Many Requests',
    message: 'Too many requests from this IP, please try again later',
    statusCode: 429,
    timestamp: new Date().toISOString(),
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Enhanced input sanitization middleware with security limits
export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
  const MAX_DEPTH = 5;
  const MAX_STRING_LENGTH = 10000;
  const MAX_ARRAY_LENGTH = 1000;
  const MAX_OBJECT_KEYS = 100;

  const sanitizeString = (str: string): string => {
    if (typeof str !== 'string') return str;
    
    if (str.length > MAX_STRING_LENGTH) {
      throw new Error('String too long');
    }
    
    return str
      .trim()
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+=/gi, '') // Remove event handlers
      .replace(/data:/gi, '') // Remove data: protocol
      .replace(/vbscript:/gi, '') // Remove vbscript: protocol
      .replace(/file:/gi, '') // Remove file: protocol
      .replace(/ftp:/gi, '') // Remove ftp: protocol
      .replace(/\x00/g, '') // Remove null bytes
      .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ''); // Remove control characters
  };

  const sanitizeObject = (obj: any, depth = 0): any => {
    if (depth > MAX_DEPTH) {
      throw new Error('Object nesting too deep');
    }

    if (obj === null || obj === undefined) {
      return obj;
    }

    if (typeof obj === 'string') {
      return sanitizeString(obj);
    }

    if (Array.isArray(obj)) {
      if (obj.length > MAX_ARRAY_LENGTH) {
        throw new Error('Array too large');
      }
      return obj.map(item => sanitizeObject(item, depth + 1));
    }

    if (typeof obj === 'object') {
      const keys = Object.keys(obj);
      if (keys.length > MAX_OBJECT_KEYS) {
        throw new Error('Object has too many keys');
      }
      
      const sanitized: any = {};
      for (const key of keys) {
        const sanitizedKey = sanitizeString(key);
        if (sanitizedKey && sanitizedKey.length > 0) {
          sanitized[sanitizedKey] = sanitizeObject(obj[key], depth + 1);
        }
      }
      return sanitized;
    }

    return obj;
  };

  try {
    if (req.body) {
      req.body = sanitizeObject(req.body);
    }
    if (req.query) {
      req.query = sanitizeObject(req.query);
    }
    if (req.params) {
      req.params = sanitizeObject(req.params);
    }
  } catch (error) {
    logger.warn('Input sanitization error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      url: req.url,
      method: req.method,
      ip: req.ip,
    });
    return res.status(400).json({
      error: 'Invalid Input',
      message: error instanceof Error ? error.message : 'Request data contains invalid content',
      statusCode: 400,
      timestamp: new Date().toISOString(),
    });
  }

  return next();
};

// Request size validation
export const validateRequestSize = (maxSize: number = 1024 * 1024) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const contentLength = parseInt(req.headers['content-length'] || '0', 10);
    
    if (contentLength > maxSize) {
      return res.status(413).json({
        error: 'Payload Too Large',
        message: `Request size exceeds maximum allowed size of ${maxSize} bytes`,
        statusCode: 413,
        timestamp: new Date().toISOString(),
      });
    }

    return next();
  };
};

// IP whitelist middleware (for admin endpoints)
export const ipWhitelist = (allowedIPs: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientIP = req.ip || req.connection.remoteAddress || '';
    
    if (!allowedIPs.includes(clientIP)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied from this IP address',
        statusCode: 403,
        timestamp: new Date().toISOString(),
      });
    }

    return next();
  };
};
