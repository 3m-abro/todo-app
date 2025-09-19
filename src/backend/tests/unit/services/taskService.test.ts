import { TaskService } from '../../../src/services/taskService';
import { PrismaClient } from '@prisma/client';

// Mock Prisma
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    task: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    subtask: {
      createMany: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  })),
}));

describe('TaskService', () => {
  let taskService: TaskService;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = new PrismaClient() as jest.Mocked<PrismaClient>;
    taskService = new TaskService();
    // @ts-ignore
    taskService.prisma = mockPrisma;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getTasks', () => {
    it('should return tasks for user', async () => {
      const mockTasks = [
        {
          id: 1,
          title: 'Test Task 1',
          description: 'Description 1',
          status: 'open',
          priority: 'medium',
          completed: false,
          userId: 1,
          createdAt: new Date('2023-01-01T00:00:00Z'),
          updatedAt: new Date('2023-01-01T00:00:00Z'),
          subtasks: [],
        },
        {
          id: 2,
          title: 'Test Task 2',
          description: 'Description 2',
          status: 'in_progress',
          priority: 'high',
          completed: false,
          userId: 1,
          createdAt: new Date('2023-01-02T00:00:00Z'),
          updatedAt: new Date('2023-01-02T00:00:00Z'),
          subtasks: [],
        },
      ];

      mockPrisma.task.findMany.mockResolvedValue(mockTasks);

      const result = await taskService.getTasks(1, 'open');

      expect(result).toEqual(mockTasks);
      expect(mockPrisma.task.findMany).toHaveBeenCalledWith({
        where: {
          userId: 1,
          status: 'open',
        },
        include: {
          subtasks: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });

    it('should return all tasks when no status filter', async () => {
      const mockTasks = [
        {
          id: 1,
          title: 'Test Task',
          description: 'Description',
          status: 'open',
          priority: 'medium',
          completed: false,
          userId: 1,
          createdAt: new Date('2023-01-01T00:00:00Z'),
          updatedAt: new Date('2023-01-01T00:00:00Z'),
          subtasks: [],
        },
      ];

      mockPrisma.task.findMany.mockResolvedValue(mockTasks);

      const result = await taskService.getTasks(1);

      expect(result).toEqual(mockTasks);
      expect(mockPrisma.task.findMany).toHaveBeenCalledWith({
        where: {
          userId: 1,
        },
        include: {
          subtasks: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  });

  describe('getTaskById', () => {
    it('should return task by id', async () => {
      const mockTask = {
        id: 1,
        title: 'Test Task',
        description: 'Description',
        status: 'open',
        priority: 'medium',
        completed: false,
        userId: 1,
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-01T00:00:00Z'),
        subtasks: [],
      };

      mockPrisma.task.findUnique.mockResolvedValue(mockTask);

      const result = await taskService.getTaskById(1, 1);

      expect(result).toEqual(mockTask);
      expect(mockPrisma.task.findUnique).toHaveBeenCalledWith({
        where: {
          id: 1,
          userId: 1,
        },
        include: {
          subtasks: true,
        },
      });
    });

    it('should throw error when task not found', async () => {
      mockPrisma.task.findUnique.mockResolvedValue(null);

      await expect(taskService.getTaskById(999, 1)).rejects.toThrow('Task not found');
    });
  });

  describe('createTask', () => {
    it('should create task successfully', async () => {
      const taskData = {
        title: 'New Task',
        description: 'New Description',
        status: 'open',
        priority: 'medium',
        subtasks: [
          { title: 'Subtask 1', description: 'Subtask 1 Description' },
          { title: 'Subtask 2', description: 'Subtask 2 Description' },
        ],
      };

      const createdTask = {
        id: 1,
        ...taskData,
        completed: false,
        userId: 1,
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-01T00:00:00Z'),
        subtasks: [],
      };

      mockPrisma.task.create.mockResolvedValue(createdTask);
      mockPrisma.subtask.createMany.mockResolvedValue({ count: 2 });

      const result = await taskService.createTask(taskData, 1);

      expect(result).toEqual(createdTask);
      expect(mockPrisma.task.create).toHaveBeenCalledWith({
        data: {
          title: taskData.title,
          description: taskData.description,
          status: taskData.status,
          priority: taskData.priority,
          userId: 1,
        },
        include: {
          subtasks: true,
        },
      });
      expect(mockPrisma.subtask.createMany).toHaveBeenCalledWith({
        data: [
          { ...taskData.subtasks[0], taskId: 1 },
          { ...taskData.subtasks[1], taskId: 1 },
        ],
      });
    });
  });

  describe('updateTask', () => {
    it('should update task successfully', async () => {
      const updateData = {
        title: 'Updated Task',
        status: 'in_progress',
      };

      const updatedTask = {
        id: 1,
        title: 'Updated Task',
        description: 'Description',
        status: 'in_progress',
        priority: 'medium',
        completed: false,
        userId: 1,
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-01T00:00:00Z'),
        subtasks: [],
      };

      mockPrisma.task.update.mockResolvedValue(updatedTask);

      const result = await taskService.updateTask(1, updateData, 1);

      expect(result).toEqual(updatedTask);
      expect(mockPrisma.task.update).toHaveBeenCalledWith({
        where: {
          id: 1,
          userId: 1,
        },
        data: updateData,
        include: {
          subtasks: true,
        },
      });
    });

    it('should throw error when task not found', async () => {
      mockPrisma.task.update.mockRejectedValue(new Error('Record to update not found'));

      await expect(taskService.updateTask(999, { title: 'Updated' }, 1)).rejects.toThrow('Task not found');
    });
  });

  describe('deleteTask', () => {
    it('should delete task successfully', async () => {
      mockPrisma.task.delete.mockResolvedValue({
        id: 1,
        title: 'Deleted Task',
        description: 'Description',
        status: 'open',
        priority: 'medium',
        completed: false,
        userId: 1,
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-01T00:00:00Z'),
      });

      await taskService.deleteTask(1, 1);

      expect(mockPrisma.task.delete).toHaveBeenCalledWith({
        where: {
          id: 1,
          userId: 1,
        },
      });
    });

    it('should throw error when task not found', async () => {
      mockPrisma.task.delete.mockRejectedValue(new Error('Record to delete does not exist'));

      await expect(taskService.deleteTask(999, 1)).rejects.toThrow('Task not found');
    });
  });
});
