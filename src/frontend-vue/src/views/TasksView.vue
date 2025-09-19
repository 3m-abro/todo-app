<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Tasks</h1>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage your tasks and stay organized
          </p>
        </div>
        <button
          @click="showCreateModal = true"
          class="btn-primary"
        >
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Task
        </button>
      </div>

      <!-- Filters -->
      <div class="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Search
            </label>
            <input
              v-model="tasksStore.searchQuery"
              type="text"
              placeholder="Search tasks..."
              class="input"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Status
            </label>
            <select
              v-model="tasksStore.statusFilter"
              class="input"
            >
              <option :value="null">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="complete">Complete</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Priority
            </label>
            <select
              v-model="tasksStore.priorityFilter"
              class="input"
            >
              <option :value="null">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Project
            </label>
            <select
              v-model="tasksStore.projectFilter"
              class="input"
            >
              <option :value="null">All Projects</option>
              <option
                v-for="project in projectsStore.projects"
                :key="project.id"
                :value="project.id"
              >
                {{ project.name }}
              </option>
            </select>
          </div>
        </div>
        <div class="mt-4 flex justify-end">
          <button
            @click="tasksStore.clearFilters()"
            class="btn-secondary btn-sm"
          >
            Clear Filters
          </button>
        </div>
      </div>

      <!-- Kanban Board -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Open Column -->
        <div class="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 class="text-lg font-medium text-gray-900 dark:text-white">
              Open ({{ tasksStore.tasksByStatus.open.length }})
            </h3>
          </div>
          <div class="p-6 min-h-96">
            <div v-if="tasksStore.isLoading" class="space-y-3">
              <div v-for="i in 3" :key="i" class="skeleton h-20"></div>
            </div>
            <div v-else ref="openColumn" class="space-y-4" :class="{ 'opacity-50 pointer-events-none': tasksStore.isLoading }">
              <TaskCard
                v-for="task in tasksStore.tasksByStatus.open"
                :key="task.id"
                :task="task"
                :data-task-id="task.id"
                @toggle="tasksStore.toggleTask"
                @edit="editTask"
                @delete="deleteTask"
              />
              <div v-if="tasksStore.tasksByStatus.open.length === 0" class="text-center py-8">
                <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p class="mt-2 text-sm text-gray-500 dark:text-gray-400">No open tasks</p>
              </div>
            </div>
          </div>
        </div>

        <!-- In Progress Column -->
        <div class="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 class="text-lg font-medium text-gray-900 dark:text-white">
              In Progress ({{ tasksStore.tasksByStatus.in_progress.length }})
            </h3>
          </div>
          <div class="p-6 min-h-96">
            <div v-if="tasksStore.isLoading" class="space-y-3">
              <div v-for="i in 3" :key="i" class="skeleton h-20"></div>
            </div>
            <div v-else ref="inProgressColumn" class="space-y-4" :class="{ 'opacity-50 pointer-events-none': tasksStore.isLoading }">
              <TaskCard
                v-for="task in tasksStore.tasksByStatus.in_progress"
                :key="task.id"
                :task="task"
                :data-task-id="task.id"
                @toggle="tasksStore.toggleTask"
                @edit="editTask"
                @delete="deleteTask"
              />
              <div v-if="tasksStore.tasksByStatus.in_progress.length === 0" class="text-center py-8">
                <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p class="mt-2 text-sm text-gray-500 dark:text-gray-400">No tasks in progress</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Complete Column -->
        <div class="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 class="text-lg font-medium text-gray-900 dark:text-white">
              Complete ({{ tasksStore.tasksByStatus.complete.length }})
            </h3>
          </div>
          <div class="p-6 min-h-96">
            <div v-if="tasksStore.isLoading" class="space-y-3">
              <div v-for="i in 3" :key="i" class="skeleton h-20"></div>
            </div>
            <div v-else ref="completeColumn" class="space-y-4" :class="{ 'opacity-50 pointer-events-none': tasksStore.isLoading }">
              <TaskCard
                v-for="task in tasksStore.tasksByStatus.complete"
                :key="task.id"
                :task="task"
                :data-task-id="task.id"
                @toggle="tasksStore.toggleTask"
                @edit="editTask"
                @delete="deleteTask"
              />
              <div v-if="tasksStore.tasksByStatus.complete.length === 0" class="text-center py-8">
                <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p class="mt-2 text-sm text-gray-500 dark:text-gray-400">No complete tasks</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Create/Edit Task Modal -->
    <TaskModal
      v-if="showCreateModal || editingTask"
      :task="editingTask"
      :is-open="showCreateModal || !!editingTask"
      @close="closeModal"
      @save="saveTask"
    />
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useTasksStore } from '@/stores/tasks'
import { useProjectsStore } from '@/stores/projects'
import AppLayout from '@/components/AppLayout.vue'
import TaskCard from '@/components/TaskCard.vue'
import TaskModal from '@/components/TaskModal.vue'
import { useSortable } from '@vueuse/integrations/useSortable'
import type { Task } from '@/types'

