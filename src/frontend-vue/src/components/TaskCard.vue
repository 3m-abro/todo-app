<template>
  <div class="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg hover:shadow-md transition-shadow cursor-move">
    <!-- Main task content -->
    <div class="p-4">
      <div class="flex items-start justify-between">
        <div class="flex items-start space-x-3 flex-1">
          <div class="flex items-center space-x-2">
            <input
              data-testid="task-checkbox"
              :checked="task.completed"
              @change="$emit('toggle', task.id)"
              type="checkbox"
              class="mt-1 h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <div class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-move">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
              </svg>
            </div>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between">
              <h4 data-testid="task-title" class="text-sm font-medium text-gray-900 dark:text-white" :class="{ 'line-through': task.completed }">
                {{ task.title }}
              </h4>
              <div class="flex items-center space-x-1">
                <!-- Expand/collapse button for tasks with description -->
                <button
                  v-if="task.description"
                  @click="toggleExpanded"
                  class="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  <ChevronDown 
                    class="w-4 h-4 transition-transform"
                    :class="{ 'rotate-180': isExpanded }"
                  />
                </button>
              </div>
            </div>
            
            <p v-if="task.description && !isExpanded" data-testid="task-description" class="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
              {{ task.description }}
            </p>
            
            <div class="mt-2 flex items-center space-x-2">
              <span data-testid="priority-indicator" :class="getPriorityClass(task.priority)" class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium">
                {{ task.priority }}
              </span>
              <span v-if="task.projectId" class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200">
                {{ getProjectName(task.projectId) }}
              </span>
              <span v-if="task.dueDate" data-testid="due-date" class="text-xs text-gray-500 dark:text-gray-400">
                Due: {{ formatDate(task.dueDate) }}
              </span>
            </div>
          </div>
        </div>
        <div class="flex items-center space-x-1 ml-2">
          <button
            data-testid="edit-button"
            @click="$emit('edit', task)"
            class="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            data-testid="delete-button"
            @click="$emit('delete', task.id)"
            class="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Expanded content -->
    <div v-if="isExpanded" class="border-t border-gray-200 dark:border-gray-600 px-4 pb-4">
      <!-- Full description -->
      <div v-if="task.description" class="mt-3">
        <p class="text-sm text-gray-500 dark:text-gray-400">
          {{ task.description }}
        </p>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { useProjectsStore } from '@/stores/projects'
import type { Task } from '@/types'

const props = defineProps<{
  task: Task
}>()

const emit = defineEmits<{
  toggle: [id: number]
  edit: [task: Task]
  delete: [id: number]
}>()

const projectsStore = useProjectsStore()
const isExpanded = ref(false)

const toggleExpanded = () => {
  isExpanded.value = !isExpanded.value
}

const getPriorityClass = (priority: string) => {
  const classes = {
    high: 'bg-error-100 text-error-800 dark:bg-error-900 dark:text-error-200',
    medium: 'bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200',
    low: 'bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200'
  }
  return classes[priority as keyof typeof classes] || 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200'
}

const getProjectName = (projectId: number) => {
  const project = projectsStore.getProjectById(projectId)
  return project?.name || 'Unknown Project'
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString()
}
</script>
