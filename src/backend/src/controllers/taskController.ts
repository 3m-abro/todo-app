import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { TaskService } from '../services/taskService';
import { StatusService } from '../services/statusService';
import { RequestWithUser } from '../types';
import { BaseController } from './BaseController';

export class TaskController extends BaseController {
  static getTasks = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const { completed, priority, search } = req.query as any;

    const filters: any = {};
    if (completed !== undefined) {
      filters.completed = completed === 'true';
    }
    if (priority) {
      filters.priority = priority;
    }
    if (search) {
      filters.search = search as string;
    }

    const result = await TaskService.getTasks(userId, filters);
    
    res.status(200).json({
      success: true,
      message: 'Tasks retrieved successfully',
      data: result.tasks,
      count: result.tasks.length,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
      },
    });
  });

  static getTaskById = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const userId = req.user!.id;
    const taskId = TaskController.prototype.validateId(id, res);

    if (!taskId) return;

    const task = await TaskService.getTaskById(taskId, userId);
    
    return res.status(200).json(
      TaskController.prototype.createSuccessResponse(task, 'Task retrieved successfully')
    );
  });

  static createTask = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const task = await TaskService.createTask(req.body, userId);
    
    return res.status(201).json(
      TaskController.prototype.createSuccessResponse(task, 'Task created successfully', 201)
    );
  });

  static updateTask = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const userId = req.user!.id;
    const taskId = TaskController.prototype.validateId(id, res);

    if (!taskId) return;

    const task = await TaskService.updateTask(taskId, req.body, userId);
    
    return res.status(200).json(
      TaskController.prototype.createSuccessResponse(task, 'Task updated successfully')
    );
  });

  static updateTaskStatus = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const { status, reason, notify } = req.body;
    const userId = req.user!.id;
    const taskId = TaskController.prototype.validateId(id, res);

    if (!taskId) return;

    // Validate status
    const validStatuses = ['open', 'in_progress', 'complete'];
    if (!TaskController.prototype.validateEnum(status, validStatuses, 'status', res)) {
      return;
    }

    const task = await StatusService.updateTaskStatus(taskId, userId, {
      status,
      reason,
      notify: notify || false,
    });
    
    return res.status(200).json(
      TaskController.prototype.createSuccessResponse(task, 'Task status updated successfully')
    );
  });

  static deleteTask = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const userId = req.user!.id;
    const taskId = TaskController.prototype.validateId(id, res);

    if (!taskId) return;

    await TaskService.deleteTask(taskId, userId);
    
    return res.status(200).json(
      TaskController.prototype.createSuccessResponse(null, 'Task deleted successfully')
    );
  });

  static getTaskStats = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const stats = await TaskService.getTaskStats(userId);
    
    return res.status(200).json(
      TaskController.prototype.createSuccessResponse(stats, 'Task statistics retrieved successfully')
    );
  });

  static searchTasks = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const { query } = req.query as any;

    if (!TaskController.prototype.validateRequiredFields({ query }, ['query'], res)) {
      return;
    }

    const tasks = await TaskService.searchTasks(userId, query);
    
    return res.status(200).json(
      TaskController.prototype.createSuccessResponse(
        tasks, 
        'Search results retrieved successfully'
      )
    );
  });

  static getTasksByProject = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const { projectId } = req.params as any;
    const projectIdNum = TaskController.prototype.validateId(projectId, res);

    if (!projectIdNum) return;

    const tasks = await TaskService.getTasksByProject(userId, projectIdNum);
    
    return res.status(200).json(
      TaskController.prototype.createSuccessResponse(
        tasks, 
        'Project tasks retrieved successfully'
      )
    );
  });

  static bulkTaskOperation = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const { taskIds, operation, projectId } = req.body;

    const success = await TaskService.bulkTaskOperation(
      { taskIds, operation, projectId },
      userId
    );
    
    return res.status(200).json({
      success: true,
      message: `Bulk ${operation} operation completed successfully`,
    });
  });

  static updateTimeSpent = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const { timeSpent } = req.body;
    const userId = req.user!.id;
    const taskId = parseInt(id, 10);

    if (isNaN(taskId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID',
      });
    }

    const task = await TaskService.updateTimeSpent(taskId, timeSpent, userId);
    
    return res.status(200).json({
      success: true,
      message: 'Time spent updated successfully',
      data: task,
    });
  });

  static exportTasks = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const { completed, projectId } = req.query as any;

    const filters: any = {};
    if (completed !== undefined) {
      filters.completed = completed === 'true';
    }
    if (projectId) {
      filters.projectId = parseInt(projectId, 10);
    }

    const tasksJson = await TaskService.exportTasks(userId, filters);
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=tasks.json');
    
    return res.status(200).send(tasksJson);
  });

  // Status management endpoints
  static getTasksByStatus = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const { status } = req.params as any;
    const { projectId } = req.query as any;

    const validStatuses = ['open', 'in_progress', 'complete'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: open, in_progress, complete',
        statusCode: 400,
        timestamp: new Date().toISOString(),
      });
    }

    const tasks = await StatusService.getTasksByStatus(
      userId,
      status,
      projectId ? parseInt(projectId, 10) : undefined
    );

    return res.status(200).json({
      success: true,
      message: `Tasks with status '${status}' retrieved successfully`,
      data: tasks,
    });
  });

  static getStatusHistory = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const userId = req.user!.id;
    const taskId = parseInt(id, 10);

    if (isNaN(taskId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID',
        statusCode: 400,
        timestamp: new Date().toISOString(),
      });
    }

    const history = await StatusService.getStatusHistory(taskId, userId);

    return res.status(200).json({
      success: true,
      message: 'Status history retrieved successfully',
      data: history,
    });
  });

  static getStatusStats = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const { projectId } = req.query as any;

    const stats = await StatusService.getStatusStats(
      userId,
      projectId ? parseInt(projectId, 10) : undefined
    );

    return res.status(200).json({
      success: true,
      message: 'Status statistics retrieved successfully',
      data: stats,
    });
  });

  static bulkUpdateStatus = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { taskIds, status, reason } = req.body;
    const userId = req.user!.id;

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'taskIds must be a non-empty array',
        statusCode: 400,
        timestamp: new Date().toISOString(),
      });
    }

    const validStatuses = ['open', 'in_progress', 'complete'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: open, in_progress, complete',
        statusCode: 400,
        timestamp: new Date().toISOString(),
      });
    }

    const result = await StatusService.bulkUpdateStatus(taskIds, userId, status, reason);

    return res.status(200).json({
      success: true,
      message: 'Bulk status update completed successfully',
      data: result,
    });
  });

  static updateTaskOrder = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const { order } = req.body;
    const userId = req.user!.id;
    const taskId = parseInt(id, 10);

    if (isNaN(taskId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID',
        statusCode: 400,
        timestamp: new Date().toISOString(),
      });
    }

    if (typeof order !== 'number' || order < 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order. Must be a non-negative number',
        statusCode: 400,
        timestamp: new Date().toISOString(),
      });
    }

    const task = await TaskService.updateTaskOrder(taskId, order, userId);

    return res.status(200).json({
      success: true,
      message: 'Task order updated successfully',
      data: task,
    });
  });

  static reorderTasks = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { taskIds, status } = req.body;
    const userId = req.user!.id;

    // Joi validation should have already validated the input, so we can trust it
    const tasks = await TaskService.reorderTasks(taskIds, status, userId);

    return res.status(200).json({
      success: true,
      message: 'Tasks reordered successfully',
      data: tasks,
    });
  });

  // Subtask methods
  static getSubtasks = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Task ID is required',
      });
      return;
    }

    const subtasks = await TaskService.getSubtasks(parseInt(id), userId);

    res.status(200).json({
      success: true,
      message: 'Subtasks retrieved successfully',
      data: subtasks,
    });
  });

  static createSubtask = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params;
    const { title } = req.body;
    const userId = req.user!.id;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Task ID is required',
      });
      return;
    }

    const subtask = await TaskService.createSubtask(parseInt(id), title, userId);

    res.status(201).json({
      success: true,
      message: 'Subtask created successfully',
      data: subtask,
    });
  });

  static updateSubtask = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id, subtaskId } = req.params;
    const updates = req.body;
    const userId = req.user!.id;

    if (!id || !subtaskId) {
      res.status(400).json({
        success: false,
        message: 'Task ID and Subtask ID are required',
      });
      return;
    }

    const subtask = await TaskService.updateSubtask(parseInt(id), parseInt(subtaskId), updates, userId);

    res.status(200).json({
      success: true,
      message: 'Subtask updated successfully',
      data: subtask,
    });
  });

  static deleteSubtask = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id, subtaskId } = req.params;
    const userId = req.user!.id;

    if (!id || !subtaskId) {
      res.status(400).json({
        success: false,
        message: 'Task ID and Subtask ID are required',
      });
      return;
    }

    await TaskService.deleteSubtask(parseInt(id), parseInt(subtaskId), userId);

    res.status(200).json({
      success: true,
      message: 'Subtask deleted successfully',
    });
  });
}
