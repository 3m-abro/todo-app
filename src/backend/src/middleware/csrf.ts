import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

// CSRF token storage (in production, use Redis or database)
const csrfTokens = new Map<string, { token: string; expires: number }>();

// CSRF token configuration
const CSRF_CONFIG = {
  TOKEN_LENGTH: 32,
  EXPIRY_TIME: 60 * 60 * 1000, // 1 hour
  HEADER_NAME: 'x-csrf-token',
  COOKIE_NAME: 'csrf-token',
} as const;

/**
 * Generate a secure CSRF token
 */
const generateCSRFToken = (): string => {
  return crypto.randomBytes(CSRF_CONFIG.TOKEN_LENGTH).toString('hex');
};

/**
 * Generate CSRF token and set cookie
 */
export const generateCSRF = (req: Request, res: Response, next: NextFunction) => {
  const sessionId = req.ip || 'anonymous';
  const token = generateCSRFToken();
  const expires = Date.now() + CSRF_CONFIG.EXPIRY_TIME;

  // Store token
  csrfTokens.set(sessionId, { token, expires });

  // Set cookie
  res.cookie(CSRF_CONFIG.COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: CSRF_CONFIG.EXPIRY_TIME,
  });

  // Add token to response headers for SPA
  res.setHeader(CSRF_CONFIG.HEADER_NAME, token);

  next();
};

/**
 * Verify CSRF token
 */
export const verifyCSRF = (req: Request, res: Response, next: NextFunction) => {
  // Skip CSRF for GET, HEAD, OPTIONS requests
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const sessionId = req.ip || 'anonymous';
  const tokenFromHeader = req.headers['x-csrf-token'] as string;
  const tokenFromCookie = req.cookies['csrf-token'];

  // Check if token exists in storage
  const storedToken = csrfTokens.get(sessionId);
  if (!storedToken) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'CSRF token not found',
      statusCode: 403,
      timestamp: new Date().toISOString(),
    });
  }

  // Check if token has expired
  if (Date.now() > storedToken.expires) {
    csrfTokens.delete(sessionId);
    return res.status(403).json({
      error: 'Forbidden',
      message: 'CSRF token has expired',
      statusCode: 403,
      timestamp: new Date().toISOString(),
    });
  }

  // Verify token matches
  const providedToken = tokenFromHeader || tokenFromCookie;
  if (!providedToken || providedToken !== storedToken.token) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid CSRF token',
      statusCode: 403,
      timestamp: new Date().toISOString(),
    });
  }

  next();
};

/**
 * Clean up expired tokens (call this periodically)
 */
export const cleanupExpiredTokens = (): void => {
  const now = Date.now();
  for (const [sessionId, tokenData] of csrfTokens.entries()) {
    if (now > tokenData.expires) {
      csrfTokens.delete(sessionId);
    }
  }
};

// Clean up expired tokens every hour
setInterval(cleanupExpiredTokens, 60 * 60 * 1000);
