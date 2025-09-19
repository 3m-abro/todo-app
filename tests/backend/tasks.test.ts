import request from 'supertest';
import app from '../../src/backend/src/index';
import { prisma } from '../../src/backend/src/config/database';

// Mock Prisma for testing
jest.mock('../../src/backend/src/config/database', () => ({
  prisma: {
    task: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  },
}));

// Mock JWT verification
jest.mock('../../src/backend/src/middleware/auth', () => ({
  authenticateToken: (req: any, res: any, next: any) => {
    req.user = { id: 1, email: 'test@example.com' };
    next();
  },
}));

describe('Tasks API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/tasks', () => {
    it('should get all tasks for user', async () => {
      const mockTasks = [
        {
          id: 1,
          userId: 1,
          title: 'Test Task 1',
          description: 'Test Description 1',
          completed: false,
          priority: 'medium',
          dueDate: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 2,
          userId: 1,
          title: 'Test Task 2',
          description: 'Test Description 2',
          completed: true,
          priority: 'high',
          dueDate: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prisma.task.findMany as jest.Mock).mockResolvedValue(mockTasks);

      const response = await request(app)
        .get('/api/tasks')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Tasks retrieved successfully');
      expect(response.body.data).toHaveLength(2);
      expect(response.body.count).toBe(2);
    });

    it('should filter tasks by completion status', async () => {
      const mockTasks = [
        {
          id: 1,
          userId: 1,
          title: 'Completed Task',
          description: 'This task is completed',
          completed: true,
          priority: 'medium',
          dueDate: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prisma.task.findMany as jest.Mock).mockResolvedValue(mockTasks);

      const response = await request(app)
        .get('/api/tasks?completed=true')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].completed).toBe(true);
    });

    it('should filter tasks by priority', async () => {
      const mockTasks = [
        {
          id: 1,
          userId: 1,
          title: 'High Priority Task',
          description: 'This is a high priority task',
          completed: false,
          priority: 'high',
          dueDate: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prisma.task.findMany as jest.Mock).mockResolvedValue(mockTasks);

      const response = await request(app)
        .get('/api/tasks?priority=high')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].priority).toBe('high');
    });

    it('should search tasks by title', async () => {
      const mockTasks = [
        {
          id: 1,
          userId: 1,
          title: 'Important Task',
          description: 'This is an important task',
          completed: false,
          priority: 'medium',
          dueDate: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prisma.task.findMany as jest.Mock).mockResolvedValue(mockTasks);

      const response = await request(app)
        .get('/api/tasks?search=Important')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toContain('Important');
    });
  });

  describe('POST /api/tasks', () => {
    it('should create a new task', async () => {
      const taskData = {
        title: 'New Task',
        description: 'New Task Description',
        priority: 'high',
      };

      const mockTask = {
        id: 1,
        userId: 1,
        ...taskData,
        completed: false,
        dueDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prisma.task.create as jest.Mock).mockResolvedValue(mockTask);

      const response = await request(app)
        .post('/api/tasks')
        .send(taskData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Task created successfully');
      expect(response.body.data.title).toBe(taskData.title);
      expect(response.body.data.description).toBe(taskData.description);
      expect(response.body.data.priority).toBe(taskData.priority);
    });

    it('should return 400 for invalid task data', async () => {
      const invalidTaskData = {
        title: '', // Empty title should fail validation
        description: 'Valid description',
      };

      const response = await request(app)
        .post('/api/tasks')
        .send(invalidTaskData)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });

    it('should return 400 for title with invalid characters', async () => {
      const invalidTaskData = {
        title: '<script>alert("xss")</script>',
        description: 'Valid description',
      };

      const response = await request(app)
        .post('/api/tasks')
        .send(invalidTaskData)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });

    it('should return 400 for description exceeding length limit', async () => {
      const invalidTaskData = {
        title: 'Valid Title',
        description: 'a'.repeat(1001), // Exceeds 1000 character limit
      };

      const response = await request(app)
        .post('/api/tasks')
        .send(invalidTaskData)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });
  });

  describe('PUT /api/tasks/:id', () => {
    it('should update a task', async () => {
      const taskId = 1;
      const updateData = {
        title: 'Updated Task Title',
        completed: true,
      };

      const mockTask = {
        id: taskId,
        userId: 1,
        title: updateData.title,
        description: 'Original Description',
        completed: updateData.completed,
        priority: 'medium',
        dueDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prisma.task.findFirst as jest.Mock).mockResolvedValue({
        id: taskId,
        userId: 1,
        title: 'Original Title',
        description: 'Original Description',
        completed: false,
        priority: 'medium',
        dueDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      (prisma.task.update as jest.Mock).mockResolvedValue(mockTask);

      const response = await request(app)
        .put(`/api/tasks/${taskId}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Task updated successfully');
      expect(response.body.data.title).toBe(updateData.title);
      expect(response.body.data.completed).toBe(updateData.completed);
    });

    it('should return 404 for non-existent task', async () => {
      const taskId = 999;
      const updateData = {
        title: 'Updated Task Title',
      };

      (prisma.task.findFirst as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .put(`/api/tasks/${taskId}`)
        .send(updateData)
        .expect(404);

      expect(response.body.error).toBe('Client Error');
      expect(response.body.message).toBe('Task not found');
    });

    it('should return 400 for invalid task ID', async () => {
      const response = await request(app)
        .put('/api/tasks/invalid-id')
        .send({ title: 'Updated Title' })
        .expect(400);

      expect(response.body.error).toBe('Client Error');
      expect(response.body.message).toBe('Invalid task ID');
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should delete a task', async () => {
      const taskId = 1;

      (prisma.task.findFirst as jest.Mock).mockResolvedValue({
        id: taskId,
        userId: 1,
        title: 'Task to Delete',
        description: 'This task will be deleted',
        completed: false,
        priority: 'medium',
        dueDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      (prisma.task.delete as jest.Mock).mockResolvedValue({});

      const response = await request(app)
        .delete(`/api/tasks/${taskId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Task deleted successfully');
    });

    it('should return 404 for non-existent task', async () => {
      const taskId = 999;

      (prisma.task.findFirst as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .delete(`/api/tasks/${taskId}`)
        .expect(404);

      expect(response.body.error).toBe('Client Error');
      expect(response.body.message).toBe('Task not found');
    });
  });

  describe('GET /api/tasks/stats', () => {
    it('should get task statistics', async () => {
      const mockStats = {
        total: 10,
        completed: 6,
        pending: 4,
        overdue: 2,
      };

      (prisma.task.count as jest.Mock)
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(6)  // completed
        .mockResolvedValueOnce(4)  // pending
        .mockResolvedValueOnce(2); // overdue

      const response = await request(app)
        .get('/api/tasks/stats')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockStats);
    });
  });
});
