import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

// Mock axios
vi.mock('axios')
const mockedAxios = vi.mocked(axios)

// Mock the api module to prevent interceptor issues
vi.mock('@/utils/api', () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() }
    }
  }
}))

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})

describe('Auth Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('initializes with empty state', () => {
    const authStore = useAuthStore()
    
    expect(authStore.user).toBeNull()
    expect(authStore.accessToken).toBeUndefined()
    expect(authStore.isAuthenticated).toBe(false)
  })

  it('handles successful login', async () => {
    const mockResponse = {
      data: {
        data: {
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token',
          user: {
            id: 1,
            email: 'test@example.com',
            name: 'Test User',
            theme: 'light'
          }
        }
      }
    }
    
    const { api } = await import('@/utils/api')
    vi.mocked(api.post).mockResolvedValueOnce(mockResponse)
    
    const authStore = useAuthStore()
    
    await authStore.login('test@example.com', 'password123')
    
    expect(authStore.user).toEqual({
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      theme: 'light'
    })
    expect(authStore.accessToken).toBe('mock-access-token')
    expect(authStore.isAuthenticated).toBe(true)
  })

  it('handles login error', async () => {
    const mockError = {
      response: {
        data: {
          message: 'Invalid credentials'
        }
      }
    }
    
    const { api } = await import('@/utils/api')
    vi.mocked(api.post).mockRejectedValueOnce(mockError)
    
    const authStore = useAuthStore()
    
    await expect(authStore.login('test@example.com', 'wrongpassword')).rejects.toThrow()
    
    expect(authStore.user).toBeNull()
    expect(authStore.isAuthenticated).toBe(false)
  })

  it('handles successful registration', async () => {
    const mockResponse = {
      data: {
        data: {
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token',
          user: {
            id: 1,
            email: 'newuser@example.com',
            name: 'New User',
            theme: 'light'
          }
        }
      }
    }
    
    const { api } = await import('@/utils/api')
    vi.mocked(api.post).mockResolvedValueOnce(mockResponse)
    
    const authStore = useAuthStore()
    
    await authStore.register('New User', 'newuser@example.com', 'password123')
    
    expect(authStore.user).toEqual({
      id: 1,
      email: 'newuser@example.com',
      name: 'New User',
      theme: 'light'
    })
    expect(authStore.accessToken).toBe('mock-access-token')
    expect(authStore.isAuthenticated).toBe(true)
  })

  it('handles logout', () => {
    const authStore = useAuthStore()
    
    // Set initial state
    authStore.user = {
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      theme: 'light'
    }
    authStore.accessToken = 'mock-token'
    
    authStore.logout()
    
    expect(authStore.user).toBeNull()
    expect(authStore.accessToken).toBeNull()
    expect(authStore.isAuthenticated).toBe(false)
  })

  it('updates user profile', async () => {
    const mockResponse = {
      data: {
        id: 1,
        email: 'updated@example.com',
        name: 'Updated User',
        theme: 'dark'
      }
    }
    
    const { api } = await import('@/utils/api')
    vi.mocked(api.put).mockResolvedValueOnce(mockResponse)
    
    const authStore = useAuthStore()
    authStore.user = {
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      theme: 'light'
    }
    authStore.accessToken = 'mock-token'
    
    await authStore.updateProfile({
      name: 'Updated User',
      email: 'updated@example.com',
      theme: 'dark'
    })
    
    expect(authStore.user).toEqual({
      id: 1,
      email: 'updated@example.com',
      name: 'Updated User',
      theme: 'dark'
    })
  })

  it('changes password', async () => {
    const mockResponse = {
      data: {
        message: 'Password updated successfully'
      }
    }
    
    const { api } = await import('@/utils/api')
    vi.mocked(api.put).mockResolvedValueOnce(mockResponse)
    
    const authStore = useAuthStore()
    authStore.accessToken = 'mock-token'
    
    await authStore.changePassword('oldpassword', 'newpassword')
    
    const { api: apiModule } = await import('@/utils/api')
    expect(apiModule.put).toHaveBeenCalledWith(
      '/auth/change-password',
      {
        currentPassword: 'oldpassword',
        newPassword: 'newpassword'
      }
    )
  })
})
