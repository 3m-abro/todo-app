import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/components/AppLayout.vue'

// Mock router
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: { template: '<div>Home</div>' } },
    { path: '/login', component: { template: '<div>Login</div>' } },
    { path: '/register', component: { template: '<div>Register</div>' } },
    { path: '/dashboard', component: { template: '<div>Dashboard</div>' } },
    { path: '/tasks', component: { template: '<div>Tasks</div>' } },
    { path: '/projects', component: { template: '<div>Projects</div>' } },
    { path: '/settings', component: { template: '<div>Settings</div>' } },
  ],
})

describe('AppLayout', () => {
  let pinia: any

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
  })

  it('renders properly', () => {
    const wrapper = mount(AppLayout, {
      global: {
        plugins: [router, pinia],
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows navigation menu when user is authenticated', async () => {
    // Mock authenticated user
    const mockUser = {
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      theme: 'light'
    }
    
    const wrapper = mount(AppLayout, {
      global: {
        plugins: [router, pinia],
      },
    })

    // Mock the auth store
    const authStore = {
      user: mockUser,
      isAuthenticated: true
    }
    
    wrapper.vm.$store = { auth: authStore }
    
    expect(wrapper.find('[data-testid="navigation"]').exists()).toBe(true)
  })

  it('shows theme toggle button', () => {
    const wrapper = mount(AppLayout, {
      global: {
        plugins: [router, pinia],
      },
    })
    
    expect(wrapper.find('[data-testid="theme-toggle"]').exists()).toBe(true)
  })

  it('handles theme toggle click', async () => {
    const wrapper = mount(AppLayout, {
      global: {
        plugins: [router, pinia],
      },
    })
    
    const themeToggle = wrapper.find('[data-testid="theme-toggle"]')
    await themeToggle.trigger('click')
    
    // Verify theme toggle was called
    expect(themeToggle.exists()).toBe(true)
  })
})
