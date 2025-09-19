import { test, expect } from '@playwright/test';

test.describe('Todo App E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000');
  });

  test.describe('Authentication Flow', () => {
    test('should register a new user', async ({ page }) => {
      // Navigate to register page
      await page.click('text=Sign up here');
      await expect(page).toHaveURL('/register');

      // Fill registration form
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'Password123!');
      await page.fill('input[placeholder*="Confirm"]', 'Password123!');

      // Submit form
      await page.click('button[type="submit"]');

      // Should redirect to dashboard
      await expect(page).toHaveURL('/');
      await expect(page.locator('h1')).toContainText('My Tasks');
    });

    test('should login with existing user', async ({ page }) => {
      // Navigate to login page
      await page.click('text=Sign in here');
      await expect(page).toHaveURL('/login');

      // Fill login form
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'Password123!');

      // Submit form
      await page.click('button[type="submit"]');

      // Should redirect to dashboard
      await expect(page).toHaveURL('/');
      await expect(page.locator('h1')).toContainText('My Tasks');
    });

    test('should show validation errors for invalid input', async ({ page }) => {
      await page.click('text=Sign up here');
      
      // Try to submit empty form
      await page.click('button[type="submit"]');
      
      // Should show validation errors
      await expect(page.locator('text=Email is required')).toBeVisible();
      await expect(page.locator('text=Password is required')).toBeVisible();
    });

    test('should logout successfully', async ({ page }) => {
      // Login first
      await page.click('text=Sign in here');
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'Password123!');
      await page.click('button[type="submit"]');

      // Wait for dashboard to load
      await expect(page.locator('h1')).toContainText('My Tasks');

      // Logout
      await page.click('text=Logout');

      // Should redirect to login page
      await expect(page).toHaveURL('/login');
    });
  });

  test.describe('Task Management', () => {
    test.beforeEach(async ({ page }) => {
      // Login before each test
      await page.click('text=Sign in here');
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'Password123!');
      await page.click('button[type="submit"]');
      await expect(page.locator('h1')).toContainText('My Tasks');
    });

    test('should create a new task', async ({ page }) => {
      // Click add task button
      await page.click('text=Add Task');

      // Fill task form
      await page.fill('input[placeholder*="Enter task title"]', 'Test Task');
      await page.fill('textarea[placeholder*="Enter task description"]', 'Test Description');
      await page.selectOption('select', 'high');

      // Submit form
      await page.click('button[type="submit"]');

      // Should close modal and show task
      await expect(page.locator('text=Test Task')).toBeVisible();
      await expect(page.locator('text=Test Description')).toBeVisible();
    });

    test('should edit an existing task', async ({ page }) => {
      // Create a task first
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Original Task');
      await page.fill('textarea[placeholder*="Enter task description"]', 'Original Description');
      await page.click('button[type="submit"]');

      // Wait for task to appear
      await expect(page.locator('text=Original Task')).toBeVisible();

      // Click edit button
      await page.click('button[aria-label*="Edit task"]');

      // Update task
      await page.fill('input[placeholder*="Enter task title"]', 'Updated Task');
      await page.fill('textarea[placeholder*="Enter task description"]', 'Updated Description');
      await page.click('button[type="submit"]');

      // Should show updated task
      await expect(page.locator('text=Updated Task')).toBeVisible();
      await expect(page.locator('text=Updated Description')).toBeVisible();
    });

    test('should toggle task completion', async ({ page }) => {
      // Create a task first
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Task to Toggle');
      await page.click('button[type="submit"]');

      // Wait for task to appear
      await expect(page.locator('text=Task to Toggle')).toBeVisible();

      // Click checkbox to toggle completion
      await page.click('input[type="checkbox"]');

      // Task should be marked as completed
      await expect(page.locator('text=Task to Toggle')).toHaveCSS('text-decoration', 'line-through');
    });

    test('should delete a task', async ({ page }) => {
      // Create a task first
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Task to Delete');
      await page.click('button[type="submit"]');

      // Wait for task to appear
      await expect(page.locator('text=Task to Delete')).toBeVisible();

      // Click delete button
      await page.click('button[aria-label*="Delete task"]');

      // Confirm deletion
      await page.click('text=OK');

      // Task should be removed
      await expect(page.locator('text=Task to Delete')).not.toBeVisible();
    });

    test('should filter tasks by completion status', async ({ page }) => {
      // Create completed and pending tasks
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Completed Task');
      await page.click('button[type="submit"]');

      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Pending Task');
      await page.click('button[type="submit"]');

      // Toggle first task to completed
      await page.click('input[type="checkbox"]:first-of-type');

      // Filter by completed tasks
      await page.selectOption('select', 'true');

      // Should only show completed task
      await expect(page.locator('text=Completed Task')).toBeVisible();
      await expect(page.locator('text=Pending Task')).not.toBeVisible();

      // Filter by pending tasks
      await page.selectOption('select', 'false');

      // Should only show pending task
      await expect(page.locator('text=Pending Task')).toBeVisible();
      await expect(page.locator('text=Completed Task')).not.toBeVisible();
    });

    test('should search tasks by title', async ({ page }) => {
      // Create tasks with different titles
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Important Task');
      await page.click('button[type="submit"]');

      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Regular Task');
      await page.click('button[type="submit"]');

      // Search for "Important"
      await page.fill('input[placeholder*="Search tasks"]', 'Important');

      // Should only show important task
      await expect(page.locator('text=Important Task')).toBeVisible();
      await expect(page.locator('text=Regular Task')).not.toBeVisible();
    });

    test('should show task statistics', async ({ page }) => {
      // Create some tasks
      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Task 1');
      await page.click('button[type="submit"]');

      await page.click('text=Add Task');
      await page.fill('input[placeholder*="Enter task title"]', 'Task 2');
      await page.click('button[type="submit"]');

      // Toggle one task to completed
      await page.click('input[type="checkbox"]:first-of-type');

      // Check statistics
      await expect(page.locator('text=Total Tasks')).toBeVisible();
      await expect(page.locator('text=Completed')).toBeVisible();
      await expect(page.locator('text=Pending')).toBeVisible();
    });
  });

  test.describe('Responsive Design', () => {
    test('should work on mobile devices', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });

      // Login
      await page.click('text=Sign in here');
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'Password123!');
      await page.click('button[type="submit"]');

      // Should show mobile-friendly layout
      await expect(page.locator('h1')).toContainText('My Tasks');
      await expect(page.locator('text=Add Task')).toBeVisible();
    });

    test('should work on tablet devices', async ({ page }) => {
      // Set tablet viewport
      await page.setViewportSize({ width: 768, height: 1024 });

      // Login
      await page.click('text=Sign in here');
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'Password123!');
      await page.click('button[type="submit"]');

      // Should show tablet-friendly layout
      await expect(page.locator('h1')).toContainText('My Tasks');
      await expect(page.locator('text=Add Task')).toBeVisible();
    });
  });

  test.describe('Error Handling', () => {
    test('should handle network errors gracefully', async ({ page }) => {
      // Mock network failure
      await page.route('**/api/**', route => route.abort());

      // Try to login
      await page.click('text=Sign in here');
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'Password123!');
      await page.click('button[type="submit"]');

      // Should show error message
      await expect(page.locator('text=Network error')).toBeVisible();
    });

    test('should handle validation errors', async ({ page }) => {
      await page.click('text=Sign up here');
      
      // Try to submit with weak password
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'weak');
      await page.fill('input[placeholder*="Confirm"]', 'weak');
      await page.click('button[type="submit"]');

      // Should show validation error
      await expect(page.locator('text=Password must contain')).toBeVisible();
    });
  });
});
