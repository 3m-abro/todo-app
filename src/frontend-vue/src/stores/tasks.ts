import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Task, CreateTaskRequest, UpdateTaskRequest } from '@/types'
import { api } from '@/utils/api'

export const useTasksStore = defineStore('tasks', () => {
  const tasks = ref<Task[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const searchQuery = ref('')
  const statusFilter = ref<string | null>(null)
  const priorityFilter = ref<string | null>(null)
  const projectFilter = ref<number | null>(null)

  const filteredTasks = computed(() => {
    let filtered = Array.isArray(tasks.value) ? tasks.value : []

    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      filtered = filtered.filter(task =>
        task.title.toLowerCase().includes(query) ||
        task.description?.toLowerCase().includes(query)
      )
    }

    if (statusFilter.value) {
      filtered = filtered.filter(task => task.status === statusFilter.value)
    }

    if (priorityFilter.value) {
      filtered = filtered.filter(task => task.priority === priorityFilter.value)
    }

    if (projectFilter.value) {
      filtered = filtered.filter(task => task.projectId === projectFilter.value)
    }

    return filtered
  })

  const tasksByStatus = computed(() => {
    const grouped = {
      open: [] as Task[],
      in_progress: [] as Task[],
      complete: [] as Task[]
    }

    if (Array.isArray(filteredTasks.value)) {
      filteredTasks.value.forEach(task => {
        const status = task.status as keyof typeof grouped
        if (grouped[status]) {
          grouped[status].push(task)
        } else {
          // Fallback to open for unknown statuses
          grouped.open.push(task)
        }
      })
    }

    return grouped
  })

  const fetchTasks = async () => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.get<any>('/tasks')
      tasks.value = response.data.data || []
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to fetch tasks'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const createTask = async (taskData: CreateTaskRequest) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.post<any>('/tasks', taskData)
      const newTask = response.data.data
      tasks.value.push(newTask)
      return newTask
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to create task'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const updateTask = async (id: number, taskData: UpdateTaskRequest) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.put<any>(`/tasks/${id}`, taskData)
      const updatedTask = response.data.data
      const index = tasks.value.findIndex(task => task.id === id)
      if (index !== -1) {
        tasks.value[index] = updatedTask
      }
      return updatedTask
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to update task'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const deleteTask = async (id: number) => {
    try {
      isLoading.value = true
      error.value = null

      await api.delete(`/tasks/${id}`)
      tasks.value = tasks.value.filter(task => task.id !== id)
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to delete task'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const toggleTask = async (id: number) => {
    const task = tasks.value.find(t => t.id === id)
    if (!task) return

    return updateTask(id, { completed: !task.completed })
  }

  const reorderTasks = async (taskIds: number[], status: string) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.put<any>('/tasks/reorder', {
        taskIds,
        status
      })
      
      // Refresh tasks from backend to get the correct order
      await fetchTasks()
      
      return response.data.data
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to reorder tasks'
      throw err
    } finally {
      isLoading.value = false
    }
  }


  const setSearchQuery = (query: string) => {
    searchQuery.value = query
  }

  const setStatusFilter = (status: string | null) => {
    statusFilter.value = status
  }

  const setPriorityFilter = (priority: string | null) => {
    priorityFilter.value = priority
  }

  const setProjectFilter = (projectId: number | null) => {
    projectFilter.value = projectId
  }

  const clearFilters = () => {
    searchQuery.value = ''
    statusFilter.value = null
    priorityFilter.value = null
    projectFilter.value = null
  }

  const clearError = () => {
    error.value = null
  }

  return {
    tasks,
    isLoading,
    error,
    searchQuery,
    statusFilter,
    priorityFilter,
    projectFilter,
    filteredTasks,
    tasksByStatus,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    toggleTask,
    reorderTasks,
    setSearchQuery,
    setStatusFilter,
    setPriorityFilter,
    setProjectFilter,
    clearFilters,
    clearError
  }
})
