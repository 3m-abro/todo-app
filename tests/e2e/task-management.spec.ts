import { test, expect } from '@playwright/test';

test.describe('Task Management', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app
    await page.goto('http://localhost:3000');
    
    // Wait for the app to load
    await page.waitForSelector('[data-testid="task-list"]');
  });

  test('should create a new task', async ({ page }) => {
    // Click the "Add Task" button
    await page.click('[data-testid="add-task-button"]');
    
    // Fill in the task form
    await page.fill('[data-testid="task-title-input"]', 'Test Task');
    await page.fill('[data-testid="task-description-input"]', 'Test Description');
    await page.selectOption('[data-testid="task-priority-select"]', 'high');
    await page.selectOption('[data-testid="task-status-select"]', 'open');
    
    // Submit the form
    await page.click('[data-testid="submit-task-button"]');
    
    // Verify the task was created
    await expect(page.locator('[data-testid="task-item"]')).toContainText('Test Task');
    await expect(page.locator('[data-testid="task-item"]')).toContainText('Test Description');
  });

  test('should edit an existing task', async ({ page }) => {
    // Create a task first
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'Original Task');
    await page.fill('[data-testid="task-description-input"]', 'Original Description');
    await page.click('[data-testid="submit-task-button"]');
    
    // Wait for the task to appear
    await page.waitForSelector('[data-testid="task-item"]');
    
    // Click the edit button
    await page.click('[data-testid="edit-task-button"]');
    
    // Update the task
    await page.fill('[data-testid="task-title-input"]', 'Updated Task');
    await page.fill('[data-testid="task-description-input"]', 'Updated Description');
    await page.selectOption('[data-testid="task-priority-select"]', 'urgent');
    
    // Save the changes
    await page.click('[data-testid="submit-task-button"]');
    
    // Verify the task was updated
    await expect(page.locator('[data-testid="task-item"]')).toContainText('Updated Task');
    await expect(page.locator('[data-testid="task-item"]')).toContainText('Updated Description');
  });

  test('should delete a task', async ({ page }) => {
    // Create a task first
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'Task to Delete');
    await page.fill('[data-testid="task-description-input"]', 'This task will be deleted');
    await page.click('[data-testid="submit-task-button"]');
    
    // Wait for the task to appear
    await page.waitForSelector('[data-testid="task-item"]');
    
    // Click the delete button
    await page.click('[data-testid="delete-task-button"]');
    
    // Confirm deletion
    await page.click('[data-testid="confirm-delete-button"]');
    
    // Verify the task was deleted
    await expect(page.locator('[data-testid="task-item"]')).not.toBeVisible();
  });

  test('should toggle task completion', async ({ page }) => {
    // Create a task first
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'Task to Complete');
    await page.fill('[data-testid="task-description-input"]', 'This task will be completed');
    await page.click('[data-testid="submit-task-button"]');
    
    // Wait for the task to appear
    await page.waitForSelector('[data-testid="task-item"]');
    
    // Click the complete button
    await page.click('[data-testid="complete-task-button"]');
    
    // Verify the task was completed
    await expect(page.locator('[data-testid="task-item"]')).toHaveClass(/completed/);
    await expect(page.locator('[data-testid="task-item"]')).toContainText('Reopen');
  });

  test('should filter tasks by status', async ({ page }) => {
    // Create tasks with different statuses
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'Open Task');
    await page.selectOption('[data-testid="task-status-select"]', 'open');
    await page.click('[data-testid="submit-task-button"]');
    
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'In Progress Task');
    await page.selectOption('[data-testid="task-status-select"]', 'in_progress');
    await page.click('[data-testid="submit-task-button"]');
    
    // Filter by open status
    await page.selectOption('[data-testid="status-filter"]', 'open');
    
    // Verify only open tasks are shown
    await expect(page.locator('[data-testid="task-item"]')).toContainText('Open Task');
    await expect(page.locator('[data-testid="task-item"]')).not.toContainText('In Progress Task');
  });

  test('should search tasks', async ({ page }) => {
    // Create tasks with different titles
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'Important Task');
    await page.fill('[data-testid="task-description-input"]', 'This is important');
    await page.click('[data-testid="submit-task-button"]');
    
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'Regular Task');
    await page.fill('[data-testid="task-description-input"]', 'This is regular');
    await page.click('[data-testid="submit-task-button"]');
    
    // Search for "Important"
    await page.fill('[data-testid="search-input"]', 'Important');
    
    // Verify only the important task is shown
    await expect(page.locator('[data-testid="task-item"]')).toContainText('Important Task');
    await expect(page.locator('[data-testid="task-item"]')).not.toContainText('Regular Task');
  });

  test('should add subtasks to a task', async ({ page }) => {
    // Create a task first
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'Task with Subtasks');
    await page.fill('[data-testid="task-description-input"]', 'This task will have subtasks');
    await page.click('[data-testid="submit-task-button"]');
    
    // Wait for the task to appear
    await page.waitForSelector('[data-testid="task-item"]');
    
    // Click the edit button to add subtasks
    await page.click('[data-testid="edit-task-button"]');
    
    // Add subtasks
    await page.click('[data-testid="add-subtask-button"]');
    await page.fill('[data-testid="subtask-title-input-0"]', 'First Subtask');
    await page.fill('[data-testid="subtask-description-input-0"]', 'First subtask description');
    
    await page.click('[data-testid="add-subtask-button"]');
    await page.fill('[data-testid="subtask-title-input-1"]', 'Second Subtask');
    await page.fill('[data-testid="subtask-description-input-1"]', 'Second subtask description');
    
    // Save the task
    await page.click('[data-testid="submit-task-button"]');
    
    // Verify the subtasks were added
    await expect(page.locator('[data-testid="subtask-item"]')).toContainText('First Subtask');
    await expect(page.locator('[data-testid="subtask-item"]')).toContainText('Second Subtask');
  });

  test('should handle task validation errors', async ({ page }) => {
    // Try to create a task without a title
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-description-input"]', 'Task without title');
    await page.click('[data-testid="submit-task-button"]');
    
    // Verify validation error is shown
    await expect(page.locator('[data-testid="validation-error"]')).toContainText('Title is required');
  });

  test('should handle network errors gracefully', async ({ page }) => {
    // Mock network failure
    await page.route('**/api/tasks', route => route.abort());
    
    // Try to create a task
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', 'Task with Network Error');
    await page.fill('[data-testid="task-description-input"]', 'This will fail');
    await page.click('[data-testid="submit-task-button"]');
    
    // Verify error message is shown
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Failed to create task');
  });
});
