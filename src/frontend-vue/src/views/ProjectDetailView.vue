<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Header -->
      <div class="mb-8">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-4">
            <button
              @click="$router.go(-1)"
              class="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <svg class="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 class="text-3xl font-bold text-gray-900 dark:text-white">
                {{ project?.name || 'Loading...' }}
              </h1>
              <p class="text-gray-600 dark:text-gray-400 mt-1">
                {{ project?.description || 'No description' }}
              </p>
            </div>
          </div>
          <div class="flex items-center space-x-3">
            <button
              @click="showEditModal = true"
              class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Edit Project
            </button>
            <button
              @click="showTaskModal = true"
              class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Add Task
            </button>
          </div>
        </div>
      </div>

      <!-- Project Stats -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div class="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <div class="flex items-center">
            <div class="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <svg class="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600 dark:text-gray-400">Total Tasks</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ projectTasks.length }}</p>
            </div>
          </div>
        </div>

        <div class="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <div class="flex items-center">
            <div class="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
              <svg class="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ pendingTasks.length }}</p>
            </div>
          </div>
        </div>

        <div class="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <div class="flex items-center">
            <div class="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
              <svg class="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600 dark:text-gray-400">In Progress</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ inProgressTasks.length }}</p>
            </div>
          </div>
        </div>

        <div class="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <div class="flex items-center">
            <div class="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
              <svg class="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ completedTasks.length }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Tasks Section -->
      <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Tasks</h2>
            <div class="flex items-center space-x-4">
              <!-- Search -->
              <div class="relative">
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="Search tasks..."
                  class="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <svg class="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Kanban Board -->
        <div class="p-6">
          <div v-if="isLoading" class="flex justify-center py-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>

          <div v-else-if="projectTasks.length === 0" class="text-center py-8">
            <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3 class="mt-2 text-sm font-medium text-gray-900 dark:text-white">No tasks</h3>
            <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Get started by creating a new task using the "Add Task" button above.</p>
          </div>

          <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <!-- Open Column -->
            <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <div class="flex items-center justify-between mb-4">
                <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Open ({{ pendingTasks.length }})
                </h3>
                <div class="w-3 h-3 bg-yellow-400 rounded-full"></div>
              </div>
              <div ref="pendingColumn" class="space-y-3 min-h-[200px]" :class="{ 'opacity-50 pointer-events-none': tasksStore.isLoading }">
                <TaskCard
                  v-for="task in pendingTasks"
                  :key="task.id"
                  :task="task"
                  :data-task-id="task.id"
                  @edit="editTask"
                  @delete="deleteTask"
                  @toggle="toggleTask"
                />
                <div v-if="pendingTasks.length === 0" class="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p class="text-sm">No open tasks</p>
                </div>
              </div>
            </div>

            <!-- In Progress Column -->
            <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <div class="flex items-center justify-between mb-4">
                <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300">
                  In Progress ({{ inProgressTasks.length }})
                </h3>
                <div class="w-3 h-3 bg-blue-400 rounded-full"></div>
              </div>
              <div ref="inProgressColumn" class="space-y-3 min-h-[200px]" :class="{ 'opacity-50 pointer-events-none': tasksStore.isLoading }">
                <TaskCard
                  v-for="task in inProgressTasks"
                  :key="task.id"
                  :task="task"
                  :data-task-id="task.id"
                  @edit="editTask"
                  @delete="deleteTask"
                  @toggle="toggleTask"
                />
                <div v-if="inProgressTasks.length === 0" class="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p class="text-sm">No tasks in progress</p>
                </div>
              </div>
            </div>

            <!-- Complete Column -->
            <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <div class="flex items-center justify-between mb-4">
                <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Complete ({{ completedTasks.length }})
                </h3>
                <div class="w-3 h-3 bg-green-400 rounded-full"></div>
              </div>
              <div ref="completedColumn" class="space-y-3 min-h-[200px]" :class="{ 'opacity-50 pointer-events-none': tasksStore.isLoading }">
                <TaskCard
                  v-for="task in completedTasks"
                  :key="task.id"
                  :task="task"
                  :data-task-id="task.id"
                  @edit="editTask"
                  @delete="deleteTask"
                  @toggle="toggleTask"
                />
                <div v-if="completedTasks.length === 0" class="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p class="text-sm">No complete tasks</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Project Modal -->
    <ProjectModal
      v-if="showEditModal"
      :is-open="showEditModal"
      :project="project"
      @close="showEditModal = false"
      @save="handleProjectSaved"
    />

    <!-- Task Modal -->
    <TaskModal
      v-if="showTaskModal"
      :is-open="showTaskModal"
      :task="editingTask"
      :default-project-id="projectId"
      @close="closeTaskModal"
      @save="handleTaskSaved"
    />
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTasksStore } from '@/stores/tasks'
import { useProjectsStore } from '@/stores/projects'
import type { Task, Project } from '@/types'
import AppLayout from '@/components/AppLayout.vue'
import TaskCard from '@/components/TaskCard.vue'
import TaskModal from '@/components/TaskModal.vue'
import ProjectModal from '@/components/ProjectModal.vue'
import { useSortable } from '@vueuse/integrations/useSortable'

const route = useRoute()
const router = useRouter()
const tasksStore = useTasksStore()
const projectsStore = useProjectsStore()

const projectId = computed(() => parseInt(route.params.id as string))
const project = computed(() => projectsStore.projects.find(p => p.id === projectId.value))

const showEditModal = ref(false)
const showTaskModal = ref(false)
const editingTask = ref<Task | null>(null)
const searchQuery = ref('')

