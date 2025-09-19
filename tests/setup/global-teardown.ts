import { FullConfig } from '@playwright/test';

async function globalTeardown(config: FullConfig) {
  console.log('🧹 Starting global test teardown...');

  try {
    // Clean up test data
    console.log('🗑️ Cleaning up test data...');
    
    // Here you could add cleanup logic like:
    // - Deleting test users
    // - Clearing test database
    // - Removing test files
    // - etc.

    console.log('✅ Global test teardown completed');
  } catch (error) {
    console.error('❌ Global teardown failed:', error);
    // Don't throw error in teardown to avoid masking test failures
  }
}

export default globalTeardown;
