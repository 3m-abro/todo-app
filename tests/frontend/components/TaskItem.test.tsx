import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { TaskItem } from '../../../src/frontend/src/components/TaskItem';
import { Task } from '../../../src/frontend/src/types';

// Mock the date utilities
vi.mock('../../../src/frontend/src/utils/dateUtils', () => ({
  formatDueDate: vi.fn((date) => 'Dec 25, 2024'),
  getDueDateStatus: vi.fn(() => 'upcoming'),
  getPriorityColor: vi.fn((priority) => '#3b82f6'),
  getPriorityLabel: vi.fn((priority) => 'Medium Priority'),
}));

const mockTask: Task = {
  id: 1,
  userId: 1,
  title: 'Test Task',
  description: 'Test Description',
  completed: false,
  priority: 'medium',
  dueDate: '2024-12-25T00:00:00.000Z',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

describe('TaskItem Component', () => {
  const defaultProps = {
    task: mockTask,
    onToggle: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders task information correctly', () => {
    render(<TaskItem {...defaultProps} />);

    expect(screen.getByText('Test Task')).toBeInTheDocument();
    expect(screen.getByText('Test Description')).toBeInTheDocument();
    expect(screen.getByText('Medium Priority')).toBeInTheDocument();
    expect(screen.getByText('Dec 25, 2024')).toBeInTheDocument();
  });

  it('renders completed task with strikethrough', () => {
    const completedTask = { ...mockTask, completed: true };
    render(<TaskItem {...defaultProps} task={completedTask} />);

    const title = screen.getByText('Test Task');
    expect(title).toHaveStyle('text-decoration: line-through');
  });

  it('calls onToggle when checkbox is clicked', () => {
    render(<TaskItem {...defaultProps} />);

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);

    expect(defaultProps.onToggle).toHaveBeenCalledWith(1);
  });

  it('calls onEdit when edit button is clicked', () => {
    render(<TaskItem {...defaultProps} />);

    const editButton = screen.getByLabelText('Edit task "Test Task"');
    fireEvent.click(editButton);

    expect(defaultProps.onEdit).toHaveBeenCalledWith(mockTask);
  });

  it('calls onDelete when delete button is clicked', () => {
    render(<TaskItem {...defaultProps} />);

    const deleteButton = screen.getByLabelText('Delete task "Test Task"');
    fireEvent.click(deleteButton);

    expect(defaultProps.onDelete).toHaveBeenCalledWith(1);
  });

  it('disables delete button when isDeleting is true', () => {
    render(<TaskItem {...defaultProps} isDeleting={true} />);

    const deleteButton = screen.getByLabelText('Delete task "Test Task"');
    expect(deleteButton).toBeDisabled();
  });

  it('disables checkbox when isToggling is true', () => {
    render(<TaskItem {...defaultProps} isToggling={true} />);

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeDisabled();
  });

  it('renders without description when not provided', () => {
    const taskWithoutDescription = { ...mockTask, description: null };
    render(<TaskItem {...defaultProps} task={taskWithoutDescription} />);

    expect(screen.getByText('Test Task')).toBeInTheDocument();
    expect(screen.queryByText('Test Description')).not.toBeInTheDocument();
  });

  it('renders without due date when not provided', () => {
    const taskWithoutDueDate = { ...mockTask, dueDate: null };
    render(<TaskItem {...defaultProps} task={taskWithoutDueDate} />);

    expect(screen.getByText('Test Task')).toBeInTheDocument();
    expect(screen.queryByText('Dec 25, 2024')).not.toBeInTheDocument();
  });

  it('applies correct priority styling', () => {
    const highPriorityTask = { ...mockTask, priority: 'high' as const };
    render(<TaskItem {...defaultProps} task={highPriorityTask} />);

    const priorityBadge = screen.getByText('High Priority');
    expect(priorityBadge).toBeInTheDocument();
  });

  it('handles hover state', async () => {
    render(<TaskItem {...defaultProps} />);

    const taskCard = screen.getByRole('button', { name: /test task/i }).closest('div');
    expect(taskCard).toBeInTheDocument();

    fireEvent.mouseEnter(taskCard!);
    await waitFor(() => {
      expect(taskCard).toHaveStyle('transform: translateY(-1px)');
    });
  });

  it('has proper accessibility attributes', () => {
    render(<TaskItem {...defaultProps} />);

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAttribute('aria-label', 'Mark task "Test Task" as incomplete');

    const editButton = screen.getByLabelText('Edit task "Test Task"');
    expect(editButton).toHaveAttribute('aria-label', 'Edit task "Test Task"');

    const deleteButton = screen.getByLabelText('Delete task "Test Task"');
    expect(deleteButton).toHaveAttribute('aria-label', 'Delete task "Test Task"');
  });

  it('renders with different priority levels', () => {
    const priorities = ['low', 'medium', 'high'] as const;
    
    priorities.forEach(priority => {
      const { unmount } = render(
        <TaskItem {...defaultProps} task={{ ...mockTask, priority }} />
      );
      
      expect(screen.getByText(`${priority.charAt(0).toUpperCase() + priority.slice(1)} Priority`)).toBeInTheDocument();
      unmount();
    });
  });
});
