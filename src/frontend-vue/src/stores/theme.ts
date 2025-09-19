import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { ThemeMode } from '@/types'

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>(() => {
    // First check if there's a user theme preference (this will be set by the auth store)
    const userTheme = localStorage.getItem('userTheme') as ThemeMode
    console.log('Theme store init - userTheme from localStorage:', userTheme)
    if (userTheme && (userTheme === 'light' || userTheme === 'dark' || userTheme === 'system')) {
      console.log('Theme store init - using userTheme:', userTheme)
      return userTheme
    }
    
    // Fallback to localStorage
    const saved = localStorage.getItem('theme') as ThemeMode
    console.log('Theme store init - theme from localStorage:', saved)
    if (saved && (saved === 'light' || saved === 'dark' || saved === 'system')) {
      console.log('Theme store init - using saved theme:', saved)
      return saved
    }
    
    // Default to system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      console.log('Theme store init - using system preference: dark')
      return 'dark'
    }
    
    console.log('Theme store init - using default: light')
    return 'light'
  })

  const isDark = ref(mode.value === 'dark')

  const toggleTheme = () => {
    // Three-way toggle: light -> dark -> system -> light
    if (mode.value === 'light') {
      mode.value = 'dark'
    } else if (mode.value === 'dark') {
      mode.value = 'system'
    } else {
      mode.value = 'light'
    }
  }

  const setTheme = (newMode: ThemeMode) => {
    mode.value = newMode
  }

  const setUserTheme = (newMode: ThemeMode) => {
    console.log('setUserTheme called with:', newMode)
    mode.value = newMode
    localStorage.setItem('userTheme', newMode)
    console.log('Theme set to:', newMode, 'stored in localStorage')
  }

  const initializeTheme = () => {
    updateDocumentClass()
  }

  const updateDocumentClass = () => {
    if (mode.value === 'system') {
      isDark.value = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    } else {
      isDark.value = mode.value === 'dark'
    }
    document.documentElement.setAttribute('data-theme', mode.value)
    document.documentElement.classList.toggle('dark', isDark.value)
  }

  watch(mode, (newMode) => {
    localStorage.setItem('theme', newMode)
    localStorage.setItem('userTheme', newMode)
    updateDocumentClass()
    
    // Listen for system theme changes when 'system' is selected
    if (newMode === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const handleChange = () => updateDocumentClass()
      mediaQuery.addEventListener('change', handleChange)
      
      // Clean up listener when mode changes
      return () => mediaQuery.removeEventListener('change', handleChange)
    }
  })

  return {
    mode,
    isDark,
    toggleTheme,
    setTheme,
    setUserTheme,
    initializeTheme
  }
})
