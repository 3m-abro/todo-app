import { Request, Response } from 'express';
import { BaseController } from './BaseController';
import { TaskService } from '../services/taskService';
import { RequestWithUser } from '../types';
import { TaskStatus } from '../dto';

export class TaskStatusController extends BaseController {
  private taskService: TaskService;

  constructor() {
    super();
    this.taskService = new TaskService();
  }

  /**
   * Update task status
   * PUT /api/tasks/:id/status
   */
  public updateTaskStatus = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      const taskId = this.validateId(id!, res);
      if (taskId === null) return;

      if (!this.validateEnum(status, ['open', 'in_progress', 'complete'], 'status', res)) {
        return;
      }

      const updatedTask = await TaskService.updateTaskStatus(taskId, status!, userId);
      
      res.status(200).json(this.createSuccessResponse(updatedTask, 'Task status updated successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };

  /**
   * Get task status history
   * GET /api/tasks/:id/status-history
   */
  public getTaskStatusHistory = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      const taskId = this.validateId(id!, res);
      if (taskId === null) return;

      const statusHistory = await TaskService.getTaskStatusHistory(taskId!, userId);
      
      res.status(200).json(this.createSuccessResponse(statusHistory, 'Task status history retrieved successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };

  /**
   * Bulk update task statuses
   * PUT /api/tasks/bulk/status
   */
  public bulkUpdateTaskStatus = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { taskIds, status } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      if (!this.validateRequiredFields(req.body, ['taskIds', 'status'], res)) {
        return;
      }

      if (!Array.isArray(taskIds) || taskIds.length === 0) {
        res.status(400).json(this.createErrorResponse('taskIds must be a non-empty array', 400));
        return;
      }

      if (!this.validateEnum(status, ['open', 'in_progress', 'complete'], 'status', res)) {
        return;
      }

      const result = await TaskService.bulkUpdateTaskStatus(taskIds, status, userId);
      
      res.status(200).json(this.createSuccessResponse(result, 'Task statuses updated successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };

  /**
   * Get tasks by status
   * GET /api/tasks/status/:status
   */
  public getTasksByStatus = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { status } = req.params;
      const { page = 1, limit = 10, search } = req.query;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      if (!this.validateEnum(status, ['open', 'in_progress', 'complete'], 'status', res)) {
        return;
      }

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);

      if (isNaN(pageNum) || isNaN(limitNum) || pageNum < 1 || limitNum < 1) {
        res.status(400).json(this.createErrorResponse('Invalid pagination parameters', 400));
        return;
      }

      const result = await TaskService.getTasksByStatus(userId, status as string);
      
      res.status(200).json(this.createSuccessResponse(result, 'Tasks retrieved successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };
}
