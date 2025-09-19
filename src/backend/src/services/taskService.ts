import { prisma } from '../config/database';
import { createError } from '../middleware/errorHandler';
import { CreateTaskRequest, UpdateTaskRequest, Task, BulkTaskOperation } from '../types';

// Constants
const TASK_NOT_FOUND_MESSAGE = 'Task not found';
const DEFAULT_PRIORITY = 'medium' as const;

export class TaskService {
  /**
   * Convert Prisma task result to Task interface
   */
  private static convertToTask(prismaTask: any): Task {
    return {
      ...prismaTask,
      dueDate: prismaTask.dueDate ? prismaTask.dueDate.toISOString() : null,
      createdAt: prismaTask.createdAt.toISOString(),
      updatedAt: prismaTask.updatedAt.toISOString(),
      subtasks: prismaTask.subtasks?.map((subtask: any) => ({
        ...subtask,
        createdAt: subtask.createdAt.toISOString(),
        updatedAt: subtask.updatedAt.toISOString(),
      })) || [],
      tags: prismaTask.tags?.map((tag: any) => ({
        ...tag,
        createdAt: tag.createdAt.toISOString(),
      })) || [],
      attachments: prismaTask.attachments?.map((attachment: any) => ({
        ...attachment,
        createdAt: attachment.createdAt.toISOString(),
      })) || [],
    };
  }

  /**
   * Get tasks for a user with optional filtering and pagination
   * @param userId - User ID
   * @param filters - Optional filters for tasks
   * @param pagination - Optional pagination parameters
   * @returns Array of tasks with pagination info
   */
  static async getTasks(userId: number, filters?: {
    completed?: boolean;
    priority?: string;
    status?: string;
    projectId?: number;
    search?: string;
    tags?: string[];
  }, pagination?: {
    page?: number;
    limit?: number;
  }): Promise<{ tasks: Task[]; total: number; page: number; limit: number }> {
    const where = this.buildWhereClause(userId, filters);
    const page = pagination?.page || 1;
    const limit = Math.min(pagination?.limit || 50, 100); // Max 100 items per page
    const skip = (page - 1) * limit;

    // Use Promise.all for parallel execution
    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        orderBy: [
          { status: 'asc' },
          { order: 'asc' },
          { createdAt: 'desc' }
        ],
        skip,
        take: limit,
        include: {
          project: {
            select: {
              id: true,
              userId: true,
              name: true,
              description: true,
              color: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          subtasks: {
            select: {
              id: true,
              taskId: true,
              title: true,
              completed: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          tags: {
            select: {
              id: true,
              taskId: true,
              name: true,
              color: true,
              createdAt: true,
            },
          },
          // Only include attachments if needed
          ...(filters?.search ? {
            attachments: {
              select: {
                id: true,
                taskId: true,
                filename: true,
                filePath: true,
                fileSize: true,
                mimeType: true,
                createdAt: true,
              },
            },
          } : {}),
        },
      }),
      prisma.task.count({ where }),
    ]);

    return {
      tasks: tasks.map(this.convertToTask),
      total,
      page,
      limit,
    };
  }

  /**
   * Get a specific task by ID for a user
   * @param id - Task ID
   * @param userId - User ID
   * @returns Task data
   */
  static async getTaskById(id: number, userId: number): Promise<Task> {
    const task = await this.findTaskByIdAndUserId(id, userId);
    if (!task) {
      throw createError(TASK_NOT_FOUND_MESSAGE, 404);
    }
    return this.convertToTask(task);
  }

  /**
   * Create a new task for a user
   * @param data - Task creation data
   * @param userId - User ID
   * @returns Created task
   */
  static async createTask(data: CreateTaskRequest, userId: number): Promise<Task> {
    const taskData = this.prepareTaskData(data);
    
    const task = await prisma.task.create({
      data: {
        ...taskData,
        userId,
      },
    });

    // Create subtasks if provided
    if (data.subtasks && data.subtasks.length > 0) {
      await prisma.subtask.createMany({
        data: data.subtasks.map(subtaskTitle => ({
          taskId: task.id,
          title: subtaskTitle,
        })),
      });
    }

    // Create tags if provided
    if (data.tags && data.tags.length > 0) {
      await prisma.taskTag.createMany({
        data: data.tags.map(tagName => ({
          taskId: task.id,
          name: tagName,
          color: '#3b82f6', // Default blue color
        })),
      });
    }

    return this.convertToTask(task);
  }

