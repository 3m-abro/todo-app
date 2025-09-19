// Test setup file for Jest
// Set environment variables BEFORE importing any modules
process.env.NODE_ENV = 'test'
process.env.DATABASE_URL = 'postgresql://todoapp:secure_password@localhost:5432/todoapp_test'
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-for-jwt-token-generation-and-validation'
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-jwt-token-generation-and-validation'
process.env.REDIS_URL = 'redis://localhost:6380'
process.env.PORT = '3001'

// Force reload of environment variables
delete require.cache[require.resolve('../config/env')]

// Now import config after setting environment variables
import { config } from '../config/env'

// Verify JWT secrets are loaded correctly
console.log('Test JWT Access Secret:', config.jwt.accessSecret)
console.log('Test JWT Refresh Secret:', config.jwt.refreshSecret)

// Increase timeout for database operations
jest.setTimeout(10000)

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}
