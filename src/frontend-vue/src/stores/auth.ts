import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, LoginRequest, RegisterRequest, AuthResponse, UpdateUserRequest } from '@/types'
import { api } from '@/utils/api'
import { useThemeStore } from './theme'

export const useAuthStore = defineStore('auth', () => {
  // Initialize user from localStorage if available
  const getInitialUser = () => {
    const savedUser = localStorage.getItem('user')
    console.log('Auth store init - localStorage user:', savedUser)
    return savedUser ? JSON.parse(savedUser) : null
  }
  
  const user = ref<User | null>(getInitialUser())
  const accessToken = ref<string | null>(localStorage.getItem('accessToken'))
  const refreshToken = ref<string | null>(localStorage.getItem('refreshToken'))
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const themeStore = useThemeStore()
  
  // Set theme from user data if available on initialization
  if (user.value?.theme) {
    themeStore.setUserTheme(user.value.theme as any)
  }

  const isAuthenticated = computed(() => {
    const auth = !!user.value && !!accessToken.value
    console.log('isAuthenticated check:', { user: !!user.value, accessToken: !!accessToken.value, auth })
    return auth
  })

  // Helper function to save user data to localStorage
  const saveUserToStorage = (userData: User) => {
    localStorage.setItem('user', JSON.stringify(userData))
  }

  // Helper function to clear user data from localStorage
  const clearUserFromStorage = () => {
    localStorage.removeItem('user')
  }

  const login = async (credentials: LoginRequest) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.post<any>('/auth/login', credentials)
      const { user: userData, accessToken: token, refreshToken: refresh } = response.data.data

      user.value = userData
      accessToken.value = token
      refreshToken.value = refresh

      localStorage.setItem('accessToken', token)
      localStorage.setItem('refreshToken', refresh)
      saveUserToStorage(userData)

      // Set theme from user data
      if (userData.theme) {
        themeStore.setUserTheme(userData.theme as any)
      }

      return userData
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 
                          (err.response?.data?.details?.[0]?.message) ||
                          'Login failed'
      error.value = errorMessage
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const register = async (userData: RegisterRequest) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.post<any>('/auth/register', userData)
      const { user: newUser, accessToken: token, refreshToken: refresh } = response.data.data

      user.value = newUser
      accessToken.value = token
      refreshToken.value = refresh

      localStorage.setItem('accessToken', token)
      localStorage.setItem('refreshToken', refresh)
      saveUserToStorage(newUser)

      // Set theme from user data
      if (newUser.theme) {
        themeStore.setUserTheme(newUser.theme as any)
      }

      return newUser
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 
                          (err.response?.data?.details?.[0]?.message) ||
                          'Registration failed'
      error.value = errorMessage
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const logout = () => {
    user.value = null
    accessToken.value = null
    refreshToken.value = null
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    clearUserFromStorage()
  }

  // Prevent multiple simultaneous refresh attempts
  let isRefreshing = false
  let refreshPromise: Promise<boolean> | null = null

  const refreshAccessToken = async () => {
    if (!refreshToken.value) {
      console.log('refreshAccessToken: No refresh token available')
      return false
    }

    // If already refreshing, return the existing promise
    if (isRefreshing && refreshPromise) {
      console.log('refreshAccessToken: Already refreshing, waiting for existing attempt')
      return refreshPromise
    }

    isRefreshing = true
    refreshPromise = (async () => {
      try {
        console.log('refreshAccessToken: Attempting to refresh token')
        const response = await api.post<{ accessToken: string }>('/auth/refresh', {
          refreshToken: refreshToken.value
        })

        console.log('refreshAccessToken: Token refresh successful')
        console.log('refreshAccessToken: New access token:', response.data.accessToken?.substring(0, 20) + '...')
        accessToken.value = response.data.accessToken
        localStorage.setItem('accessToken', response.data.accessToken)
        console.log('refreshAccessToken: New access token stored')
        console.log('refreshAccessToken: accessToken.value after storage:', !!accessToken.value)
        return true
      } catch (error) {
        console.log('refreshAccessToken: Token refresh failed:', error)
        logout()
        return false
      } finally {
        isRefreshing = false
        refreshPromise = null
      }
    })()

    return refreshPromise
  }

  const loadUser = async () => {
    if (!accessToken.value) return

    try {
      const response = await api.get<User>('/auth/profile')
      user.value = response.data
      saveUserToStorage(response.data)
      
      // Set theme from user data
      if (response.data.theme) {
        themeStore.setUserTheme(response.data.theme as any)
      }
    } catch (error: any) {
      console.error('Failed to load user profile:', error)
      
      // If it's a 401/403 error, try to refresh the token first
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('Token expired or invalid, attempting refresh...')
        const refreshed = await refreshAccessToken()
        if (refreshed) {
          // Try again with the new token
          try {
            const response = await api.get<User>('/auth/profile')
            user.value = response.data
            saveUserToStorage(response.data)
            
            // Set theme from user data
            if (response.data.theme) {
              themeStore.setUserTheme(response.data.theme as any)
            }
            return
          } catch (retryError) {
            console.error('Failed to load user profile after token refresh:', retryError)
          }
        }
      }
      
      // If all else fails, logout
      logout()
    }
  }

  const updateProfile = async (userData: UpdateUserRequest) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.put<User>('/auth/profile', userData)
      user.value = response.data
      saveUserToStorage(response.data)
      
      // Update theme if it was changed
      if (userData.theme && response.data.theme) {
        themeStore.setUserTheme(response.data.theme as any)
      }
      
      return response.data
    } catch (err: any) {
      const errorMessage = err.response?.data?.message ||
                          (err.response?.data?.details?.[0]?.message) ||
                          'Failed to update profile'
      error.value = errorMessage
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const updateTheme = async (newTheme: string) => {
    try {
      await updateProfile({ theme: newTheme })
    } catch (error) {
      console.error('Failed to update theme:', error)
    }
  }

  const changePassword = async (currentPassword: string, newPassword: string, confirmPassword: string) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword
      })
      
      return response.data
    } catch (err: any) {
      const errorMessage = err.response?.data?.message ||
                          (err.response?.data?.details?.[0]?.message) ||
                          'Failed to change password'
      error.value = errorMessage
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const clearError = () => {
    error.value = null
  }

  return {
    user,
    accessToken,
    refreshToken,
    isLoading,
    error,
    isAuthenticated,
    login,
    register,
    logout,
    refreshAccessToken,
    loadUser,
    updateProfile,
    updateTheme,
    changePassword,
    clearError
  }
})
