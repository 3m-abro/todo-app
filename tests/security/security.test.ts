import { test, expect } from '@playwright/test';

test.describe('Security Tests', () => {
  test('should prevent XSS attacks', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Try to inject script in task title
    await page.click('text=Sign up here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.fill('input[placeholder*="Confirm"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h1')).toContainText('My Tasks');
    
    // Try to create task with XSS payload
    await page.click('text=Add Task');
    await page.fill('input[placeholder*="Enter task title"]', '<script>alert("xss")</script>');
    await page.fill('textarea[placeholder*="Enter task description"]', 'javascript:alert("xss")');
    await page.click('button[type="submit"]');
    
    // Should not execute script, should show validation error
    await expect(page.locator('text=Title contains invalid characters')).toBeVisible();
  });

  test('should prevent SQL injection attempts', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Login
    await page.click('text=Sign in here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h1')).toContainText('My Tasks');
    
    // Try to inject SQL in task title
    await page.click('text=Add Task');
    await page.fill('input[placeholder*="Enter task title"]', "'; DROP TABLE tasks; --");
    await page.fill('textarea[placeholder*="Enter task description"]', "1' OR '1'='1");
    await page.click('button[type="submit"]');
    
    // Should not execute SQL, should show validation error
    await expect(page.locator('text=Title contains invalid characters')).toBeVisible();
  });

  test('should enforce CSRF protection', async ({ page }) => {
    // Try to make a POST request without CSRF token
    const response = await page.request.post('http://localhost:3001/api/tasks', {
      data: {
        title: 'Test Task',
        description: 'Test Description',
      },
    });
    
    expect(response.status()).toBe(403);
    const responseBody = await response.json();
    expect(responseBody.error).toBe('Forbidden');
    expect(responseBody.message).toBe('CSRF token not found');
  });

  test('should enforce rate limiting', async ({ page }) => {
    // Make multiple requests to trigger rate limiting
    const requests = [];
    for (let i = 0; i < 6; i++) {
      requests.push(
        page.request.post('http://localhost:3001/api/auth/login', {
          data: {
            email: 'test@example.com',
            password: 'Password123!',
          },
        })
      );
    }
    
    const responses = await Promise.all(requests);
    
    // Some requests should be rate limited
    const rateLimitedResponses = responses.filter(r => r.status() === 429);
    expect(rateLimitedResponses.length).toBeGreaterThan(0);
  });

  test('should validate input length limits', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Login
    await page.click('text=Sign in here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('h1')).toContainText('My Tasks');
    
    // Try to create task with extremely long title
    await page.click('text=Add Task');
    await page.fill('input[placeholder*="Enter task title"]', 'a'.repeat(300)); // Exceeds 255 char limit
    await page.click('button[type="submit"]');
    
    // Should show validation error
    await expect(page.locator('text=Title cannot exceed 255 characters')).toBeVisible();
  });

  test('should validate email format', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Try to register with invalid email
    await page.click('text=Sign up here');
    await page.fill('input[type="email"]', 'invalid-email');
    await page.fill('input[type="password"]', 'Password123!');
    await page.fill('input[placeholder*="Confirm"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    // Should show validation error
    await expect(page.locator('text=Please provide a valid email address')).toBeVisible();
  });

  test('should enforce strong password requirements', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Try to register with weak password
    await page.click('text=Sign up here');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'weak');
    await page.fill('input[placeholder*="Confirm"]', 'weak');
    await page.click('button[type="submit"]');
    
    // Should show validation error
    await expect(page.locator('text=Password must contain')).toBeVisible();
  });

  test('should prevent access to protected routes without authentication', async ({ page }) => {
    // Try to access dashboard without login
    await page.goto('http://localhost:3000/');
    
    // Should redirect to login page
    await expect(page).toHaveURL('/login');
  });

  test('should handle malformed JSON gracefully', async ({ page }) => {
    // Try to send malformed JSON
    const response = await page.request.post('http://localhost:3001/api/tasks', {
      data: 'invalid json',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    expect(response.status()).toBe(400);
  });

  test('should prevent directory traversal attacks', async ({ page }) => {
    // Try to access files outside the application
    const response = await page.request.get('http://localhost:3001/../../../etc/passwd');
    
    expect(response.status()).toBe(404);
  });

  test('should handle large request bodies gracefully', async ({ page }) => {
    // Try to send oversized request
    const largeData = {
      title: 'a'.repeat(1024 * 1024), // 1MB string
    };
    
    const response = await page.request.post('http://localhost:3001/api/tasks', {
      data: largeData,
    });
    
    expect(response.status()).toBe(413); // Payload Too Large
  });

  test('should sanitize error messages', async ({ page }) => {
    // Try to access non-existent endpoint
    const response = await page.request.get('http://localhost:3001/api/nonexistent');
    
    expect(response.status()).toBe(404);
    const responseBody = await response.json();
    
    // Error message should not contain sensitive information
    expect(responseBody.message).not.toContain('stack');
    expect(responseBody.message).not.toContain('error');
  });

  test('should enforce HTTPS in production', async ({ page }) => {
    // This test would need to be run in production environment
    // For now, we'll just verify the security headers are present
    const response = await page.request.get('http://localhost:3001/api/health');
    
    // Check for security headers
    const headers = response.headers();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-xss-protection']).toBe('1; mode=block');
  });

  test('should prevent clickjacking attacks', async ({ page }) => {
    // Check that X-Frame-Options header is set
    const response = await page.request.get('http://localhost:3001/api/health');
    const headers = response.headers();
    
    expect(headers['x-frame-options']).toBe('DENY');
  });

  test('should prevent MIME type sniffing', async ({ page }) => {
    // Check that X-Content-Type-Options header is set
    const response = await page.request.get('http://localhost:3001/api/health');
    const headers = response.headers();
    
    expect(headers['x-content-type-options']).toBe('nosniff');
  });

  test('should handle concurrent requests safely', async ({ page }) => {
    // Make multiple concurrent requests
    const requests = [];
    for (let i = 0; i < 10; i++) {
      requests.push(
        page.request.get('http://localhost:3001/api/health')
      );
    }
    
    const responses = await Promise.all(requests);
    
    // All requests should succeed
    responses.forEach(response => {
      expect(response.status()).toBe(200);
    });
  });
});
