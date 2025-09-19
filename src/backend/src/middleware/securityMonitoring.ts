import { Request, Response, NextFunction } from 'express';
import { securityConfig } from '../config/security';
import logger from '../utils/logger';

// Security event tracking
interface SecurityEvent {
  id: string;
  type: 'auth_failure' | 'rate_limit' | 'suspicious_activity' | 'file_upload' | 'csrf_violation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
  ip: string;
  userAgent: string;
  userId?: number;
  details: Record<string, any>;
  resolved: boolean;
}

// In-memory storage for security events (in production, use Redis or database)
const securityEvents: SecurityEvent[] = [];
const failedAttempts = new Map<string, { count: number; lastAttempt: Date; locked: boolean }>();

/**
 * Security monitoring middleware
 */
export const securityMonitoring = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const userAgent = req.get('User-Agent') || 'unknown';

  // Log security event
  const logSecurityEvent = (type: SecurityEvent['type'], severity: SecurityEvent['severity'], details: Record<string, any>) => {
    const event: SecurityEvent = {
      id: generateEventId(),
      type,
      severity,
      timestamp: new Date(),
      ip,
      userAgent,
      userId: (req as any).user?.id,
      details,
      resolved: false,
    };

    securityEvents.push(event);
    
    // Keep only last 1000 events
    if (securityEvents.length > 1000) {
      securityEvents.shift();
    }

  // Log the event
  logger.warn('Security event detected', {
    eventId: event.id,
    type: event.type,
    severity: event.severity,
    ip: event.ip,
    userAgent: event.userAgent,
    userId: event.userId || undefined,
    details: event.details,
  });

    // Check if we need to alert
    checkForAlerts(event);
  };

  // Monitor for suspicious patterns
  const originalSend = res.send;
  res.send = function(body) {
    const duration = Date.now() - startTime;
    
    // Log slow requests
    if (duration > 5000) {
      logSecurityEvent('suspicious_activity', 'medium', {
        reason: 'slow_request',
        duration,
        url: req.url,
        method: req.method,
      });
    }

    // Log error responses
    if (res.statusCode >= 400) {
      logSecurityEvent('suspicious_activity', 'medium', {
        reason: 'error_response',
        statusCode: res.statusCode,
        url: req.url,
        method: req.method,
      });
    }

    return originalSend.call(this, body);
  };

  next();
};

/**
 * Track failed authentication attempts
 */
export const trackFailedAuth = (email: string, ip: string, reason: string) => {
  const key = `${ip}:${email}`;
  const attempts = failedAttempts.get(key) || { count: 0, lastAttempt: new Date(), locked: false };
  
  attempts.count++;
  attempts.lastAttempt = new Date();

  // Lock account after too many attempts
  if (attempts.count >= securityConfig.password.lockoutAttempts) {
    attempts.locked = true;
    
    // Log critical security event
    logger.error('Account locked due to failed attempts', {
      email,
      ip,
      attempts: attempts.count,
      reason,
    });
  }

  failedAttempts.set(key, attempts);

  // Log the failed attempt
  logger.warn('Authentication failure', {
    email,
    ip,
    attempts: attempts.count,
    reason,
    locked: attempts.locked,
  });
};

/**
 * Track rate limit violations
 */
export const trackRateLimitViolation = (ip: string, endpoint: string, limit: number) => {
  logger.warn('Rate limit violation', {
    ip,
    endpoint,
    limit,
    userAgent: 'unknown', // Would need to pass this from the rate limiter
  });
};

/**
 * Track suspicious file uploads
 */
export const trackSuspiciousFileUpload = (ip: string, file: any, reason: string) => {
  logger.warn('Suspicious file upload attempt', {
    ip,
    fileName: file.originalname,
    fileSize: file.size,
    mimeType: file.mimetype,
    reason,
  });
};

/**
 * Track CSRF violations
 */
export const trackCSRFViolation = (ip: string, endpoint: string) => {
  logger.warn('CSRF violation attempt', {
    ip,
    endpoint,
    userAgent: 'unknown', // Would need to pass this
  });
};

/**
 * Check if IP is blocked
 */