// Refs for drag and drop columns
const pendingColumn = ref<HTMLElement>()
const inProgressColumn = ref<HTMLElement>()
const completedColumn = ref<HTMLElement>()

const isLoading = computed(() => tasksStore.isLoading)

// Get tasks for this project
const projectTasks = computed(() => {
  return tasksStore.tasks.filter(task => task.projectId === projectId.value)
})


// Apply search filter to individual status arrays
const pendingTasks = computed(() => {
  let tasks = projectTasks.value.filter(task => task.status === 'open')
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    tasks = tasks.filter(task =>
      task.title.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query)
    )
  }
  return tasks
})

const inProgressTasks = computed(() => {
  let tasks = projectTasks.value.filter(task => task.status === 'in_progress')
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    tasks = tasks.filter(task =>
      task.title.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query)
    )
  }
  return tasks
})

const completedTasks = computed(() => {
  let tasks = projectTasks.value.filter(task => task.status === 'complete')
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    tasks = tasks.filter(task =>
      task.title.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query)
    )
  }
  return tasks
})

const editTask = (task: Task) => {
  editingTask.value = task
  showTaskModal.value = true
}

const deleteTask = async (taskId: number) => {
  if (confirm('Are you sure you want to delete this task?')) {
    try {
      await tasksStore.deleteTask(taskId)
    } catch (error) {
      console.error('Failed to delete task:', error)
    }
  }
}

const toggleTask = async (taskId: number) => {
  try {
    const task = tasksStore.tasks.find(t => t.id === taskId)
    if (task) {
      await tasksStore.updateTask(taskId, {
        ...task,
        completed: !task.completed,
        status: task.completed ? 'pending' : 'completed'
      })
    }
  } catch (error) {
    console.error('Failed to toggle task:', error)
  }
}

const closeTaskModal = () => {
  showTaskModal.value = false
  editingTask.value = null
}

const handleTaskSaved = async (data: CreateTaskRequest | UpdateTaskRequest) => {
  try {
    if (editingTask.value) {
      // Update existing task
      await tasksStore.updateTask(editingTask.value.id, data)
    } else {
      // Create new task
      await tasksStore.createTask(data)
    }
    
    // Reload data to refresh the project view
    await loadData()
    closeTaskModal()
  } catch (error) {
    console.error('Failed to save task:', error)
  }
}

const handleProjectSaved = async (projectData: any) => {
  try {
    if (project?.value) {
      await projectsStore.updateProject(project.value.id, projectData)
    }
    showEditModal.value = false
    // Reload data to refresh the project view
    await loadData()
  } catch (error) {
    console.error('Failed to update project:', error)
  }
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
      const sourceColumn = from.closest('.bg-gray-50, .bg-gray-700')
      if (sourceColumn) {
        const columnText = sourceColumn.textContent || ''
        let sourceArray = []
        
        if (columnText.includes('Open')) {
          sourceArray = pendingTasks.value
        } else if (columnText.includes('In Progress')) {
          sourceArray = inProgressTasks.value
        } else if (columnText.includes('Complete')) {
          sourceArray = completedTasks.value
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
    // The draggable area is .space-y-3, but we need the column container .bg-gray-50
    let targetColumn = to.closest('.bg-gray-50, .bg-gray-700')
    
    // If not found, try looking for the parent of the draggable area
    if (!targetColumn) {
      const draggableArea = to.closest('.space-y-3')
      if (draggableArea) {
        targetColumn = draggableArea.parentElement
      }
    }
    
    // If still not found, try looking for the parent div with specific classes
    if (!targetColumn) {
      targetColumn = to.parentElement?.closest('.bg-gray-50, .bg-gray-700')
    }
    
    // Last resort: look for any parent with the column classes
    if (!targetColumn) {
      let element = to.parentElement
      while (element && !targetColumn) {
        if (element.classList.contains('bg-gray-50') || element.classList.contains('bg-gray-700')) {
          targetColumn = element
          break
        }
        element = element.parentElement
      }
    }
    
    if (!targetColumn) {
      console.error('Could not find target column', { 
        to, 
        targetColumn,
        toParent: to.parentElement,
        toClasses: to.className,
        toParentClasses: to.parentElement?.className
      })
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
        await loadData()
        
        // Re-initialize drag and drop after successful update
        setTimeout(() => {
          setupDragAndDrop()
        }, 100)
        
      } catch (updateError) {
        console.error('Failed to update task status:', updateError)
        // If update fails, reload data to restore original state
        await loadData()
        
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
        await loadData()
        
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
      await loadData()
    } catch (fetchError) {
      console.error('Failed to reload data:', fetchError)
    }
    
    // Re-initialize drag and drop to restore functionality
    setTimeout(() => {
      setupDragAndDrop()
    }, 100)
  }
}

const loadData = async () => {
  try {
    await Promise.all([
      tasksStore.fetchTasks(),
      projectsStore.fetchProjects()
    ])
  } catch (error) {
    console.error('Failed to load data:', error)
  }
}

// Watch for project changes
watch(projectId, async (newId) => {
  if (newId) {
    await loadData()
  }
}, { immediate: true })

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

  if (pendingColumn.value) {
    const instance = useSortable(pendingColumn.value, pendingTasks, {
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
    const instance = useSortable(inProgressColumn.value, inProgressTasks, {
      group: 'tasks',
      animation: 200,
      ghostClass: 'opacity-50',
      chosenClass: 'opacity-80',
      dragClass: 'opacity-60',
      onEnd: onTaskMoved
    })
    sortableInstances.push(instance)
  }

  if (completedColumn.value) {
    const instance = useSortable(completedColumn.value, completedTasks, {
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
  await loadData()
  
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
