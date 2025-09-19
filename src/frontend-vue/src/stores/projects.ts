import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Project, CreateProjectRequest, UpdateProjectRequest } from '@/types'
import { api } from '@/utils/api'

export const useProjectsStore = defineStore('projects', () => {
  const projects = ref<Project[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const selectedProject = ref<Project | null>(null)

  const projectColors = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308',
    '#84cc16', '#22c55e', '#10b981', '#14b8a6',
    '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
    '#8b5cf6', '#a855f7', '#d946ef', '#ec4899'
  ]

  const fetchProjects = async () => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.get<any>('/projects')
      projects.value = response.data.data || []
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to fetch projects'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const createProject = async (projectData: CreateProjectRequest) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.post<any>('/projects', projectData)
      const newProject = response.data.data
      projects.value.push(newProject)
      return newProject
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to create project'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const updateProject = async (id: number, projectData: UpdateProjectRequest) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.put<any>(`/projects/${id}`, projectData)
      const updatedProject = response.data.data
      const index = projects.value.findIndex(project => project.id === id)
      if (index !== -1) {
        projects.value[index] = updatedProject
      }
      return updatedProject
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to update project'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const deleteProject = async (id: number) => {
    try {
      isLoading.value = true
      error.value = null

      await api.delete(`/projects/${id}`)
      projects.value = projects.value.filter(project => project.id !== id)
      
      if (selectedProject.value?.id === id) {
        selectedProject.value = null
      }
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Failed to delete project'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const selectProject = (project: Project | null) => {
    selectedProject.value = project
  }

  const getProjectById = (id: number) => {
    return projects.value.find(project => project.id === id)
  }

  const getRandomColor = () => {
    return projectColors[Math.floor(Math.random() * projectColors.length)]
  }

  const clearError = () => {
    error.value = null
  }

  return {
    projects,
    isLoading,
    error,
    selectedProject,
    projectColors,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
    selectProject,
    getProjectById,
    getRandomColor,
    clearError
  }
})
