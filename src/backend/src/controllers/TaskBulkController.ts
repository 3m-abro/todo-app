import { Request, Response } from 'express';
import { BaseController } from './BaseController';
import { TaskService } from '../services/taskService';
import { RequestWithUser } from '../types';

export class TaskBulkController extends BaseController {
  private taskService: TaskService;

  constructor() {
    super();
    this.taskService = new TaskService();
  }

  /**
   * Bulk delete tasks
   * DELETE /api/tasks/bulk
   */
  public bulkDeleteTasks = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { taskIds } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      if (!this.validateRequiredFields(req.body, ['taskIds'], res)) {
        return;
      }

      if (!Array.isArray(taskIds) || taskIds.length === 0) {
        res.status(400).json(this.createErrorResponse('taskIds must be a non-empty array', 400));
        return;
      }

      const result = await TaskService.bulkDeleteTasks(taskIds, userId);
      
      res.status(200).json(this.createSuccessResponse(result, 'Tasks deleted successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };

  /**
   * Bulk update tasks
   * PUT /api/tasks/bulk
   */
  public bulkUpdateTasks = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { taskIds, updates } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      if (!this.validateRequiredFields(req.body, ['taskIds', 'updates'], res)) {
        return;
      }

      if (!Array.isArray(taskIds) || taskIds.length === 0) {
        res.status(400).json(this.createErrorResponse('taskIds must be a non-empty array', 400));
        return;
      }

      const result = await TaskService.bulkUpdateTasks(taskIds, updates, userId);
      
      res.status(200).json(this.createSuccessResponse(result, 'Tasks updated successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };

  /**
   * Bulk move tasks to project
   * PUT /api/tasks/bulk/move
   */
  public bulkMoveTasks = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { taskIds, projectId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      if (!this.validateRequiredFields(req.body, ['taskIds', 'projectId'], res)) {
        return;
      }

      if (!Array.isArray(taskIds) || taskIds.length === 0) {
        res.status(400).json(this.createErrorResponse('taskIds must be a non-empty array', 400));
        return;
      }

      const projectIdNum = this.validateId(projectId.toString(), res);
      if (projectIdNum === null) return;

      const result = await TaskService.bulkMoveTasks(taskIds, projectIdNum, userId);
      
      res.status(200).json(this.createSuccessResponse(result, 'Tasks moved successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };

  /**
   * Bulk complete tasks
   * PUT /api/tasks/bulk/complete
   */
  public bulkCompleteTasks = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { taskIds } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      if (!this.validateRequiredFields(req.body, ['taskIds'], res)) {
        return;
      }

      if (!Array.isArray(taskIds) || taskIds.length === 0) {
        res.status(400).json(this.createErrorResponse('taskIds must be a non-empty array', 400));
        return;
      }

      const result = await TaskService.bulkCompleteTasks(taskIds, userId);
      
      res.status(200).json(this.createSuccessResponse(result, 'Tasks completed successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };

  /**
   * Bulk reopen tasks
   * PUT /api/tasks/bulk/reopen
   */
  public bulkReopenTasks = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { taskIds } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      if (!this.validateRequiredFields(req.body, ['taskIds'], res)) {
        return;
      }

      if (!Array.isArray(taskIds) || taskIds.length === 0) {
        res.status(400).json(this.createErrorResponse('taskIds must be a non-empty array', 400));
        return;
      }

      const result = await TaskService.bulkReopenTasks(taskIds, userId);
      
      res.status(200).json(this.createSuccessResponse(result, 'Tasks reopened successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };

  /**
   * Get bulk operation status
   * GET /api/tasks/bulk/status/:operationId
   */
  public getBulkOperationStatus = async (req: RequestWithUser, res: Response): Promise<void> => {
    try {
      const { operationId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(this.createErrorResponse('Unauthorized', 401));
        return;
      }

      const result = await TaskService.getBulkOperationStatus(operationId!);
      
      res.status(200).json(this.createSuccessResponse(result, 'Bulk operation status retrieved successfully'));
    } catch (error) {
      res.status(500).json(this.createErrorResponse('Internal server error', 500));
    }
  };
}
