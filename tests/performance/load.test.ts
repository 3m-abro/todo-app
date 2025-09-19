import { test, expect } from '@playwright/test';

test.describe('Performance Tests', () => {
  test('should load dashboard within 3 seconds', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('http://localhost:3000');
    await page.click('text=Sign in here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h1')).toContainText('My Tasks');
    
    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(3000);
  });

  test('should handle large number of tasks efficiently', async ({ page }) => {
    // Login first
    await page.goto('http://localhost:3000');
    await page.click('text=Sign in here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h1')).toContainText('My Tasks');

    // Create multiple tasks
    const taskCount = 50;
    const startTime = Date.now();

    for (let i = 0; i < taskCount; i++) {
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', `Task ${i + 1}`);
      await page.fill('textarea[placeholder*="Enter task description"]', `Description for task ${i + 1}`);
      await page.click('button[type="submit"]');
      
      // Wait for task to appear
      await expect(page.locator(`text=Task ${i + 1}`)).toBeVisible();
    }

    const creationTime = Date.now() - startTime;
    expect(creationTime).toBeLessThan(30000); // Should create 50 tasks in under 30 seconds

    // Test filtering performance
    const filterStartTime = Date.now();
    await page.selectOption('select', 'false');
    const filterTime = Date.now() - filterStartTime;
    expect(filterTime).toBeLessThan(1000); // Filtering should be fast

    // Test search performance
    const searchStartTime = Date.now();
    await page.fill('input[placeholder*="Search tasks"]', 'Task 1');
    const searchTime = Date.now() - searchStartTime;
    expect(searchTime).toBeLessThan(1000); // Searching should be fast
  });

  test('should have good Core Web Vitals', async ({ page }) => {
    // Navigate to the page
    await page.goto('http://localhost:3000');
    
    // Measure LCP (Largest Contentful Paint)
    const lcp = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          resolve(lastEntry.startTime);
        }).observe({ entryTypes: ['largest-contentful-paint'] });
      });
    });

    expect(lcp).toBeLessThan(2500); // LCP should be under 2.5s

    // Measure FID (First Input Delay) - simulated
    const fid = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const firstEntry = entries[0];
          resolve(firstEntry.processingStart - firstEntry.startTime);
        }).observe({ entryTypes: ['first-input'] });
      });
    });

    expect(fid).toBeLessThan(100); // FID should be under 100ms

    // Measure CLS (Cumulative Layout Shift)
    const cls = await page.evaluate(() => {
      return new Promise((resolve) => {
        let clsValue = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          }
          resolve(clsValue);
        }).observe({ entryTypes: ['layout-shift'] });
      });
    });

    expect(cls).toBeLessThan(0.1); // CLS should be under 0.1
  });

  test('should handle concurrent user interactions', async ({ page }) => {
    // Login first
    await page.goto('http://localhost:3000');
    await page.click('text=Sign in here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h1')).toContainText('My Tasks');

    // Create a task
    await page.click('text=Add Task');
    await page.fill('input[placeholder*="Enter task title"]', 'Concurrent Task');
    await page.click('button[type="submit"]');

    // Simulate rapid interactions
    const startTime = Date.now();
    
    // Rapidly toggle task completion
    for (let i = 0; i < 10; i++) {
      await page.click('input[type="checkbox"]');
      await page.waitForTimeout(50); // Small delay between clicks
    }

    const interactionTime = Date.now() - startTime;
    expect(interactionTime).toBeLessThan(5000); // Should handle rapid interactions efficiently
  });

  test('should maintain performance with large datasets', async ({ page }) => {
    // Login first
    await page.goto('http://localhost:3000');
    await page.click('text=Sign in here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h1')).toContainText('My Tasks');

    // Create many tasks
    const taskCount = 100;
    for (let i = 0; i < taskCount; i++) {
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', `Performance Task ${i + 1}`);
      await page.fill('textarea[placeholder*="Enter task description"]', `Description for performance task ${i + 1}`);
      await page.click('button[type="submit"]');
      
      // Wait for task to appear
      await expect(page.locator(`text=Performance Task ${i + 1}`)).toBeVisible();
    }

    // Test scrolling performance
    const scrollStartTime = Date.now();
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    const scrollTime = Date.now() - scrollStartTime;
    expect(scrollTime).toBeLessThan(1000); // Scrolling should be smooth

    // Test filtering performance with large dataset
    const filterStartTime = Date.now();
    await page.selectOption('select', 'false');
    const filterTime = Date.now() - filterStartTime;
    expect(filterTime).toBeLessThan(2000); // Filtering should be fast even with many tasks

    // Test search performance with large dataset
    const searchStartTime = Date.now();
    await page.fill('input[placeholder*="Search tasks"]', 'Performance');
    const searchTime = Date.now() - searchStartTime;
    expect(searchTime).toBeLessThan(2000); // Searching should be fast even with many tasks
  });

  test('should handle memory efficiently', async ({ page }) => {
    // Login first
    await page.goto('http://localhost:3000');
    await page.click('text=Sign in here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h1')).toContainText('My Tasks');

    // Get initial memory usage
    const initialMemory = await page.evaluate(() => {
      return (performance as any).memory?.usedJSHeapSize || 0;
    });

    // Create and delete many tasks to test memory management
    for (let i = 0; i < 20; i++) {
      // Create task
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', `Memory Task ${i + 1}`);
      await page.click('button[type="submit"]');
      
      // Wait for task to appear
      await expect(page.locator(`text=Memory Task ${i + 1}`)).toBeVisible();

      // Delete task
      await page.click('button[aria-label*="Delete task"]');
      await page.click('text=OK');
      
      // Wait for task to be removed
      await expect(page.locator(`text=Memory Task ${i + 1}`)).not.toBeVisible();
    }

    // Get final memory usage
    const finalMemory = await page.evaluate(() => {
      return (performance as any).memory?.usedJSHeapSize || 0;
    });

    // Memory usage should not increase significantly
    const memoryIncrease = finalMemory - initialMemory;
    expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024); // Less than 10MB increase
  });
});
