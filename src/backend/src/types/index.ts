export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  theme: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Project {
  id: number;
  userId: number;
  name: string;
  description: string | null;
  color: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Subtask {
  id: number;
  taskId: number;
  title: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskTag {
  id: number;
  taskId: number;
  name: string;
  color: string | null;
  createdAt: Date;
}

export interface TaskAttachment {
  id: number;
  taskId: number;
  filename: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  createdAt: Date;
}

export interface TaskDependency {
  id: number;
  taskId: number;
  dependsOnId: number;
  createdAt: string; // ISO 8601 format
}


export interface Task {
  id: number;
  userId: number;
  projectId: number | null;
  title: string;
  description: string | null;
  completed: boolean;
  priority: string; // low, medium, high
  status: string; // open, in_progress, complete
  order: number; // Order within the same status
  dueDate: string | null; // ISO 8601 format
  timeSpent: number; // in minutes
  createdAt: string; // ISO 8601 format
  updatedAt: string; // ISO 8601 format
  project?: Project | null;
  subtasks?: Subtask[];
  tags?: TaskTag[];
  attachments?: TaskAttachment[];
  dependencies?: TaskDependency[];
  dependents?: TaskDependency[];
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  color?: string;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  color?: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high';
  status?: 'open' | 'in_progress' | 'complete';
  dueDate?: string; // ISO 8601 format
  projectId?: number;
  tags?: string[];
  subtasks?: string[];
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  completed?: boolean;
  priority?: 'low' | 'medium' | 'high';
  status?: 'open' | 'in_progress' | 'complete';
  dueDate?: string; // ISO 8601 format
  projectId?: number;
  timeSpent?: number;
  tags?: string[];
  subtasks?: string[];
}

export interface CreateTaskTemplateRequest {
  name: string;
  description?: string;
  title: string;
  priority?: 'low' | 'medium' | 'high';
  tags?: string[];
  subtasks?: string[];
}

export interface UpdateTaskTemplateRequest {
  name?: string;
  description?: string;
  title?: string;
  priority?: 'low' | 'medium' | 'high';
  tags?: string[];
  subtasks?: string[];
}

export interface BulkTaskOperation {
  taskIds: number[];
  operation: 'delete' | 'complete' | 'incomplete' | 'move_to_project';
  projectId?: number;
}

export interface AuthRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  theme?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    name: string;
    email: string;
    theme: string;
  };
}

export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  timestamp: string;
}

export interface JWTPayload {
  userId: number;
  email: string;
  type: 'access' | 'refresh';
}

import { Request } from 'express';

export interface RequestWithUser extends Request {
  user?: {
    id: number;
    email: string;
  };
}
