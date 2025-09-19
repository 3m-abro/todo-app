import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/LoginView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/register',
      name: 'Register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/',
      name: 'Dashboard',
      component: () => import('@/views/DashboardView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/dashboard',
      redirect: '/'
    },
    {
      path: '/tasks',
      name: 'Tasks',
      component: () => import('@/views/TasksView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/projects',
      name: 'Projects',
      component: () => import('@/views/ProjectsView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/projects/:id',
      name: 'ProjectDetail',
      component: () => import('@/views/ProjectDetailView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/settings',
      name: 'Settings',
      component: () => import('@/views/SettingsView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  
  console.log('Router guard - before check:', { 
    user: !!authStore.user, 
    accessToken: !!authStore.accessToken, 
    route: to.path 
  })

  // Only load user from API if we have a token but no user data at all
  // (This prevents overwriting localStorage data)
  if (authStore.accessToken && !authStore.user) {
    console.log('Router guard - calling loadUser()')
    await authStore.loadUser()
  }

  console.log('Router guard - after check:', { 
    user: !!authStore.user, 
    accessToken: !!authStore.accessToken, 
    isAuthenticated: authStore.isAuthenticated 
  })

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    console.log('Router guard - redirecting to login')
    next('/login')
  } else if (to.meta.requiresGuest && authStore.isAuthenticated) {
    console.log('Router guard - redirecting to dashboard')
    next('/')
  } else {
    console.log('Router guard - proceeding to route')
    next()
  }
})

export default router
