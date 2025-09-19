import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Test database setup
const TEST_DATABASE_URL = 'file:./test.db';

beforeAll(async () => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.JWT_ACCESS_SECRET = 'test-access-secret';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
  process.env.FRONTEND_URL = 'http://localhost:3000';
  process.env.RATE_LIMIT_WINDOW_MS = '900000';
  process.env.RATE_LIMIT_MAX_REQUESTS = '100';

  // Generate Prisma client
  try {
    await execAsync('npx prisma generate');
    console.log('✅ Prisma client generated');
  } catch (error) {
    console.error('❌ Failed to generate Prisma client:', error);
  }

  // Run database migrations
  try {
    await execAsync('npx prisma migrate deploy');
    console.log('✅ Database migrations applied');
  } catch (error) {
    console.error('❌ Failed to run database migrations:', error);
  }
});

afterAll(async () => {
  // Clean up test database
  try {
    await execAsync('rm -f test.db');
    console.log('✅ Test database cleaned up');
  } catch (error) {
    console.error('❌ Failed to clean up test database:', error);
  }
});

beforeEach(async () => {
  // Reset database state before each test
  try {
    await execAsync('npx prisma db push --force-reset');
    console.log('✅ Database reset for test');
  } catch (error) {
    console.error('❌ Failed to reset database:', error);
  }
});

afterEach(async () => {
  // Clean up after each test
  // This could include clearing caches, resetting mocks, etc.
});
