<template>
  <div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 hover:shadow-md transition-shadow cursor-pointer group">
    <div class="flex items-start justify-between">
      <div 
        @click="$emit('view', project)"
        class="flex items-start space-x-3 flex-1 cursor-pointer"
      >
        <div
          class="w-4 h-4 rounded-full flex-shrink-0 mt-1"
          :style="{ backgroundColor: project.color }"
        ></div>
        <div class="flex-1 min-w-0">
          <h3 class="text-lg font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {{ project.name }}
          </h3>
          <p v-if="project.description" class="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
            {{ project.description }}
          </p>
          <div class="mt-3 flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
            <span>{{ taskCount }} tasks</span>
            <span>{{ completedTaskCount }} completed</span>
          </div>
        </div>
      </div>
      <div class="flex items-center space-x-1 ml-2">
        <button
          @click.stop="$emit('edit', project)"
          class="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
        <button
          @click.stop="$emit('delete', project.id)"
          class="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Project } from '@/types'
import { useTasksStore } from '@/stores/tasks'

const props = defineProps<{
  project: Project
}>()

defineEmits<{
  view: [project: Project]
  edit: [project: Project]
  delete: [id: number]
}>()

const tasksStore = useTasksStore()

const taskCount = computed(() => {
  return tasksStore.tasks.filter(task => task.projectId === props.project.id).length
})

const completedTaskCount = computed(() => {
  return tasksStore.tasks.filter(task => 
    task.projectId === props.project.id && task.completed
  ).length
})
</script>
