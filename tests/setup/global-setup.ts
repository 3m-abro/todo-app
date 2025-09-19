import { chromium, FullConfig } from '@playwright/test';

async function globalSetup(config: FullConfig) {
  console.log('🚀 Starting global test setup...');

  // Start browser for setup
  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    // Wait for frontend to be ready
    console.log('⏳ Waiting for frontend to be ready...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    console.log('✅ Frontend is ready');

    // Wait for backend to be ready
    console.log('⏳ Waiting for backend to be ready...');
    await page.goto('http://localhost:3001/api/health', { waitUntil: 'networkidle' });
    console.log('✅ Backend is ready');

    // Create test user if it doesn't exist
    console.log('👤 Setting up test user...');
    try {
      await page.goto('http://localhost:3000/register');
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'Password123!');
      await page.fill('input[placeholder*="Confirm"]', 'Password123!');
      await page.click('button[type="submit"]');
      
      // Wait for registration to complete
      await page.waitForURL('http://localhost:3000/');
      console.log('✅ Test user created');
    } catch (error) {
      console.log('ℹ️ Test user may already exist, continuing...');
    }

  } catch (error) {
    console.error('❌ Global setup failed:', error);
    throw error;
  } finally {
    await browser.close();
  }

  console.log('✅ Global test setup completed');
}

export default globalSetup;
