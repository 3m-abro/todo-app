<template>
  <div v-if="isOpen" class="modal-overlay" @click="closeModal">
    <div class="modal-content" @click.stop>
      <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h3 class="text-lg font-medium text-gray-900 dark:text-white">
          {{ project ? 'Edit Project' : 'Create New Project' }}
        </h3>
      </div>
      
      <form @submit.prevent="handleSubmit" class="px-6 py-4 space-y-4">
        <div>
          <label for="name" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Project Name *
          </label>
          <input
            id="name"
            v-model="form.name"
            type="text"
            required
            class="input"
            placeholder="Enter project name"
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
            placeholder="Enter project description"
          ></textarea>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Project Color
          </label>
          <div class="grid grid-cols-8 gap-2">
            <button
              v-for="color in projectsStore.projectColors"
              :key="color"
              type="button"
              @click="form.color = color"
              class="w-8 h-8 rounded-full border-2 transition-all"
              :class="form.color === color ? 'border-gray-900 dark:border-white' : 'border-gray-300 dark:border-gray-600'"
              :style="{ backgroundColor: color }"
            ></button>
          </div>
        </div>

        <div v-if="projectsStore.error" class="rounded-md bg-error-50 p-4 dark:bg-error-900">
          <div class="flex">
            <div class="ml-3">
              <h3 class="text-sm font-medium text-error-800 dark:text-error-200">
                {{ projectsStore.error }}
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
            :disabled="projectsStore.isLoading"
            class="btn-primary"
          >
            <span v-if="projectsStore.isLoading" class="loading-spinner mr-2"></span>
            {{ project ? 'Update' : 'Create' }} Project
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useProjectsStore } from '@/stores/projects'
import type { Project, CreateProjectRequest, UpdateProjectRequest } from '@/types'

const props = defineProps<{
  project?: Project | null
  isOpen: boolean
}>()

const emit = defineEmits<{
  close: []
  save: [data: CreateProjectRequest | UpdateProjectRequest]
}>()

const projectsStore = useProjectsStore()

const form = ref<CreateProjectRequest>({
  name: '',
  description: '',
  color: '#3b82f6'
})

const closeModal = () => {
  emit('close')
}

const handleSubmit = () => {
  emit('save', { ...form.value })
}

watch(() => props.project, (newProject) => {
  if (newProject) {
    form.value = {
      name: newProject.name,
      description: newProject.description || '',
      color: newProject.color
    }
  } else {
    form.value = {
      name: '',
      description: '',
      color: projectsStore.getRandomColor()
    }
  }
}, { immediate: true })
</script>
