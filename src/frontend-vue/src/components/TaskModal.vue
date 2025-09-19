<template>
  <div v-if="isOpen" class="modal-overlay" @click="closeModal">
    <div class="modal-content" @click.stop>
      <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h3 class="text-lg font-medium text-gray-900 dark:text-white">
          {{ task ? 'Edit Task' : 'Create New Task' }}
        </h3>
      </div>
      
      <form @submit.prevent="handleSubmit" class="px-6 py-4 space-y-4">
        <div>
          <label for="title" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Title *
          </label>
          <input
            id="title"
            v-model="form.title"
            type="text"
            required
            class="input"
            placeholder="Enter task title"
          />
        </div>

        <div>
          <label for="description" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Description
          </label>
          <textarea
            id="description"
            v-model="form.description"
            rows="3"
            class="input"
            placeholder="Enter task description"
          ></textarea>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label for="priority" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Priority
            </label>
            <select
              id="priority"
              v-model="form.priority"
              class="input"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label for="status" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Status
            </label>
            <select
              id="status"
              v-model="form.status"
              class="input"
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="complete">Complete</option>
            </select>
          </div>
        </div>

        <div>
          <label for="project" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Project
          </label>
          <select
            id="project"
            v-model="form.projectId"
            class="input"
          >
            <option :value="null">No Project</option>
            <option
              v-for="project in projectsStore.projects"
              :key="project.id"
              :value="project.id"
            >
              {{ project.name }}
            </option>
          </select>
        </div>

        <div>
          <label for="dueDate" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Due Date
          </label>
          <input
            id="dueDate"
            v-model="form.dueDate"
            type="date"
            class="input"
          />
        </div>


        <div v-if="tasksStore.error" class="rounded-md bg-error-50 p-4 dark:bg-error-900">
          <div class="flex">
            <div class="ml-3">
              <h3 class="text-sm font-medium text-error-800 dark:text-error-200">
                {{ tasksStore.error }}
              </h3>
            </div>
          </div>
        </div>

        <div class="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            @click="closeModal"
            class="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="tasksStore.isLoading"
            class="btn-primary"
          >
            <span v-if="tasksStore.isLoading" class="loading-spinner mr-2"></span>
            {{ task ? 'Update' : 'Create' }} Task
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useTasksStore } from '@/stores/tasks'
import { useProjectsStore } from '@/stores/projects'
import type { Task, CreateTaskRequest, UpdateTaskRequest } from '@/types'

const props = defineProps<{
  task?: Task | null
  isOpen: boolean
  defaultProjectId?: number
}>()

const emit = defineEmits<{
  close: []
  save: [data: CreateTaskRequest | UpdateTaskRequest]
}>()

const tasksStore = useTasksStore()
const projectsStore = useProjectsStore()

const form = ref<CreateTaskRequest>({
  title: '',
  description: '',
  priority: 'medium',
  status: 'open',
  projectId: null,
  dueDate: ''
})

// Initialize form when modal opens or props change
const initializeForm = () => {
  if (props.task) {
    // Editing existing task
    form.value = {
      title: props.task.title,
      description: props.task.description || '',
      priority: props.task.priority,
      status: props.task.status,
      projectId: props.task.projectId,
      dueDate: props.task.dueDate ? new Date(props.task.dueDate).toISOString().split('T')[0] : ''
    }
  } else {
    // Creating new task
    form.value = {
      title: '',
      description: '',
      priority: 'medium',
      status: 'open',
      projectId: props.defaultProjectId || null,
      dueDate: ''
    }
  }
}

// Watch for modal opening/closing and task changes
watch(() => props.isOpen, (isOpen) => {
  if (isOpen) {
    initializeForm()
  }
})

watch(() => props.task, () => {
  if (props.isOpen) {
    initializeForm()
  }
})

watch(() => props.defaultProjectId, () => {
  if (props.isOpen && !props.task) {
    form.value.projectId = props.defaultProjectId || null
  }
})

const closeModal = () => {
  emit('close')
}


const handleSubmit = async () => {
  const taskData = { ...form.value }
  
  // Only delete projectId if it's explicitly null/undefined, not if it's 0
  if (taskData.projectId === null || taskData.projectId === undefined) {
    delete taskData.projectId
  }
  // Remove empty dueDate to avoid validation errors
  if (!taskData.dueDate || taskData.dueDate === '') {
    delete taskData.dueDate
  }
  
  emit('save', taskData)
}

onMounted(() => {
  // Initialize form on mount if modal is already open
  if (props.isOpen) {
    initializeForm()
  }
})

// Watch for modal opening to fetch projects
watch(() => props.isOpen, async (isOpen) => {
  if (isOpen) {
    try {
      await projectsStore.fetchProjects()
      initializeForm()
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    }
  }
})
</script>