const tasksStore = useTasksStore()
const projectsStore = useProjectsStore()

const showCreateModal = ref(false)
const editingTask = ref<Task | null>(null)

// Refs for drag and drop columns
const openColumn = ref<HTMLElement>()
const inProgressColumn = ref<HTMLElement>()
const completeColumn = ref<HTMLElement>()

const editTask = (task: Task) => {
  editingTask.value = task
}

const deleteTask = async (taskId: number) => {
  if (confirm('Are you sure you want to delete this task?')) {
    await tasksStore.deleteTask(taskId)
  }
}

const saveTask = async (data: CreateTaskRequest | UpdateTaskRequest) => {
  try {
    if (editingTask.value) {
      // Update existing task
      await tasksStore.updateTask(editingTask.value.id, data)
    } else {
      // Create new task
      await tasksStore.createTask(data)
    }
    
    editingTask.value = null
    showCreateModal.value = false
  } catch (error) {
    console.error('Failed to save task:', error)
  }
}

const closeModal = () => {
  showCreateModal.value = false
  editingTask.value = null
}


const onTaskMoved = async (event: any) => {
  try {
    const { item, to, from, newIndex, oldIndex } = event
    
    // Get the task that was moved - try different ways to extract the task
    let task = null
    
    // Method 1: Try to get from the item element's data attributes
    if (item && item.dataset) {
      const taskId = item.dataset.taskId
      if (taskId) {
        task = tasksStore.tasks.find(t => t.id === parseInt(taskId))
      }
    }
    
    // Method 2: Try to get from the Vue component instance
    if (!task && item && item.__vnode) {
      const taskId = item.__vnode.key
      if (taskId) {
        task = tasksStore.tasks.find(t => t.id === parseInt(taskId))
      }
    }
    
    // Method 3: Try to get from the oldIndex and current arrays
    if (!task && oldIndex !== undefined) {
      const sourceColumn = from.closest('.bg-white, .bg-gray-800')
      if (sourceColumn) {
        const columnText = sourceColumn.textContent || ''
        let sourceArray = []
        
        if (columnText.includes('Open')) {
          sourceArray = tasksStore.tasksByStatus.open
        } else if (columnText.includes('In Progress')) {
          sourceArray = tasksStore.tasksByStatus.in_progress
        } else if (columnText.includes('Complete')) {
          sourceArray = tasksStore.tasksByStatus.complete
        }
        
        if (sourceArray[oldIndex]) {
          task = sourceArray[oldIndex]
        }
      }
    }
    
    if (!task) {
      console.error('Could not find task from drag event')
      // Re-initialize drag and drop to restore functionality
      setTimeout(() => {
        setupDragAndDrop()
      }, 100)
      return
    }
    
    // Find the target column by looking at the parent element
    const targetColumn = to.closest('.bg-white, .bg-gray-800')
    if (!targetColumn) {
      console.error('Could not find target column')
      // Re-initialize drag and drop to restore functionality
      setTimeout(() => {
        setupDragAndDrop()
      }, 100)
      return
    }
    
    // Determine the new status based on which column it was dropped into
    let newStatus = 'open'
    const columnText = targetColumn.textContent || ''
    
    if (columnText.includes('In Progress')) {
      newStatus = 'in_progress'
    } else if (columnText.includes('Complete')) {
      newStatus = 'complete'
    }
    
    // Check if this is a status change or just reordering within the same column
    const isStatusChange = task.status !== newStatus
    const isReordering = !isStatusChange && oldIndex !== newIndex
    
    if (isStatusChange) {
      
      try {
        // Update the task status
        await tasksStore.updateTask(task.id, {
          status: newStatus
        })
        
        // Reload data to refresh the view
        await tasksStore.fetchTasks()
        
        // Re-initialize drag and drop after successful update
        setTimeout(() => {
          setupDragAndDrop()
        }, 100)
        
      } catch (updateError) {
        console.error('Failed to update task status:', updateError)
        // If update fails, reload data to restore original state
        await tasksStore.fetchTasks()
        
        // Re-initialize drag and drop to restore functionality
        setTimeout(() => {
          setupDragAndDrop()
        }, 100)
      }
    } else if (isReordering) {
      
      try {
        // Get all tasks in the target column (unfiltered for reordering)
        let targetTasks = []
        if (newStatus === 'open') {
          targetTasks = tasksStore.tasks.filter(task => task.status === 'open')
        } else if (newStatus === 'in_progress') {
          targetTasks = tasksStore.tasks.filter(task => task.status === 'in_progress')
        } else if (newStatus === 'complete') {
          targetTasks = tasksStore.tasks.filter(task => task.status === 'complete')
        }
        
        
        // Create new order array
        const newOrder = [...targetTasks]
        const [movedTask] = newOrder.splice(oldIndex, 1)
        newOrder.splice(newIndex, 0, movedTask)
        
        // Extract task IDs in new order (ensure they are numbers)
        const taskIds = newOrder.map(t => parseInt(t.id.toString()))
        
        
        // Only call reorder API if there are multiple tasks
        if (taskIds.length > 1) {
          // Call reorder API
          await tasksStore.reorderTasks(taskIds, newStatus)
          
          // Re-initialize drag and drop after successful reorder
          setTimeout(() => {
            setupDragAndDrop()
          }, 100)
        } else {
          // Just re-initialize drag and drop
          setTimeout(() => {
            setupDragAndDrop()
          }, 100)
        }
        
      } catch (reorderError) {
        console.error('Failed to reorder tasks:', reorderError)
        // If reorder fails, reload data to restore original state
        await tasksStore.fetchTasks()
        
        // Re-initialize drag and drop to restore functionality
        setTimeout(() => {
          setupDragAndDrop()
        }, 100)
      }
    } else {
      // No change needed, just re-initialize drag and drop
      setTimeout(() => {
        setupDragAndDrop()
      }, 100)
    }
  } catch (error) {
    console.error('Failed to move task:', error)
    // Reload data to revert any local changes
    try {
      await tasksStore.fetchTasks()
    } catch (fetchError) {
      console.error('Failed to reload tasks:', fetchError)
    }
    
    // Re-initialize drag and drop to restore functionality
    setTimeout(() => {
      setupDragAndDrop()
    }, 100)
  }
}

