import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { authenticateToken } from '../middleware/auth';
import { validateRequest, createTaskSchema, updateTaskSchema } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

// Validation schemas
const reorderTasksSchema = Joi.object({
  taskIds: Joi.array().items(Joi.number().integer().positive()).min(1).required(),
  status: Joi.string().valid('open', 'in_progress', 'complete').required(),
});

const createSubtaskSchema = Joi.object({
  title: Joi.string().min(1).max(255).required(),
});

const updateSubtaskSchema = Joi.object({
  title: Joi.string().min(1).max(255).optional(),
  completed: Joi.boolean().optional(),
});

// All task routes require authentication
router.use(authenticateToken);

// Task CRUD operations
router.get('/', TaskController.getTasks as any);
router.get('/stats', TaskController.getTaskStats as any);
router.get('/search', TaskController.searchTasks as any);
router.get('/export', TaskController.exportTasks as any);
router.get('/project/:projectId', TaskController.getTasksByProject as any);
router.get('/:id', TaskController.getTaskById as any);
router.post('/', validateRequest(createTaskSchema), TaskController.createTask as any);
router.post('/bulk', TaskController.bulkTaskOperation as any);
router.put('/reorder', validateRequest(reorderTasksSchema), TaskController.reorderTasks as any);
router.put('/:id', validateRequest(updateTaskSchema), TaskController.updateTask as any);
router.delete('/:id', TaskController.deleteTask as any);

// Status management routes
router.get('/status/:status', TaskController.getTasksByStatus as any);
router.get('/:id/status-history', TaskController.getStatusHistory as any);
router.get('/stats/status', TaskController.getStatusStats as any);
router.put('/bulk/status', TaskController.bulkUpdateStatus as any);

// Validation schemas for new endpoints
const searchTasksSchema = Joi.object({
  query: Joi.string().min(1).max(100).required(),
});

const bulkOperationSchema = Joi.object({
  taskIds: Joi.array().items(Joi.number().integer().positive()).min(1).required(),
  operation: Joi.string().valid('delete', 'complete', 'incomplete', 'move_to_project').required(),
  projectId: Joi.number().integer().positive().optional(),
});

const updateTimeSpentSchema = Joi.object({
  timeSpent: Joi.number().integer().min(0).required(),
});

const updateStatusSchema = Joi.object({
  status: Joi.string().valid('open', 'in_progress', 'complete').required(),
  reason: Joi.string().max(500).optional(),
  notify: Joi.boolean().optional(),
});

const bulkStatusUpdateSchema = Joi.object({
  taskIds: Joi.array().items(Joi.number().integer().positive()).min(1).required(),
  status: Joi.string().valid('open', 'in_progress', 'complete').required(),
  reason: Joi.string().max(500).optional(),
});

const updateTaskOrderSchema = Joi.object({
  order: Joi.number().integer().min(0).required(),
});

// Apply validation to new routes
router.get('/search', validateRequest(searchTasksSchema, 'query'), TaskController.searchTasks as any);
router.post('/bulk', validateRequest(bulkOperationSchema), TaskController.bulkTaskOperation as any);
router.put('/:id/status', validateRequest(updateStatusSchema), TaskController.updateTaskStatus as any);
router.put('/:id/time', validateRequest(updateTimeSpentSchema), TaskController.updateTimeSpent as any);
router.put('/:id/order', validateRequest(updateTaskOrderSchema), TaskController.updateTaskOrder as any);
router.put('/bulk/status', validateRequest(bulkStatusUpdateSchema), TaskController.bulkUpdateStatus as any);

// Subtask routes
router.get('/:id/subtasks', TaskController.getSubtasks as any);
router.post('/:id/subtasks', validateRequest(createSubtaskSchema), TaskController.createSubtask as any);
router.put('/:id/subtasks/:subtaskId', validateRequest(updateSubtaskSchema), TaskController.updateSubtask as any);
router.delete('/:id/subtasks/:subtaskId', TaskController.deleteSubtask as any);

export default router;