  /**
   * Update an existing task
   * @param id - Task ID
   * @param data - Task update data
   * @param userId - User ID
   * @returns Updated task
   */
  static async updateTask(id: number, data: UpdateTaskRequest, userId: number): Promise<Task> {
    // Verify task exists and belongs to user
    await this.verifyTaskOwnership(id, userId);

    const updateData = this.prepareUpdateData(data);
    
    const updatedTask = await prisma.task.update({
      where: { id },
      data: updateData,
    });

    return this.convertToTask(updatedTask);
  }

  /**
   * Delete a task
   * @param id - Task ID
   * @param userId - User ID
   */
  static async deleteTask(id: number, userId: number): Promise<void> {
    // Verify task exists and belongs to user
    await this.verifyTaskOwnership(id, userId);

    await prisma.task.delete({
      where: { id },
    });
  }

  /**
   * Get task statistics for a user
   * @param userId - User ID
   * @returns Task statistics
   */
  static async getTaskStats(userId: number): Promise<{
    total: number;
    completed: number;
    pending: number;
    overdue: number;
  }> {
    const [total, completed, pending, overdue] = await Promise.all([
      this.countTasks(userId),
      this.countTasks(userId, { completed: true }),
      this.countTasks(userId, { completed: false }),
      this.countOverdueTasks(userId),
    ]);

    return { total, completed, pending, overdue };
  }

  // Private helper methods

  /**
   * Build where clause for task queries
   * @param userId - User ID
   * @param filters - Optional filters
   * @returns Prisma where clause
   */
  private static buildWhereClause(userId: number, filters?: {
    completed?: boolean;
    priority?: string;
    status?: string;
    projectId?: number;
    search?: string;
    tags?: string[];
  }) {
    const where: any = { userId };

    if (filters?.completed !== undefined) {
      where.completed = filters.completed;
    }

    if (filters?.priority) {
      where.priority = filters.priority;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.projectId !== undefined) {
      where.projectId = filters.projectId;
    }

    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters?.tags && filters.tags.length > 0) {
      where.tags = {
        some: {
          name: { in: filters.tags },
        },
      };
    }

