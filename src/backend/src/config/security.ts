import { config } from './env';

/**
 * Security configuration for the application
 */
export const securityConfig = {
  // JWT Configuration
  jwt: {
    algorithm: 'HS256' as const,
    issuer: 'todo-app',
    audience: 'todo-app-users',
    accessTokenExpiry: '15m',
    refreshTokenExpiry: '7d',
    // In production, these should be from environment variables
    accessSecret: config.jwt.accessSecret,
    refreshSecret: config.jwt.refreshSecret,
  },

  // Password Policy
  password: {
    minLength: 12,
    maxLength: 128,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    specialChars: '@$!%*?&',
    maxHistory: 5, // Remember last 5 passwords
    lockoutAttempts: 5,
    lockoutDuration: 15 * 60 * 1000, // 15 minutes
  },

  // Rate Limiting
  rateLimits: {
    auth: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // 5 attempts per window
    },
    api: {
      windowMs: config.rateLimit.windowMs,
      max: config.rateLimit.max,
    },
    passwordReset: {
      windowMs: 60 * 60 * 1000, // 1 hour
      max: 3, // 3 attempts per hour
    },
  },

  // CORS Configuration
  cors: {
    origin: config.cors.origin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'X-CSRF-Token',
    ],
  },

  // Security Headers
  headers: {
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
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: {
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true,
    },
    xFrameOptions: 'DENY',
    xContentTypeOptions: 'nosniff',
    referrerPolicy: 'strict-origin-when-cross-origin',
    permissionsPolicy: {
      camera: [],
      microphone: [],
      geolocation: [],
      payment: [],
    },
  },

  // File Upload Security
  fileUpload: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf', '.txt', '.doc', '.docx'],
    scanForMalware: true,
    quarantinePath: '/tmp/quarantine',
  },

  // Session Security
  session: {
    name: 'todo-session',
    secret: config.jwt.accessSecret, // In production, use separate session secret
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: config.nodeEnv === 'production',
      httpOnly: true,
      maxAge: 30 * 60 * 1000, // 30 minutes
      sameSite: 'strict' as const,
    },
    rolling: true, // Reset expiration on activity
  },

  // CSRF Protection
  csrf: {
    tokenLength: 32,
    expiryTime: 60 * 60 * 1000, // 1 hour
    headerName: 'x-csrf-token',
    cookieName: 'csrf-token',
    ignoreMethods: ['GET', 'HEAD', 'OPTIONS'],
  },

  // Input Validation
  input: {
    maxStringLength: 10000,
    maxArrayLength: 1000,
    maxObjectKeys: 100,
    maxDepth: 5,
    sanitizeHtml: true,
    allowedHtmlTags: ['b', 'i', 'em', 'strong', 'p', 'br'],
  },

  // Logging Security
  logging: {
    logAuthAttempts: true,
    logFailedAttempts: true,
    logTokenUsage: false, // Don't log actual tokens
    logSensitiveData: false,
    sanitizeLogs: true,
  },

  // Database Security
  database: {
    useSSL: config.nodeEnv === 'production',
    connectionTimeout: 30000,
    queryTimeout: 10000,
    maxConnections: 10,
    enableQueryLogging: config.nodeEnv === 'development',
  },

  // API Security
  api: {
    version: 'v1',
    enableVersioning: true,
    enableDeprecationWarnings: true,
    maxRequestSize: 1024 * 1024, // 1MB
    enableRequestLogging: true,
    enableResponseLogging: false,
  },

  // Monitoring and Alerting
  monitoring: {
    enableSecurityMetrics: true,
    alertOnFailedAttempts: true,
    alertOnSuspiciousActivity: true,
    maxFailedAttemptsBeforeAlert: 10,
    alertEmail: process.env.SECURITY_ALERT_EMAIL || 'security@todo-app.com',
  },

  // Encryption
  encryption: {
    algorithm: 'aes-256-gcm',
    keyLength: 32,
    ivLength: 16,
    tagLength: 16,
  },

  // Backup Security
  backup: {
    encryptBackups: true,
    backupRetentionDays: 30,
    backupLocation: '/secure/backups',
    enableBackupVerification: true,
  },
} as const;

/**
 * Security validation functions
 */
export const securityValidators = {
  /**
   * Validate password strength
   */
  validatePassword: (password: string): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    const { password: policy } = securityConfig;

    if (password.length < policy.minLength) {
      errors.push(`Password must be at least ${policy.minLength} characters long`);
    }

    if (password.length > policy.maxLength) {
      errors.push(`Password must be no more than ${policy.maxLength} characters long`);
    }

    if (policy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (policy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (policy.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (policy.requireSpecialChars && !new RegExp(`[${policy.specialChars}]`).test(password)) {
      errors.push(`Password must contain at least one special character (${policy.specialChars})`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  /**
   * Validate email format
   */
  validateEmail: (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return emailRegex.test(email) && email.length <= 254;
  },

  /**
   * Validate file upload
   */
  validateFileUpload: (file: { size: number; mimetype: string; originalname: string }): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    const { fileUpload } = securityConfig;

    if (file.size > fileUpload.maxSize) {
      errors.push(`File size exceeds maximum allowed size of ${fileUpload.maxSize} bytes`);
    }

    if (!fileUpload.allowedTypes.includes(file.mimetype as any)) {
      errors.push(`File type ${file.mimetype} is not allowed`);
    }

    const extension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    if (!fileUpload.allowedExtensions.includes(extension as any)) {
      errors.push(`File extension ${extension} is not allowed`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  /**
   * Validate input length
   */
  validateInputLength: (input: string, fieldName: string): { isValid: boolean; error?: string } => {
    const { input: inputConfig } = securityConfig;

    if (input.length > inputConfig.maxStringLength) {
      return {
        isValid: false,
        error: `${fieldName} exceeds maximum length of ${inputConfig.maxStringLength} characters`,
      };
    }

    return { isValid: true };
  },
};

/**
 * Security utility functions
 */
export const securityUtils = {
  /**
   * Generate secure random string
   */
  generateSecureRandom: (length: number = 32): string => {
    const crypto = require('crypto');
    return crypto.randomBytes(length).toString('hex');
  },

  /**
   * Hash sensitive data for logging
   */
  hashForLogging: (data: string): string => {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(data).digest('hex').substring(0, 8);
  },

  /**
   * Check if IP is in whitelist
   */
  isIPWhitelisted: (ip: string, whitelist: string[]): boolean => {
    return whitelist.some(allowedIP => {
      if (allowedIP.includes('/')) {
        // CIDR notation
        const parts = allowedIP.split('/');
        const network = parts[0];
        const prefixLength = parts[1];
        if (!network) return false;
        const ipNum = ipToNumber(ip);
        const networkNum = ipToNumber(network);
        const mask = (0xffffffff << (32 - parseInt(prefixLength || '32', 10))) >>> 0;
        return (ipNum & mask) === (networkNum & mask);
      }
      return ip === allowedIP;
    });
  },

  /**
   * Sanitize user input
   */
  sanitizeInput: (input: string): string => {
    return input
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
  },
};

/**
 * Helper function to convert IP to number
 */
function ipToNumber(ip: string): number {
  return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
}
