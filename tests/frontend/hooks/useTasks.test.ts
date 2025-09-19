import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from 'react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useTasks } from '../../../src/frontend/src/hooks/useTasks';
import { apiService } from '../../../src/frontend/src/services/api';
import { Task, TaskStats } from '../../../src/frontend/src/types';

// Mock the API service
vi.mock('../../../src/frontend/src/services/api', () => ({
  apiService: {
    getTasks: vi.fn(),
    getTaskStats: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  },
}));

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const mockTasks: Task[] = [
  {
    id: 1,
    userId: 1,
    title: 'Test Task 1',
    description: 'Test Description 1',
    completed: false,
    priority: 'medium',
    dueDate: '2024-12-25T00:00:00.000Z',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: 2,
    userId: 1,
    title: 'Test Task 2',
    description: 'Test Description 2',
    completed: true,
    priority: 'high',
    dueDate: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  },
];

const mockStats: TaskStats = {
  total: 2,
  completed: 1,
  pending: 1,
  overdue: 0,
};

describe('useTasks Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch tasks successfully', async () => {
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
      expect(result.current.stats).toEqual(mockStats);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  it('should handle task fetching error', async () => {
    const error = new Error('Failed to fetch tasks');
    (apiService.getTasks as any).mockRejectedValue(error);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual([]);
      expect(result.current.error).toBe('Failed to fetch tasks');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should create task successfully', async () => {
    const newTask = {
      title: 'New Task',
      description: 'New Description',
      priority: 'high' as const,
    };

    const createdTask = {
      id: 3,
      userId: 1,
      ...newTask,
      completed: false,
      dueDate: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    };

    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.createTask as any).mockResolvedValue(createdTask);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      await result.current.createTask(newTask);
    });

    expect(apiService.createTask).toHaveBeenCalledWith(newTask);
  });

  it('should handle task creation error', async () => {
    const error = new Error('Failed to create task');
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.createTask as any).mockRejectedValue(error);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      try {
        await result.current.createTask({
          title: 'New Task',
          description: 'New Description',
        });
      } catch (e) {
        // Expected to throw
      }
    });

    expect(apiService.createTask).toHaveBeenCalled();
  });

  it('should update task successfully', async () => {
    const updateData = {
      title: 'Updated Task',
      completed: true,
    };

    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.updateTask as any).mockResolvedValue({ ...mockTasks[0], ...updateData });

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      await result.current.updateTask(1, updateData);
    });

    expect(apiService.updateTask).toHaveBeenCalledWith(1, updateData);
  });

  it('should handle task update error', async () => {
    const error = new Error('Failed to update task');
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.updateTask as any).mockRejectedValue(error);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      try {
        await result.current.updateTask(1, { title: 'Updated Task' });
      } catch (e) {
        // Expected to throw
      }
    });

    expect(apiService.updateTask).toHaveBeenCalled();
  });

  it('should delete task successfully', async () => {
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.deleteTask as any).mockResolvedValue(undefined);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      await result.current.deleteTask(1);
    });

    expect(apiService.deleteTask).toHaveBeenCalledWith(1);
  });

  it('should handle task deletion error', async () => {
    const error = new Error('Failed to delete task');
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.deleteTask as any).mockRejectedValue(error);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      try {
        await result.current.deleteTask(1);
      } catch (e) {
        // Expected to throw
      }
    });

    expect(apiService.deleteTask).toHaveBeenCalledWith(1);
  });

  it('should toggle task successfully', async () => {
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.updateTask as any).mockResolvedValue({ ...mockTasks[0], completed: true });

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      await result.current.toggleTask(1);
    });

    expect(apiService.updateTask).toHaveBeenCalledWith(1, { completed: true });
  });

  it('should handle task toggle error', async () => {
    const error = new Error('Failed to toggle task');
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.updateTask as any).mockRejectedValue(error);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      try {
        await result.current.toggleTask(1);
      } catch (e) {
        // Expected to throw
      }
    });

    expect(apiService.updateTask).toHaveBeenCalled();
  });

  it('should refetch tasks successfully', async () => {
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    await act(async () => {
      await result.current.refetchTasks();
    });

    expect(apiService.getTasks).toHaveBeenCalledTimes(2);
  });

  it('should show loading states during mutations', async () => {
    (apiService.getTasks as any).mockResolvedValue(mockTasks);
    (apiService.getTaskStats as any).mockResolvedValue(mockStats);
    (apiService.createTask as any).mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    const { result } = renderHook(() => useTasks(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.tasks).toEqual(mockTasks);
    });

    act(() => {
      result.current.createTask({
        title: 'New Task',
        description: 'New Description',
      });
    });

    expect(result.current.isCreating).toBe(true);

    await waitFor(() => {
      expect(result.current.isCreating).toBe(false);
    });
  });
});
