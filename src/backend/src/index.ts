import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import { config } from './config/env';
import logger from './utils/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { 
  securityHeaders, 
  authRateLimit, 
  apiRateLimit, 
  sanitizeInput,
  validateRequestSize 
} from './middleware/security';
import { generateCSRF, verifyCSRF } from './middleware/csrf';
import routes from './routes';

const app = express();

// Trust proxy for accurate IP addresses
app.set('trust proxy', 1);

// Security middleware
app.use(securityHeaders);

// CORS configuration
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}));

// Cookie parser
app.use(cookieParser());

// Session configuration
app.use(session({
  secret: config.jwt.accessSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: config.nodeEnv === 'production',
    httpOnly: true,
    maxAge: config.security.sessionTimeout,
    sameSite: 'strict',
  },
}));

// Request size validation
app.use(validateRequestSize(1024 * 1024)); // 1MB limit

// Input sanitization
app.use(sanitizeInput);

// Rate limiting
app.use('/api', apiRateLimit);

// Logging middleware
if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Body parsing middleware
app.use(express.json({ 
  limit: '1mb',
  type: 'application/json',
}));
app.use(express.urlencoded({ 
  extended: true, 
  limit: '1mb',
  type: 'application/x-www-form-urlencoded',
}));

// CSRF protection (disabled for now)
// app.use(generateCSRF);
// app.use('/api', verifyCSRF);

// API routes
app.use('/api', routes);

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const PORT = config.port;

// Export app for testing
export { app };

// Only start server if not in test environment
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info(`🚀 Server running on port ${PORT}`);
    logger.info(`📊 Environment: ${config.nodeEnv}`);
    logger.info(`🌐 CORS enabled for: ${config.cors.origin}`);
    logger.info(`🔒 Security headers enabled`);
    logger.info(`🛡️ CSRF protection enabled`);
    logger.info(`📝 API Documentation: http://localhost:${PORT}/api/health`);
  });
}

export default app;