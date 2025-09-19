<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Projects</h1>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Organize your tasks into projects
          </p>
        </div>
        <button
          @click="showCreateModal = true"
          class="btn-primary"
        >
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          New Project
        </button>
      </div>

      <!-- Projects Grid -->
      <div v-if="projectsStore.isLoading" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="i in 6" :key="i" class="skeleton h-32"></div>
      </div>
      
      <div v-else-if="projectsStore.projects.length === 0" class="text-center py-12">
        <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
        <h3 class="mt-2 text-sm font-medium text-gray-900 dark:text-white">No projects</h3>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Get started by creating a new project.</p>
        <div class="mt-6">
          <button @click="showCreateModal = true" class="btn-primary">
            Create Project
          </button>
        </div>
      </div>

      <div v-else class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ProjectCard
          v-for="project in projectsStore.projects"
          :key="project.id"
          :project="project"
          @view="viewProject"
          @edit="editProject"
          @delete="deleteProject"
        />
      </div>
    </div>

    <!-- Create/Edit Project Modal -->
    <ProjectModal
      v-if="showCreateModal || editingProject"
      :project="editingProject"
      :is-open="showCreateModal || !!editingProject"
      @close="closeModal"
      @save="saveProject"
    />
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useProjectsStore } from '@/stores/projects'
import AppLayout from '@/components/AppLayout.vue'
import ProjectCard from '@/components/ProjectCard.vue'
import ProjectModal from '@/components/ProjectModal.vue'
import type { Project } from '@/types'

const router = useRouter()
const projectsStore = useProjectsStore()

const showCreateModal = ref(false)
const editingProject = ref<Project | null>(null)

const viewProject = (project: Project) => {
  router.push(`/projects/${project.id}`)
}

const editProject = (project: Project) => {
  editingProject.value = project
}

const deleteProject = async (projectId: number) => {
  if (confirm('Are you sure you want to delete this project? This will also remove all associated tasks.')) {
    await projectsStore.deleteProject(projectId)
  }
}

const saveProject = async (projectData: any) => {
  if (editingProject.value) {
    await projectsStore.updateProject(editingProject.value.id, projectData)
  } else {
    await projectsStore.createProject(projectData)
  }
  closeModal()
}

const closeModal = () => {
  showCreateModal.value = false
  editingProject.value = null
}

onMounted(async () => {
  await projectsStore.fetchProjects()
})
</script>
