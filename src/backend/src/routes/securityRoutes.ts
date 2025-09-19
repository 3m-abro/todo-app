import { Router } from 'express';
import { authenticateSecureToken } from '../middleware/secureAuth';
import { getSecurityEvents, getSecurityStats, isIPBlocked } from '../middleware/securityMonitoring';
import { securityConfig } from '../config/security';
import logger from '../utils/logger';

const router = Router();

// Apply authentication to all security routes
router.use(authenticateSecureToken);

/**
 * Get security events (admin only)
 */
router.get('/events', (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    const events = getSecurityEvents(limit);
    
    res.json({
      success: true,
      data: {
        events,
        total: events.length,
      },
    });
  } catch (error) {
    logger.error('Failed to get security events:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get security events',
    });
  }
});

/**
 * Get security statistics
 */
router.get('/stats', (req, res) => {
  try {
    const stats = getSecurityStats();
    
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    logger.error('Failed to get security stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get security statistics',
    });
  }
});

/**
 * Check if IP is blocked
 */
router.get('/ip-status/:ip', (req, res) => {
  try {
    const { ip } = req.params;
    const isBlocked = isIPBlocked(ip);
    
    res.json({
      success: true,
      data: {
        ip,
        isBlocked,
      },
    });
  } catch (error) {
    logger.error('Failed to check IP status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check IP status',
    });
  }
});

/**
 * Get security configuration (non-sensitive parts)
 */
router.get('/config', (req, res) => {
  try {
    const publicConfig = {
      password: {
        minLength: securityConfig.password.minLength,
        maxLength: securityConfig.password.maxLength,
        requireUppercase: securityConfig.password.requireUppercase,
        requireLowercase: securityConfig.password.requireLowercase,
        requireNumbers: securityConfig.password.requireNumbers,
        requireSpecialChars: securityConfig.password.requireSpecialChars,
        specialChars: securityConfig.password.specialChars,
        lockoutAttempts: securityConfig.password.lockoutAttempts,
        lockoutDuration: securityConfig.password.lockoutDuration,
      },
      rateLimits: {
        auth: securityConfig.rateLimits.auth,
        api: securityConfig.rateLimits.api,
        passwordReset: securityConfig.rateLimits.passwordReset,
      },
      fileUpload: {
        maxSize: securityConfig.fileUpload.maxSize,
        allowedTypes: securityConfig.fileUpload.allowedTypes,
        allowedExtensions: securityConfig.fileUpload.allowedExtensions,
      },
      input: {
        maxStringLength: securityConfig.input.maxStringLength,
        maxArrayLength: securityConfig.input.maxArrayLength,
        maxObjectKeys: securityConfig.input.maxObjectKeys,
        maxDepth: securityConfig.input.maxDepth,
      },
    };
    
    res.json({
      success: true,
      data: publicConfig,
    });
  } catch (error) {
    logger.error('Failed to get security config:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get security configuration',
    });
  }
});

/**
 * Health check for security monitoring
 */
router.get('/health', (req, res) => {
  try {
    const stats = getSecurityStats();
    const isHealthy = stats.eventsLast24Hours < 1000; // Arbitrary threshold
    
    res.json({
      success: true,
      data: {
        status: isHealthy ? 'healthy' : 'degraded',
        eventsLast24Hours: stats.eventsLast24Hours,
        blockedIPs: stats.blockedIPs.length,
        monitoring: {
          enabled: securityConfig.monitoring.enableSecurityMetrics,
          alerting: securityConfig.monitoring.alertOnFailedAttempts,
        },
      },
    });
  } catch (error) {
    logger.error('Security health check failed:', error);
    res.status(500).json({
      success: false,
      message: 'Security health check failed',
    });
  }
});

export default router;
