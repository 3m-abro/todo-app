export interface User {
  id: number
  email: string
  name: string
  theme: string
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: number
  title: string
  description?: string
  completed: boolean
  priority: 'low' | 'medium' | 'high'
  status: 'open' | 'in_progress' | 'complete'
  dueDate?: string
  projectId?: number
  userId: number
  order: number
  createdAt: string
  updatedAt: string
  subtasks?: Subtask[]
}

export interface Subtask {
  id: number
  title: string
  completed: boolean
  taskId: number
  createdAt: string
  updatedAt: string
}

export interface Project {
  id: number
  name: string
  description?: string
  color: string
  userId: number
  createdAt: string
  updatedAt: string
  taskCount?: number
  completedTaskCount?: number
}

export interface AuthResponse {
  user: User
  accessToken: string
  refreshToken: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
  confirmPassword: string
}

export interface CreateTaskRequest {
  title: string
  description?: string
  priority: 'low' | 'medium' | 'high'
  status: 'open' | 'in_progress' | 'complete'
  dueDate?: string
  projectId?: number
}

export interface UpdateTaskRequest extends Partial<CreateTaskRequest> {
  completed?: boolean
  order?: number
}

export interface CreateProjectRequest {
  name: string
  description?: string
  color: string
}

export interface UpdateProjectRequest extends Partial<CreateProjectRequest> {}

export interface UpdateUserRequest {
  name?: string
  email?: string
  theme?: string
}

export interface ApiError {
  message: string
  status: number
  details?: any
}

export type ThemeMode = 'light' | 'dark' | 'system'

export interface BreadcrumbItem {
  label: string
  path?: string
  onClick?: () => void
}
