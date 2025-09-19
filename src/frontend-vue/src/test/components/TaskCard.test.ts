import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import TaskCard from '@/components/TaskCard.vue'

// Mock fetch
global.fetch = vi.fn()

describe('TaskCard', () => {
  let pinia: any

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    vi.clearAllMocks()
  })

  const mockTask = {
    id: 1,
    title: 'Test Task',
    description: 'Test Description',
    completed: false,
    priority: 'medium',
    dueDate: '2024-12-31',
    projectId: 1,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  }

  it('renders task information correctly', () => {
    const wrapper = mount(TaskCard, {
      props: {
        task: mockTask
      },
      global: {
        plugins: [pinia],
      },
    })
    
    expect(wrapper.find('[data-testid="task-title"]').text()).toBe('Test Task')
    expect(wrapper.find('[data-testid="task-description"]').text()).toBe('Test Description')
  })

  it('shows incomplete status for uncompleted task', () => {
    const wrapper = mount(TaskCard, {
      props: {
        task: { ...mockTask, completed: false }
      },
      global: {
        plugins: [pinia],
      },
    })
    
    expect(wrapper.find('[data-testid="task-checkbox"]').attributes('checked')).toBeFalsy()
  })

  it('shows completed status for completed task', () => {
    const wrapper = mount(TaskCard, {
      props: {
        task: { ...mockTask, completed: true }
      },
      global: {
        plugins: [pinia],
      },
    })
    
    expect(wrapper.find('[data-testid="task-checkbox"]').element.checked).toBe(true)
  })

  it('handles task completion toggle', async () => {
    const wrapper = mount(TaskCard, {
      props: {
        task: mockTask
      },
      global: {
        plugins: [pinia],
      },
    })
    
    const checkbox = wrapper.find('[data-testid="task-checkbox"]')
    await checkbox.trigger('change')
    
    // Should emit toggle event
    expect(wrapper.emitted('toggle')).toBeTruthy()
  })

  it('handles task deletion', async () => {
    const wrapper = mount(TaskCard, {
      props: {
        task: mockTask
      },
      global: {
        plugins: [pinia],
      },
    })
    
    const deleteButton = wrapper.find('[data-testid="delete-button"]')
    await deleteButton.trigger('click')
    
    // Should emit delete event
    expect(wrapper.emitted('delete')).toBeTruthy()
  })

  it('shows priority indicator', () => {
    const wrapper = mount(TaskCard, {
      props: {
        task: { ...mockTask, priority: 'high' }
      },
      global: {
        plugins: [pinia],
      },
    })
    
    expect(wrapper.find('[data-testid="priority-indicator"]').exists()).toBe(true)
  })

  it('shows due date when available', () => {
    const wrapper = mount(TaskCard, {
      props: {
        task: mockTask
      },
      global: {
        plugins: [pinia],
      },
    })
    
    expect(wrapper.find('[data-testid="due-date"]').exists()).toBe(true)
  })
})
