import { prisma } from '../config/database';
import { createError } from '../middleware/errorHandler';
import logger from '../utils/logger';

// Constants
const TASK_NOT_FOUND_MESSAGE = 'Task not found';
const INVALID_STATUS_MESSAGE = 'Invalid status transition';

export type TaskStatus = 'open' | 'in_progress' | 'complete';

// Valid status transitions
const STATUS_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  open: ['in_progress'],
  in_progress: ['open', 'complete'],
  complete: ['open', 'in_progress'],
};

export interface StatusUpdateRequest {
  status: TaskStatus;
  reason?: string;
  notify?: boolean;
}

export interface StatusHistoryEntry {
  id: number;
  taskId: number;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  reason?: string;
  changedAt: Date;
  changedBy: number;
}

export class StatusService {
  /**
   * Update task status with validation and history tracking
   * @param taskId - Task ID
   * @param userId - User ID
   * @param statusData - Status update data
   * @returns Updated task with status history
   */
  static async updateTaskStatus(
    taskId: number,
    userId: number,
    statusData: StatusUpdateRequest
  ): Promise<any> {
    // Verify task exists and belongs to user
    const task = await this.verifyTaskOwnership(taskId, userId);
    
    const currentStatus = task.status as TaskStatus;
    const newStatus = statusData.status;

    // Validate status transition
    this.validateStatusTransition(currentStatus, newStatus);

    // Update task status
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: newStatus,
        // Auto-complete task if status is complete
        completed: newStatus === 'complete',
        // Auto-uncomplete task if status is not complete
        ...(newStatus !== 'complete' && { completed: false }),
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        subtasks: true,
        tags: true,
      },
    });

    // Create status history entry
    await this.createStatusHistory(taskId, userId, currentStatus, newStatus, statusData.reason);

    // Log status change
    logger.info('Task status updated', {
      taskId,
      userId,
      fromStatus: currentStatus,
      toStatus: newStatus,
      reason: statusData.reason,
    });

    return updatedTask;
  }

  /**
   * Get status history for a task
   * @param taskId - Task ID
   * @param userId - User ID
   * @returns Status history entries
   */
  static async getStatusHistory(taskId: number, userId: number): Promise<StatusHistoryEntry[]> {
    // Verify task ownership
    await this.verifyTaskOwnership(taskId, userId);

    // TODO: Implement status history when StatusHistory model is available
    return [];
  }

  /**
   * Get tasks by status for a user
   * @param userId - User ID
   * @param status - Task status
   * @param projectId - Optional project filter
   * @returns Tasks with specified status
   */
  static async getTasksByStatus(
    userId: number,
    status: TaskStatus,
    projectId?: number
  ): Promise<any[]> {
    const whereClause: any = {
      userId,
      status,
    };

    if (projectId) {
      whereClause.projectId = projectId;
    }

    return prisma.task.findMany({
      where: whereClause,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        subtasks: true,
        tags: true,
      },
      orderBy: [
        { priority: 'desc' },
        { dueDate: 'asc' },
        { createdAt: 'desc' },
      ],
    });
  }

  /**
   * Get status statistics for a user
   * @param userId - User ID
   * @param projectId - Optional project filter
   * @returns Status statistics
   */
  static async getStatusStats(userId: number, projectId?: number): Promise<any> {
    const whereClause: any = { userId };
    if (projectId) {
      whereClause.projectId = projectId;
    }

    const stats = await prisma.task.groupBy({
      by: ['status'],
      where: whereClause,
      _count: {
        id: true,
      },
    });

    const result = {
      open: 0,
      in_progress: 0,
      complete: 0,
      total: 0,
    };

    stats.forEach(stat => {
      result[stat.status as TaskStatus] = stat._count.id;
      result.total += stat._count.id;
    });

    return result;
  }

  /**
   * Bulk update task statuses
   * @param taskIds - Array of task IDs
   * @param userId - User ID
   * @param status - New status
   * @param reason - Optional reason
   * @returns Update results
   */
  static async bulkUpdateStatus(
    taskIds: number[],
    userId: number,
    status: TaskStatus,
    reason?: string
  ): Promise<any> {
    // Verify all tasks belong to user
    const tasks = await prisma.task.findMany({
      where: {
        id: { in: taskIds },
        userId,
      },
      select: { id: true, status: true },
    });

    if (tasks.length !== taskIds.length) {
      throw createError('Some tasks not found or not accessible', 404);
    }

    // Validate status transitions for all tasks
    for (const task of tasks) {
      this.validateStatusTransition(task.status as TaskStatus, status);
    }

    // Update all tasks
    const updateResult = await prisma.task.updateMany({
      where: {
        id: { in: taskIds },
        userId,
      },
      data: {
        status,
        completed: status === 'complete',
        ...(status !== 'complete' && { completed: false }),
      },
    });

    // TODO: Create status history entries when StatusHistory model is available

    logger.info('Bulk status update completed', {
      taskIds,
      userId,
      status,
      updatedCount: updateResult.count,
    });

    return {
      updatedCount: updateResult.count,
      taskIds,
      status,
    };
  }

  /**
   * Verify task ownership
   * @param taskId - Task ID
   * @param userId - User ID
   * @returns Task if found and owned by user
   */
  private static async verifyTaskOwnership(taskId: number, userId: number): Promise<any> {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
    });

    if (!task) {
      throw createError(TASK_NOT_FOUND_MESSAGE, 404);
    }

    return task;
  }

  /**
   * Validate status transition
   * @param fromStatus - Current status
   * @param toStatus - Target status
   */
  private static validateStatusTransition(fromStatus: TaskStatus, toStatus: TaskStatus): void {
    if (fromStatus === toStatus) {
      return; // No change needed
    }

    const allowedTransitions = STATUS_TRANSITIONS[fromStatus];
    if (allowedTransitions && !allowedTransitions.includes(toStatus)) {
      throw createError(
        `Invalid status transition from '${fromStatus}' to '${toStatus}'. Allowed transitions: ${allowedTransitions.join(', ')}`,
        400
      );
    }
  }

  /**
   * Create status history entry
   * @param taskId - Task ID
   * @param userId - User ID
   * @param fromStatus - Previous status
   * @param toStatus - New status
   * @param reason - Optional reason
   */
  private static async createStatusHistory(
    taskId: number,
    userId: number,
    fromStatus: TaskStatus,
    toStatus: TaskStatus,
    reason?: string
  ): Promise<void> {
    // TODO: Create status history entry when StatusHistory model is available
  }
}