export const isIPBlocked = (ip: string): boolean => {
  const attempts = Array.from(failedAttempts.entries())
    .filter(([key, data]) => key.startsWith(ip) && data.locked);
  
  return attempts.length > 0;
};

/**
 * Get security events for monitoring
 */
export const getSecurityEvents = (limit: number = 100): SecurityEvent[] => {
  return securityEvents
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, limit);
};

/**
 * Get security statistics
 */
export const getSecurityStats = () => {
  const now = new Date();
  const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  
  const recentEvents = securityEvents.filter(event => event.timestamp >= last24Hours);
  
  const stats = {
    totalEvents: securityEvents.length,
    eventsLast24Hours: recentEvents.length,
    eventsByType: {} as Record<string, number>,
    eventsBySeverity: {} as Record<string, number>,
    blockedIPs: Array.from(failedAttempts.entries())
      .filter(([key, data]) => data.locked)
      .map(([key]) => key.split(':')[0]),
    topIPs: getTopIPs(recentEvents),
  };

  // Count events by type and severity
  recentEvents.forEach(event => {
    stats.eventsByType[event.type] = (stats.eventsByType[event.type] || 0) + 1;
    stats.eventsBySeverity[event.severity] = (stats.eventsBySeverity[event.severity] || 0) + 1;
  });

  return stats;
};

/**
 * Check for security alerts
 */
const checkForAlerts = (event: SecurityEvent) => {
  const { monitoring } = securityConfig;
  
  if (!monitoring.enableSecurityMetrics) {
    return;
  }

  // Check for critical events
  if (event.severity === 'critical') {
    sendSecurityAlert('Critical security event detected', event);
  }

  // Check for high severity events
  if (event.severity === 'high') {
    const recentHighEvents = securityEvents
      .filter(e => e.severity === 'high' && e.timestamp >= new Date(Date.now() - 60 * 60 * 1000))
      .length;
    
    if (recentHighEvents >= 5) {
      sendSecurityAlert('Multiple high severity events detected', event);
    }
  }

  // Check for failed attempts
  if (event.type === 'auth_failure') {
    const recentFailures = securityEvents
      .filter(e => e.type === 'auth_failure' && e.timestamp >= new Date(Date.now() - 60 * 60 * 1000))
      .length;
    
    if (recentFailures >= monitoring.maxFailedAttemptsBeforeAlert) {
      sendSecurityAlert('High number of failed authentication attempts', event);
    }
  }
};

/**
 * Send security alert
 */
const sendSecurityAlert = (message: string, event: SecurityEvent) => {
  const alert = {
    message,
    eventId: event.id,
    type: event.type,
    severity: event.severity,
    timestamp: event.timestamp,
    ip: event.ip,
    userAgent: event.userAgent,
    userId: event.userId,
    details: event.details,
  };

  logger.error('SECURITY ALERT', alert);

  // In production, send email or notification
  if (securityConfig.monitoring.alertEmail) {
    // TODO: Implement email sending
    console.log('Security alert email would be sent to:', securityConfig.monitoring.alertEmail);
  }
};

/**
 * Get top IPs by event count
 */
const getTopIPs = (events: SecurityEvent[]): Array<{ ip: string; count: number }> => {
  const ipCounts = new Map<string, number>();
  
  events.forEach(event => {
    const count = ipCounts.get(event.ip) || 0;
    ipCounts.set(event.ip, count + 1);
  });

  return Array.from(ipCounts.entries())
    .map(([ip, count]) => ({ ip, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
};

/**
 * Generate unique event ID
 */
const generateEventId = (): string => {
  return `sec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Clean up old security events
 */
export const cleanupSecurityEvents = () => {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
  
  // Remove old events
  const initialLength = securityEvents.length;
  for (let i = securityEvents.length - 1; i >= 0; i--) {
    const event = securityEvents[i];
    if (event && event.timestamp && event.timestamp < cutoff) {
      securityEvents.splice(i, 1);
    }
  }
  
  const removed = initialLength - securityEvents.length;
  if (removed > 0) {
    logger.info(`Cleaned up ${removed} old security events`);
  }
};

// Clean up old events every hour
setInterval(cleanupSecurityEvents, 60 * 60 * 1000);