// Drag and drop functionality
let sortableInstances: any[] = []

const setupDragAndDrop = () => {
  // Destroy existing instances
  sortableInstances.forEach(instance => {
    if (instance && instance.destroy) {
      instance.destroy()
    }
  })
  sortableInstances = []

  if (openColumn.value) {
    const instance = useSortable(openColumn.value, tasksStore.tasksByStatus.open, {
      group: 'tasks',
      animation: 200,
      ghostClass: 'opacity-50',
      chosenClass: 'opacity-80',
      dragClass: 'opacity-60',
      onEnd: onTaskMoved
    })
    sortableInstances.push(instance)
  }

  if (inProgressColumn.value) {
    const instance = useSortable(inProgressColumn.value, tasksStore.tasksByStatus.in_progress, {
      group: 'tasks',
      animation: 200,
      ghostClass: 'opacity-50',
      chosenClass: 'opacity-80',
      dragClass: 'opacity-60',
      onEnd: onTaskMoved
    })
    sortableInstances.push(instance)
  }

  if (completeColumn.value) {
    const instance = useSortable(completeColumn.value, tasksStore.tasksByStatus.complete, {
      group: 'tasks',
      animation: 200,
      ghostClass: 'opacity-50',
      chosenClass: 'opacity-80',
      dragClass: 'opacity-60',
      onEnd: onTaskMoved
    })
    sortableInstances.push(instance)
  }
}

onMounted(async () => {
  await Promise.all([
    tasksStore.fetchTasks(),
    projectsStore.fetchProjects()
  ])
  
  // Setup drag and drop after data is loaded
  setTimeout(() => {
    setupDragAndDrop()
  }, 100)
})

onUnmounted(() => {
  // Cleanup sortable instances
  sortableInstances.forEach(instance => {
    if (instance && instance.destroy) {
      instance.destroy()
    }
  })
  sortableInstances = []
})
</script>

<style scoped>
/* Drag and drop styles */
.sortable-ghost {
  opacity: 0.5;
}

.sortable-chosen {
  opacity: 0.8;
}

.sortable-drag {
  opacity: 0.6;
}
</style>
