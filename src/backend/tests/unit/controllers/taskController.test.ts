import request from 'supertest';
import express from 'express';
import { TaskController } from '../../../src/controllers/taskController';
import { TaskService } from '../../../src/services/taskService';
import { AuthService } from '../../../src/services/authService';

// Mock the services
jest.mock('../../../src/services/taskService');
jest.mock('../../../src/services/authService');

const MockedTaskService = TaskService as jest.Mocked<typeof TaskService>;
const MockedAuthService = AuthService as jest.Mocked<typeof AuthService>;

describe('TaskController', () => {
  let app: express.Application;
  let taskController: TaskController;
  let mockTaskService: jest.Mocked<TaskService>;
  let mockAuthService: jest.Mocked<AuthService>;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    
    mockTaskService = new MockedTaskService() as jest.Mocked<TaskService>;
    mockAuthService = new MockedAuthService() as jest.Mocked<AuthService>;
    
    taskController = new TaskController();
    
    // Mock middleware
    app.use((req, res, next) => {
      req.user = { id: 1, email: 'test@example.com' };
      next();
    });
    
    // Mock routes
    app.get('/api/tasks', (req, res) => taskController.getTasks(req, res));
    app.get('/api/tasks/:id', (req, res) => taskController.getTaskById(req, res));
    app.post('/api/tasks', (req, res) => taskController.createTask(req, res));
    app.put('/api/tasks/:id', (req, res) => taskController.updateTask(req, res));
    app.delete('/api/tasks/:id', (req, res) => taskController.deleteTask(req, res));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/tasks', () => {
    it('should return tasks successfully', async () => {
      const mockTasks = [
        {
          id: 1,
          title: 'Test Task',
          description: 'Test Description',
          status: 'open',
          priority: 'medium',
          completed: false,
          userId: 1,
          createdAt: '2023-01-01T00:00:00Z',
          updatedAt: '2023-01-01T00:00:00Z'
        }
      ];

      mockTaskService.getTasks.mockResolvedValue(mockTasks);

      const response = await request(app)
        .get('/api/tasks')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockTasks);
      expect(mockTaskService.getTasks).toHaveBeenCalledWith(1, undefined);
    });

    it('should handle service errors', async () => {
      mockTaskService.getTasks.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .get('/api/tasks')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Internal Server Error');
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('should return task by id successfully', async () => {
      const mockTask = {
        id: 1,
        title: 'Test Task',
        description: 'Test Description',
        status: 'open',
        priority: 'medium',
        completed: false,
        userId: 1,
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z'
      };

      mockTaskService.getTaskById.mockResolvedValue(mockTask);

      const response = await request(app)
        .get('/api/tasks/1')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockTask);
      expect(mockTaskService.getTaskById).toHaveBeenCalledWith(1, 1);
    });

    it('should return 400 for invalid id', async () => {
      const response = await request(app)
        .get('/api/tasks/invalid')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid ID format');
    });

    it('should return 404 for non-existent task', async () => {
      mockTaskService.getTaskById.mockRejectedValue(new Error('Task not found'));

      const response = await request(app)
        .get('/api/tasks/999')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Task not found');
    });
  });

  describe('POST /api/tasks', () => {
    it('should create task successfully', async () => {
      const newTask = {
        title: 'New Task',
        description: 'New Description',
        status: 'open',
        priority: 'medium'
      };

      const createdTask = {
        id: 1,
        ...newTask,
        completed: false,
        userId: 1,
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z'
      };

      mockTaskService.createTask.mockResolvedValue(createdTask);

      const response = await request(app)
        .post('/api/tasks')
        .send(newTask)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(createdTask);
      expect(mockTaskService.createTask).toHaveBeenCalledWith(newTask, 1);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Missing required fields: title');
    });
  });

  describe('PUT /api/tasks/:id', () => {
    it('should update task successfully', async () => {
      const updateData = {
        title: 'Updated Task',
        status: 'in_progress'
      };

      const updatedTask = {
        id: 1,
        ...updateData,
        description: 'Test Description',
        priority: 'medium',
        completed: false,
        userId: 1,
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z'
      };

      mockTaskService.updateTask.mockResolvedValue(updatedTask);

      const response = await request(app)
        .put('/api/tasks/1')
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(updatedTask);
      expect(mockTaskService.updateTask).toHaveBeenCalledWith(1, updateData, 1);
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should delete task successfully', async () => {
      mockTaskService.deleteTask.mockResolvedValue(undefined);

      const response = await request(app)
        .delete('/api/tasks/1')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Task deleted successfully');
      expect(mockTaskService.deleteTask).toHaveBeenCalledWith(1, 1);
    });
  });
});
