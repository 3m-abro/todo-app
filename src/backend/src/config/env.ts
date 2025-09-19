import dotenv from 'dotenv';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { URL } from 'url';
// Logger import disabled to avoid circular dependency

dotenv.config();

const SECRETS_FILE = path.join(__dirname, '../../.secrets');

// Load or generate persistent secrets
const loadOrGenerateSecrets = () => {
  try {
    if (fs.existsSync(SECRETS_FILE)) {
      const secrets = JSON.parse(fs.readFileSync(SECRETS_FILE, 'utf8'));
      return {
        accessSecret: secrets.accessSecret,
        refreshSecret: secrets.refreshSecret,
      };
    }
  } catch (error) {
    console.warn('Failed to load secrets file:', error); // Temporarily using console.warn
  }

  // Generate new secrets
  const accessSecret = crypto.randomBytes(64).toString('hex');
  const refreshSecret = crypto.randomBytes(64).toString('hex');
  
  // Save secrets to file
  try {
    fs.writeFileSync(SECRETS_FILE, JSON.stringify({
      accessSecret,
      refreshSecret,
    }, null, 2));
        console.log('✅ Generated new JWT secrets'); // Temporarily using console.log
  } catch (error) {
    console.error('Failed to save secrets file:', error); // Temporarily using console.error
  }

  return { accessSecret, refreshSecret };
};

// Validate database URL
const validateDatabaseUrl = (url: string): string => {
  try {
    // Handle SQLite file URLs specially
    if (url.startsWith('file:')) {
      // For SQLite, just validate it's a file path
      const filePath = url.replace('file:', '');
      if (!filePath || filePath.length === 0) {
        throw new Error('Invalid SQLite file path');
      }
      return url;
    }

    // For other database types, parse as URL
    const parsedUrl = new URL(url);
    
    // Only allow specific database protocols
    const allowedProtocols = ['postgresql:', 'postgres:', 'mysql:'];
    if (!allowedProtocols.includes(parsedUrl.protocol)) {
      throw new Error(`Unsupported database protocol: ${parsedUrl.protocol}`);
    }

    // Validate hostname for remote databases
    if (parsedUrl.hostname) {
      // Block localhost in production
      if (process.env.NODE_ENV === 'production' && 
          (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1')) {
        throw new Error('Localhost database not allowed in production');
      }
    }

    return url;
  } catch (error) {
    throw new Error(`Invalid database URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

const secrets = loadOrGenerateSecrets();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: validateDatabaseUrl(process.env.DATABASE_URL || 'file:./dev.db'),
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || secrets.accessSecret,
    refreshSecret: process.env.JWT_REFRESH_SECRET || secrets.refreshSecret,
    accessExpiresIn: '15m',
    refreshExpiresIn: '7d',
  },
  cors: {
    origin: process.env.NODE_ENV === 'development' 
      ? true // Allow all origins in development
      : (process.env.FRONTEND_URL || ['http://localhost:3000', 'http://localhost:3002']),
    credentials: true,
  },
  rateLimit: {
    // Development: No rate limiting (very high limits), Production: 1000 requests per 15 minutes
    windowMs: process.env.NODE_ENV === 'development' 
      ? parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10) // 60 seconds for dev
      : parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes for prod
    max: process.env.NODE_ENV === 'development'
      ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '10000', 10) // 10000 requests for dev (effectively no limit)
      : parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000', 10), // 1000 requests for prod
  },
  security: {
    bcryptRounds: 12,
    maxLoginAttempts: 5,
    lockoutDuration: 15 * 60 * 1000, // 15 minutes
    sessionTimeout: 30 * 60 * 1000, // 30 minutes
  },
} as const;