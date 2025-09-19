import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config/env';
import { JWTPayload, RequestWithUser } from '../types';
import logger from '../utils/logger';

// Enhanced JWT configuration with better security
const JWT_CONFIG = {
  algorithm: 'HS256' as const,
  issuer: 'todo-app',
  audience: 'todo-app-users',
  // Shorter token lifetimes for better security
  accessTokenExpiry: '15m',
  refreshTokenExpiry: '7d',
};

// Token blacklist for logout functionality
const tokenBlacklist = new Set<string>();

/**
 * Enhanced JWT token generation with better security
 */
export const generateSecureTokens = (userId: number, email: string, sessionId: string) => {
  const now = Math.floor(Date.now() / 1000);
  
  const accessTokenPayload = {
    userId,
    email,
    type: 'access',
    sessionId,
    iat: now,
    exp: now + (15 * 60), // 15 minutes
    iss: JWT_CONFIG.issuer,
    aud: JWT_CONFIG.audience,
  };

  const refreshTokenPayload = {
    userId,
    email,
    type: 'refresh',
    sessionId,
    iat: now,
    exp: now + (7 * 24 * 60 * 60), // 7 days
    iss: JWT_CONFIG.issuer,
    aud: JWT_CONFIG.audience,
  };

  const accessToken = jwt.sign(
    accessTokenPayload,
    config.jwt.accessSecret,
    { algorithm: JWT_CONFIG.algorithm }
  );

  const refreshToken = jwt.sign(
    refreshTokenPayload,
    config.jwt.refreshSecret,
    { algorithm: JWT_CONFIG.algorithm }
  );

  return { accessToken, refreshToken, sessionId };
};

/**
 * Enhanced token verification with blacklist check
 */
export const verifySecureToken = (token: string, secret: string, type: 'access' | 'refresh'): JWTPayload => {
  // Check if token is blacklisted
  if (tokenBlacklist.has(token)) {
    throw new Error('Token has been revoked');
  }

  const decoded = jwt.verify(token, secret, {
    algorithms: [JWT_CONFIG.algorithm],
    issuer: JWT_CONFIG.issuer,
    audience: JWT_CONFIG.audience,
  }) as any;

  if (decoded.type !== type) {
    throw new Error('Invalid token type');
  }

  return decoded as JWTPayload;
};

/**
 * Enhanced authentication middleware
 */
export const authenticateSecureToken = (req: RequestWithUser, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Access token is required',
      statusCode: 401,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  try {
    const decoded = verifySecureToken(token, config.jwt.accessSecret, 'access');
    
    req.user = {
      id: decoded.userId,
      email: decoded.email,
    };
    
    next();
  } catch (error) {
    logger.warn('Authentication failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });

    res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid or expired token',
      statusCode: 403,
      timestamp: new Date().toISOString(),
    });
    return;
  }
};

/**
 * Enhanced refresh token verification
 */
export const verifySecureRefreshToken = (token: string): JWTPayload => {
  return verifySecureToken(token, config.jwt.refreshSecret, 'refresh');
};

/**
 * Blacklist token (for logout)
 */
export const blacklistToken = (token: string): void => {
  tokenBlacklist.add(token);
  
  // Clean up old blacklisted tokens periodically
  if (tokenBlacklist.size > 10000) {
    // In production, implement proper cleanup with TTL
    tokenBlacklist.clear();
  }
};

/**
 * Generate secure session ID
 */
export const generateSessionId = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Enhanced logout with token blacklisting
 */
export const secureLogout = (req: RequestWithUser, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token) {
    blacklistToken(token);
  }
  
  // Clear any session cookies
  res.clearCookie('sessionId', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });
  
  next();
};

/**
 * Rate limiting for authentication endpoints
 */
export const authRateLimit = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    error: 'Too Many Requests',
    message: 'Too many authentication attempts, please try again later',
    statusCode: 429,
    timestamp: new Date().toISOString(),
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Custom key generator for better tracking
  keyGenerator: (req: Request) => {
    return `auth:${req.ip}:${req.body?.email || 'unknown'}`;
  },
  // Custom handler for rate limit exceeded
  handler: (req: Request, res: Response) => {
    logger.warn('Authentication rate limit exceeded', {
      ip: req.ip,
      email: req.body?.email,
      userAgent: req.get('User-Agent'),
    });
    
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Too many authentication attempts, please try again later',
      statusCode: 429,
      timestamp: new Date().toISOString(),
    });
  },
};

/**
 * Password strength validation
 */
export const validatePasswordStrength = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (password.length < 12) {
    errors.push('Password must be at least 12 characters long');
  }
  
  if (password.length > 128) {
    errors.push('Password is too long (maximum 128 characters)');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[@$!%*?&]/.test(password)) {
    errors.push('Password must contain at least one special character (@$!%*?&)');
  }
  
  // Check for common passwords
  const commonPasswords = [
    'password', '123456', 'password123', 'admin', 'qwerty',
    'letmein', 'welcome', 'monkey', 'dragon', 'master'
  ];
  
  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push('Password is too common, please choose a more secure password');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Account lockout after failed attempts
 */
const failedAttempts = new Map<string, { count: number; lastAttempt: number; lockedUntil?: number }>();

export const checkAccountLockout = (email: string): { isLocked: boolean; remainingTime?: number } => {
  const attempts = failedAttempts.get(email);
  
  if (!attempts) {
    return { isLocked: false };
  }
  
  const now = Date.now();
  const lockoutDuration = 15 * 60 * 1000; // 15 minutes
  
  if (attempts.lockedUntil && now < attempts.lockedUntil) {
    return {
      isLocked: true,
      remainingTime: Math.ceil((attempts.lockedUntil - now) / 1000),
    };
  }
  
  // Reset if lockout period has passed
  if (attempts.lockedUntil && now >= attempts.lockedUntil) {
    failedAttempts.delete(email);
    return { isLocked: false };
  }
  
  return { isLocked: false };
};

export const recordFailedAttempt = (email: string): void => {
  const attempts = failedAttempts.get(email) || { count: 0, lastAttempt: 0 };
  const now = Date.now();
  
  // Reset count if last attempt was more than 1 hour ago
  if (now - attempts.lastAttempt > 60 * 60 * 1000) {
    attempts.count = 0;
  }
  
  attempts.count++;
  attempts.lastAttempt = now;
  
  // Lock account after 5 failed attempts
  if (attempts.count >= 5) {
    attempts.lockedUntil = now + (15 * 60 * 1000); // 15 minutes
    logger.warn('Account locked due to failed attempts', {
      email,
      attempts: attempts.count,
      lockedUntil: new Date(attempts.lockedUntil).toISOString(),
    });
  }
  
  failedAttempts.set(email, attempts);
};

export const clearFailedAttempts = (email: string): void => {
  failedAttempts.delete(email);
};