    return where;
  }

  /**
   * Get task ordering for queries
   * @returns Prisma orderBy clause
   */
  private static getTaskOrderBy() {
    return [
      { completed: 'asc' as const },
      { priority: 'desc' as const },
      { createdAt: 'desc' as const },
    ];
  }

  /**
   * Find task by ID and user ID
   * @param id - Task ID
   * @param userId - User ID
   * @returns Task data or null
   */
  private static async findTaskByIdAndUserId(id: number, userId: number) {
    return prisma.task.findFirst({
      where: { id, userId },
    });
  }

  /**
   * Verify task ownership
   * @param id - Task ID
   * @param userId - User ID
   * @throws Error if task not found or doesn't belong to user
   */
  private static async verifyTaskOwnership(id: number, userId: number): Promise<void> {
    const task = await this.findTaskByIdAndUserId(id, userId);
    if (!task) {
      throw createError(TASK_NOT_FOUND_MESSAGE, 404);
    }
  }

  /**
   * Prepare task data for creation
   * @param data - Task creation data
   * @returns Prepared task data
   */
  private static prepareTaskData(data: CreateTaskRequest) {
    return {
      title: data.title,
      description: data.description || null,
      priority: (data.priority || DEFAULT_PRIORITY) as 'low' | 'medium' | 'high',
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      projectId: data.projectId || null,
      status: (data.status || 'open') as 'open' | 'in_progress' | 'complete',
      timeSpent: 0,
    };
  }

  /**
   * Prepare update data for task updates
   * @param data - Task update data
   * @returns Prepared update data
   */
  private static prepareUpdateData(data: UpdateTaskRequest) {
    const updateData: any = {};

    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.completed !== undefined) updateData.completed = data.completed;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.projectId !== undefined) updateData.projectId = data.projectId;
    if (data.timeSpent !== undefined) updateData.timeSpent = data.timeSpent;
    if (data.dueDate !== undefined) {
      updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
    }

    return updateData;
  }

  /**
   * Count tasks for a user with optional filters
   * @param userId - User ID
   * @param filters - Optional filters
   * @returns Task count
   */
  private static async countTasks(userId: number, filters?: { completed?: boolean }) {
    const where: any = { userId };
    if (filters?.completed !== undefined) {
      where.completed = filters.completed;
    }
    return prisma.task.count({ where });
  }

  /**
   * Count overdue tasks for a user
   * @param userId - User ID
   * @returns Overdue task count
   */
  private static async countOverdueTasks(userId: number) {
    return prisma.task.count({
      where: {
        userId,
        completed: false,
        dueDate: { lt: new Date() },
      },
    });
  }

  /**
   * Create a task with subtasks and tags
   * @param data - Task creation data
   * @param userId - User ID
   * @returns Created task
   */
  static async createTaskWithDetails(data: CreateTaskRequest, userId: number): Promise<Task> {
    const taskData = this.prepareTaskData(data);
    
    const task = await prisma.task.create({
      data: {
        ...taskData,
        userId,
        projectId: data.projectId || null,
        status: (data.status || 'open') as any,
        timeSpent: 0,
      },
    });

    // Create subtasks if provided
    if (data.subtasks && data.subtasks.length > 0) {
      await prisma.subtask.createMany({
        data: data.subtasks.map(subtaskTitle => ({
          taskId: task.id,
          title: subtaskTitle,
        })),
      });
    }

    // Create tags if provided
    if (data.tags && data.tags.length > 0) {
      await prisma.taskTag.createMany({
        data: data.tags.map(tagName => ({
          taskId: task.id,
          name: tagName,
        })),
      });
    }

    return this.getTaskById(task.id, userId);
  }

  /**
   * Update a task with subtasks and tags
   * @param id - Task ID
   * @param data - Task update data
   * @param userId - User ID
   * @returns Updated task
   */
  static async updateTaskWithDetails(id: number, data: UpdateTaskRequest, userId: number): Promise<Task> {
    const task = await this.findTaskByIdAndUserId(id, userId);
    if (!task) {
      throw createError(TASK_NOT_FOUND_MESSAGE, 404);
    }

    const updateData = this.prepareUpdateData(data);
    if (data.status !== undefined) updateData.status = data.status;
    if (data.projectId !== undefined) updateData.projectId = data.projectId;
    if (data.timeSpent !== undefined) updateData.timeSpent = data.timeSpent;

    await prisma.task.update({
      where: { id },
      data: updateData,
    });

    // Update subtasks if provided
    if (data.subtasks !== undefined) {
      // Delete existing subtasks
      await prisma.subtask.deleteMany({
        where: { taskId: id },
      });

      // Create new subtasks
      if (data.subtasks.length > 0) {
        await prisma.subtask.createMany({
          data: data.subtasks.map(subtaskTitle => ({
            taskId: id,
            title: subtaskTitle,
          })),
        });
      }
    }

    // Update tags if provided
    if (data.tags !== undefined) {
      // Delete existing tags
      await prisma.taskTag.deleteMany({
        where: { taskId: id },
      });

      // Create new tags
      if (data.tags.length > 0) {
        await prisma.taskTag.createMany({
          data: data.tags.map(tagName => ({
            taskId: id,
            name: tagName,
          })),
        });
      }
    }

    return this.getTaskById(id, userId);
  }

  /**
   * Perform bulk operations on tasks
   * @param operation - Bulk operation data
   * @param userId - User ID
   * @returns Success status
   */
  static async bulkTaskOperation(operation: BulkTaskOperation, userId: number): Promise<boolean> {
    const { taskIds, operation: op, projectId } = operation;

    // Verify all tasks belong to the user
    const tasks = await prisma.task.findMany({
      where: {
        id: { in: taskIds },
        userId,
      },
    });

    if (tasks.length !== taskIds.length) {
      throw createError('Some tasks not found or not accessible', 404);
    }

    switch (op) {
      case 'delete':
        await prisma.task.deleteMany({
          where: { id: { in: taskIds } },
        });
        break;

      case 'complete':
        await prisma.task.updateMany({
          where: { id: { in: taskIds } },
          data: { completed: true, status: 'complete' },
        });
        break;

      case 'incomplete':
        await prisma.task.updateMany({
          where: { id: { in: taskIds } },
          data: { completed: false, status: 'open' },
        });
        break;

      case 'move_to_project':
        if (!projectId) {
          throw createError('Project ID required for move operation', 400);
        }
        await prisma.task.updateMany({
          where: { id: { in: taskIds } },
          data: { projectId },
        });
        break;

      default:
        throw createError('Invalid bulk operation', 400);
    }

    return true;
  }

  /**
   * Search tasks by title and description
   * @param userId - User ID
   * @param query - Search query
   * @returns Array of matching tasks
   */
  static async searchTasks(userId: number, query: string): Promise<Task[]> {
    const tasks = await prisma.task.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: query } },
          { description: { contains: query } },
        ],
      },
      orderBy: [
        { status: 'asc' },
        { order: 'asc' },
        { createdAt: 'desc' }
      ],
      include: {
        project: true,
        subtasks: true,
        tags: true,
      },
    });
    return tasks.map(this.convertToTask);
  }

  /**
   * Get tasks by project
   * @param userId - User ID
   * @param projectId - Project ID
   * @returns Array of tasks in the project
   */
  static async getTasksByProject(userId: number, projectId: number): Promise<Task[]> {
    const tasks = await prisma.task.findMany({
      where: {
        userId,
        projectId,
      },
      orderBy: [
        { status: 'asc' },
        { order: 'asc' },
        { createdAt: 'desc' }
      ],
      include: {
        project: true,
        subtasks: true,
        tags: true,
      },
    });
    return tasks.map(this.convertToTask);
  }

  /**
   * Update task time spent
   * @param id - Task ID
   * @param timeSpent - Time spent in minutes
   * @param userId - User ID
   * @returns Updated task
   */
  static async updateTimeSpent(id: number, timeSpent: number, userId: number): Promise<Task> {
    const task = await this.findTaskByIdAndUserId(id, userId);
    if (!task) {
      throw createError(TASK_NOT_FOUND_MESSAGE, 404);
    }

    await prisma.task.update({
      where: { id },
      data: { timeSpent },
    });

    return this.getTaskById(id, userId);
  }

  /**
   * Update task order within the same status
   * @param taskId - Task ID
   * @param newOrder - New order position
   * @param userId - User ID
   * @returns Updated task
   */
  static async updateTaskOrder(taskId: number, newOrder: number, userId: number): Promise<Task> {
    const task = await this.findTaskByIdAndUserId(taskId, userId);
    if (!task) {
      throw createError(TASK_NOT_FOUND_MESSAGE, 404);
    }

    // Update the task order
    await prisma.task.update({
      where: { id: taskId },
      data: { order: newOrder },
    });

    return this.getTaskById(taskId, userId);
  }

  /**
   * Reorder tasks within the same status
   * @param taskIds - Array of task IDs in new order
   * @param status - Status of the tasks
   * @param userId - User ID
   * @returns Updated tasks
   */
  static async reorderTasks(taskIds: number[], status: string, userId: number): Promise<Task[]> {
    // Verify all tasks belong to the user and have the same status
    const tasks = await prisma.task.findMany({
      where: {
        id: { in: taskIds },
        userId,
        status: status as any,
      },
    });

    if (tasks.length !== taskIds.length) {
      throw createError('Some tasks not found or invalid status', 400);
    }

    // Update order for each task
    const updatePromises = taskIds.map((taskId, index) =>
      prisma.task.update({
        where: { id: taskId },
        data: { order: index },
      })
    );

    await Promise.all(updatePromises);

    // Return updated tasks in the new order
    return Promise.all(
      taskIds.map(taskId => this.getTaskById(taskId, userId))
    );
  }

  /**
   * Export tasks to JSON format
   * @param userId - User ID
   * @param filters - Optional filters
   * @returns JSON string of tasks
   */
  static async exportTasks(userId: number, filters?: {
    completed?: boolean;
    projectId?: number;
  }): Promise<string> {
    const where = this.buildWhereClause(userId, filters);
    
    const tasks = await prisma.task.findMany({
      where,
      orderBy: [
        { status: 'asc' },
        { order: 'asc' },
        { createdAt: 'desc' }
      ],
      include: {
        project: true,
        subtasks: true,
        tags: true,
        attachments: true,
      },
    });

    return JSON.stringify(tasks, null, 2);
  }

  // Bulk operations
  static async bulkDeleteTasks(taskIds: number[], userId: number): Promise<{ deleted: number }> {
    const result = await prisma.task.deleteMany({
      where: {
        id: { in: taskIds },
        userId,
      },
    });
    return { deleted: result.count };
  }

  static async bulkUpdateTasks(taskIds: number[], updates: Partial<UpdateTaskRequest>, userId: number): Promise<Task[]> {
    await prisma.task.updateMany({
      where: {
        id: { in: taskIds },
        userId,
      },
      data: this.prepareUpdateData(updates),
    });

    return Promise.all(taskIds.map(id => this.getTaskById(id, userId)));
  }

  static async bulkMoveTasks(taskIds: number[], projectId: number, userId: number): Promise<Task[]> {
    await prisma.task.updateMany({
      where: {
        id: { in: taskIds },
        userId,
      },
      data: { projectId },
    });

    return Promise.all(taskIds.map(id => this.getTaskById(id, userId)));
  }

  static async bulkCompleteTasks(taskIds: number[], userId: number): Promise<Task[]> {
    await prisma.task.updateMany({
      where: {
        id: { in: taskIds },
        userId,
      },
      data: { completed: true, status: 'complete' },
    });

    return Promise.all(taskIds.map(id => this.getTaskById(id, userId)));
  }

  static async bulkReopenTasks(taskIds: number[], userId: number): Promise<Task[]> {
    await prisma.task.updateMany({
      where: {
        id: { in: taskIds },
        userId,
      },
      data: { completed: false, status: 'open' },
    });

    return Promise.all(taskIds.map(id => this.getTaskById(id, userId)));
  }

  static async getBulkOperationStatus(operationId: string): Promise<{ status: string; progress: number }> {
    // Simple implementation - in production, you'd use a job queue
    return { status: 'completed', progress: 100 };
  }

  // Status operations
  static async updateTaskStatus(taskId: number, status: string, userId: number): Promise<Task> {
    await this.verifyTaskOwnership(taskId, userId);
    
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: { status },
    });

    return this.convertToTask(updatedTask);
  }

  static async getTaskStatusHistory(taskId: number, userId: number): Promise<any[]> {
    await this.verifyTaskOwnership(taskId, userId);
    
    // Simple implementation - in production, you'd have a status history table
    return [];
  }

  static async bulkUpdateTaskStatus(taskIds: number[], status: string, userId: number): Promise<Task[]> {
    await prisma.task.updateMany({
      where: {
        id: { in: taskIds },
        userId,
      },
      data: { status },
    });

    return Promise.all(taskIds.map(id => this.getTaskById(id, userId)));
  }

  static async getTasksByStatus(userId: number, status: string): Promise<Task[]> {
    const tasks = await prisma.task.findMany({
      where: {
        userId,
        status,
      },
      orderBy: [
        { order: 'asc' },
        { createdAt: 'desc' }
      ],
      include: {
        project: true,
        subtasks: true,
        tags: true,
      },
    });
    return tasks.map(this.convertToTask);
  }

  // Subtask methods
  static async getSubtasks(taskId: number, userId: number): Promise<any[]> {
    await this.verifyTaskOwnership(taskId, userId);
    
    const subtasks = await prisma.subtask.findMany({
      where: { taskId },
      orderBy: { createdAt: 'asc' },
    });

    return subtasks.map(subtask => ({
      ...subtask,
      createdAt: subtask.createdAt.toISOString(),
      updatedAt: subtask.updatedAt.toISOString(),
    }));
  }

  static async createSubtask(taskId: number, title: string, userId: number): Promise<any> {
    await this.verifyTaskOwnership(taskId, userId);
    
    const subtask = await prisma.subtask.create({
      data: {
        taskId,
        title,
        completed: false,
      },
    });

    return {
      ...subtask,
      createdAt: subtask.createdAt.toISOString(),
      updatedAt: subtask.updatedAt.toISOString(),
    };
  }

  static async updateSubtask(taskId: number, subtaskId: number, updates: any, userId: number): Promise<any> {
    await this.verifyTaskOwnership(taskId, userId);
    
    // Verify subtask belongs to task
    const existingSubtask = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
    });

    if (!existingSubtask) {
      throw createError('Subtask not found', 404);
    }

    const subtask = await prisma.subtask.update({
      where: { id: subtaskId },
      data: updates,
    });

    return {
      ...subtask,
      createdAt: subtask.createdAt.toISOString(),
      updatedAt: subtask.updatedAt.toISOString(),
    };
  }

  static async deleteSubtask(taskId: number, subtaskId: number, userId: number): Promise<void> {
    await this.verifyTaskOwnership(taskId, userId);
    
    // Verify subtask belongs to task
    const existingSubtask = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
    });

    if (!existingSubtask) {
      throw createError('Subtask not found', 404);
    }

    await prisma.subtask.delete({
      where: { id: subtaskId },
    });
  }
}