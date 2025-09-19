import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const authStore = useAuthStore()
    if (authStore.accessToken) {
      console.log('API request: Adding token to request:', authStore.accessToken?.substring(0, 20) + '...')
      config.headers.Authorization = `Bearer ${authStore.accessToken}`
    } else {
      console.log('API request: No access token available')
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Handle both 401 and 403 errors (403 might be due to expired token)
    if ((error.response?.status === 401 || error.response?.status === 403) && !originalRequest._retry) {
      console.log('API interceptor: Token refresh needed for', originalRequest.url)
      originalRequest._retry = true

      const authStore = useAuthStore()
      console.log('API interceptor: Current tokens before refresh:', {
        accessToken: !!authStore.accessToken,
        refreshToken: !!authStore.refreshToken
      })
      
      // Skip refresh if no refresh token available
      if (!authStore.refreshToken) {
        console.log('API interceptor: No refresh token available, logging out')
        authStore.logout()
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
        return Promise.reject(error)
      }
      
      const refreshed = await authStore.refreshAccessToken()
      console.log('API interceptor: Token refresh result:', refreshed)

      if (refreshed) {
        // Get fresh store instance after refresh
        const freshAuthStore = useAuthStore()
        console.log('API interceptor: New access token:', !!freshAuthStore.accessToken)
        console.log('API interceptor: accessToken value:', freshAuthStore.accessToken?.substring(0, 20) + '...')
        originalRequest.headers.Authorization = `Bearer ${freshAuthStore.accessToken}`
        return api(originalRequest)
      } else {
        console.log('API interceptor: Token refresh failed, logging out')
        authStore.logout()
        // Only redirect to login if we're not already on the login page
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }
    }

    return Promise.reject(error)
  }
)

export default api
