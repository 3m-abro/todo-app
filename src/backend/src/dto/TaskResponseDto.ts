import { TaskPriority, TaskStatus } from './CreateTaskDto';

export class SubtaskResponseDto {
  id!: number;
  title!: string;
  description?: string;
  completed!: boolean;
  createdAt!: string;
  updatedAt!: string;
}

export class TaskResponseDto {
  id!: number;
  title!: string;
  description?: string;
  priority!: TaskPriority;
  status!: TaskStatus;
  completed!: boolean;
  dueDate?: string;
  projectId?: number;
  subtasks?: SubtaskResponseDto[];
  estimatedTime?: number;
  timeSpent?: number;
  order!: number;
  tags?: string;
  createdAt!: string;
  updatedAt!: string;
  userId!: number;
}

export class TaskStatsResponseDto {
  total!: number;
  completed!: number;
  pending!: number;
  overdue!: number;
  byPriority!: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  byStatus!: {
    open: number;
    in_progress: number;
    complete: number;
  };
}

export class PaginatedTaskResponseDto {
  data!: TaskResponseDto[];
  count!: number;
  pagination!: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}
