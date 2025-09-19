-- Add performance indexes for better query performance

-- Task table indexes
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(completed);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at);
CREATE INDEX IF NOT EXISTS idx_tasks_updated_at ON tasks(updated_at);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON tasks(user_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_user_completed ON tasks(user_id, completed);
CREATE INDEX IF NOT EXISTS idx_tasks_user_priority ON tasks(user_id, priority);
CREATE INDEX IF NOT EXISTS idx_tasks_project_status ON tasks(project_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_user_due_date ON tasks(user_id, due_date);

-- Full-text search index for task title and description
CREATE INDEX IF NOT EXISTS idx_tasks_search ON tasks USING gin(to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- Subtask table indexes
CREATE INDEX IF NOT EXISTS idx_subtasks_task_id ON subtasks(task_id);
CREATE INDEX IF NOT EXISTS idx_subtasks_completed ON subtasks(completed);

-- Project table indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at);

-- User table indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Task status history indexes
CREATE INDEX IF NOT EXISTS idx_task_status_history_task_id ON task_status_history(task_id);
CREATE INDEX IF NOT EXISTS idx_task_status_history_created_at ON task_status_history(created_at);

-- Task time tracking indexes
CREATE INDEX IF NOT EXISTS idx_task_time_tracking_task_id ON task_time_tracking(task_id);
CREATE INDEX IF NOT EXISTS idx_task_time_tracking_date ON task_time_tracking(date);

-- Add partial indexes for better performance on specific conditions
CREATE INDEX IF NOT EXISTS idx_tasks_active ON tasks(user_id, status) WHERE status != 'complete';
CREATE INDEX IF NOT EXISTS idx_tasks_overdue ON tasks(user_id, due_date) WHERE due_date < NOW() AND status != 'complete';
CREATE INDEX IF NOT EXISTS idx_tasks_high_priority ON tasks(user_id, priority) WHERE priority IN ('high', 'urgent');

-- Add indexes for sorting
CREATE INDEX IF NOT EXISTS idx_tasks_order ON tasks(user_id, status, order);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at_desc ON tasks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date_asc ON tasks(user_id, due_date ASC) WHERE due_date IS NOT NULL;
