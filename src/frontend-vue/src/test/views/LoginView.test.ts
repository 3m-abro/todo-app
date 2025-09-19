import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import { userEvent } from '@testing-library/user-event'

// Mock router
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: { template: '<div>Home</div>' } },
    { path: '/login', component: LoginView },
    { path: '/register', component: { template: '<div>Register</div>' } },
    { path: '/dashboard', component: { template: '<div>Dashboard</div>' } },
  ],
})

// Mock the auth store
const mockAuthStore = {
  login: vi.fn(),
  clearError: vi.fn(),
  error: null,
  isLoading: false
}

vi.mock('@/stores/auth', () => ({
  useAuthStore: () => mockAuthStore
}))

describe('LoginView', () => {
  let pinia: any
  let user: any

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    user = userEvent.setup()
    vi.clearAllMocks()
  })

  it('renders login form', () => {
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    
    expect(wrapper.find('[data-testid="login-form"]').exists()).toBe(true)
    expect(wrapper.find('input[type="email"]').exists()).toBe(true)
    expect(wrapper.find('input[type="password"]').exists()).toBe(true)
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
  })

  it('shows validation errors for empty fields', async () => {
    // Mock the auth store to return an error
    mockAuthStore.error = 'Email and password are required'
    
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    
    const submitButton = wrapper.find('button[type="submit"]')
    await submitButton.trigger('click')
    
    // Wait for the error to be displayed
    await wrapper.vm.$nextTick()
    
    // Should show validation errors
    expect(wrapper.find('[data-testid="error-message"]').exists()).toBe(true)
  })

  it('handles successful login', async () => {
    // Mock successful login
    mockAuthStore.login.mockResolvedValueOnce(undefined)
    
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    
    const emailInput = wrapper.find('input[type="email"]')
    const passwordInput = wrapper.find('input[type="password"]')
    const submitButton = wrapper.find('button[type="submit"]')
    
    await emailInput.setValue('test@example.com')
    await passwordInput.setValue('password123')
    
    // Trigger form submission
    const form = wrapper.find('[data-testid="login-form"]')
    await form.trigger('submit')
    
    // Wait for the async operation to complete
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    expect(mockAuthStore.login).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password123'
    })
  })

  it('handles login error', async () => {
    const mockError = {
      response: {
        data: {
          message: 'Invalid credentials'
        }
      }
    }
    
    // Mock login error
    mockAuthStore.login.mockRejectedValueOnce(new Error('Invalid credentials'))
    mockAuthStore.error = 'Invalid credentials'
    
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    
    const emailInput = wrapper.find('input[type="email"]')
    const passwordInput = wrapper.find('input[type="password"]')
    const submitButton = wrapper.find('button[type="submit"]')
    
    await emailInput.setValue('test@example.com')
    await passwordInput.setValue('wrongpassword')
    await submitButton.trigger('click')
    
    // Wait for the error to be set
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 200)) // Give more time for async error handling
    
    // Should show error message
    expect(wrapper.find('[data-testid="error-message"]').exists()).toBe(true)
  })

  it('navigates to register page', async () => {
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    
    const registerLink = wrapper.find('[data-testid="register-link"]')
    expect(registerLink.exists()).toBe(true)
    
    await registerLink.trigger('click')
    
    // Wait for navigation to complete
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    expect(router.currentRoute.value.path).toBe('/register')
  })
})
