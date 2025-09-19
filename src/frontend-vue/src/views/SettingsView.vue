<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Header -->
      <div>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Manage your account settings and preferences
        </p>
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="flex justify-center items-center py-12">
        <div class="loading-spinner"></div>
        <span class="ml-2 text-gray-600 dark:text-gray-400">Loading settings...</span>
      </div>

      <!-- Success Message -->
      <div v-if="showSuccessMessage" class="rounded-md bg-green-50 p-4 dark:bg-green-900">
        <div class="flex">
          <div class="ml-3">
            <h3 class="text-sm font-medium text-green-800 dark:text-green-200">
              {{ successMessage }}
            </h3>
          </div>
        </div>
      </div>

      <!-- Main Content -->
      <div v-if="!isLoading" class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <!-- Profile Settings -->
        <div class="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 class="text-lg font-medium text-gray-900 dark:text-white">Profile</h3>
          </div>
          <div class="px-6 py-4 space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Name
              </label>
              <input
                v-model="profileForm.name"
                type="text"
                class="input"
                placeholder="Enter your name"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email
              </label>
              <input
                v-model="profileForm.email"
                type="email"
                class="input"
                placeholder="Enter your email"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Member since
              </label>
              <input
                :value="formatDate(authStore.user?.createdAt)"
                type="text"
                class="input"
                disabled
              />
            </div>
            <div class="flex justify-end">
              <button
                @click="saveProfile"
                :disabled="authStore.isLoading"
                class="btn-primary"
              >
                <span v-if="authStore.isLoading" class="loading-spinner mr-2"></span>
                Save Profile
              </button>
            </div>
          </div>
        </div>

        <!-- Theme Settings -->
        <div class="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 class="text-lg font-medium text-gray-900 dark:text-white">Appearance</h3>
          </div>
          <div class="px-6 py-4 space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Theme
              </label>
              <div class="space-y-2">
                <label class="flex items-center">
                  <input
                    v-model="localTheme"
                    type="radio"
                    value="light"
                    class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                  />
                  <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Light</span>
                </label>
                <label class="flex items-center">
                  <input
                    v-model="localTheme"
                    type="radio"
                    value="dark"
                    class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                  />
                  <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Dark</span>
                </label>
                <label class="flex items-center">
                  <input
                    v-model="localTheme"
                    type="radio"
                    value="system"
                    class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                  />
                  <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">System</span>
                </label>
              </div>
            </div>
            <div class="flex justify-end">
              <button
                @click="saveTheme"
                :disabled="authStore.isLoading"
                class="btn-primary"
              >
                <span v-if="authStore.isLoading" class="loading-spinner mr-2"></span>
                Save Theme
              </button>
            </div>
          </div>
        </div>

        <!-- Change Password -->
        <div class="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 class="text-lg font-medium text-gray-900 dark:text-white">Change Password</h3>
          </div>
          <div class="px-6 py-4 space-y-4">
            <div>
              <label for="currentPassword" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Current Password
              </label>
              <input
                id="currentPassword"
                v-model="passwordForm.currentPassword"
                type="password"
                class="input"
                placeholder="Enter current password"
              />
              <div v-if="passwordErrors.currentPassword" class="text-red-500 dark:text-red-400 text-sm mt-1">
                {{ passwordErrors.currentPassword }}
              </div>
            </div>

            <div>
              <label for="newPassword" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                New Password
              </label>
              <input
                id="newPassword"
                v-model="passwordForm.newPassword"
                type="password"
                class="input"
                placeholder="Enter new password"
              />
              <div v-if="passwordErrors.newPassword" class="text-red-500 dark:text-red-400 text-sm mt-1">
                {{ passwordErrors.newPassword }}
              </div>
            </div>

            <div>
              <label for="confirmPassword" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                v-model="passwordForm.confirmPassword"
                type="password"
                class="input"
                placeholder="Confirm new password"
              />
              <div v-if="passwordErrors.confirmPassword" class="text-red-500 dark:text-red-400 text-sm mt-1">
                {{ passwordErrors.confirmPassword }}
              </div>
            </div>

            <div class="flex justify-end">
              <button
                @click="changePassword"
                :disabled="authStore.isLoading || !isPasswordFormValid"
                class="btn-primary"
              >
                <span v-if="authStore.isLoading" class="loading-spinner mr-2"></span>
                Change Password
              </button>
            </div>
          </div>
        </div>

        <!-- App Information -->
        <div class="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 class="text-lg font-medium text-gray-900 dark:text-white">About</h3>
          </div>
          <div class="px-6 py-4 space-y-2 text-sm text-gray-500 dark:text-gray-400">
            <p>Todo App Vue.js</p>
            <p>Version 1.0.0</p>
            <p>Built with Vue 3, TypeScript, and TailwindCSS</p>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import AppLayout from '@/components/AppLayout.vue'

const router = useRouter()
const authStore = useAuthStore()
const themeStore = useThemeStore()

const profileForm = ref({
  name: '',
  email: '',
  theme: 'system'
})

const localTheme = ref('system')

// Password form
const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const passwordErrors = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const showSuccessMessage = ref(false)
const successMessage = ref('')
const isUpdating = ref(false)
const isLoading = ref(false)
const isFormInitialized = ref(false)
const enableWatcher = ref(false)

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}

const formatDate = (dateString?: string) => {
  if (!dateString) return 'Unknown'
  return new Date(dateString).toLocaleDateString()
}

const saveProfile = async () => {
  try {
    isUpdating.value = true
    await authStore.updateProfile({
      name: profileForm.value.name,
      email: profileForm.value.email
    })
    showSuccessMessage.value = true
    successMessage.value = 'Profile updated successfully!'
    setTimeout(() => {
      showSuccessMessage.value = false
    }, 3000)
  } catch (error) {
    console.error('Failed to update profile:', error)
  } finally {
    isUpdating.value = false
  }
}

const saveTheme = async () => {
  try {
    isUpdating.value = true
    // Copy local theme selection to profile form
    profileForm.value.theme = localTheme.value
    await authStore.updateProfile({
      theme: localTheme.value
    })
    // Update the theme store to reflect the change
    themeStore.setUserTheme(localTheme.value as any)
    showSuccessMessage.value = true
    successMessage.value = 'Theme updated successfully!'
    setTimeout(() => {
      showSuccessMessage.value = false
    }, 3000)
  } catch (error) {
    console.error('Failed to update theme:', error)
  } finally {
    isUpdating.value = false
  }
}

// Password validation functions
const validateCurrentPassword = (password: string) => {
  if (!password) {
    return 'Current password is required'
  }
  return ''
}

const validateNewPassword = (password: string) => {
  if (!password) {
    return 'New password is required'
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long'
  }
  if (password.length > 128) {
    return 'Password is too long'
  }
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/.test(password)) {
    return 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
  }
  return ''
}

const validateConfirmPassword = (password: string, confirmPassword: string) => {
  if (!confirmPassword) {
    return 'Password confirmation is required'
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match'
  }
  return ''
}

// Computed property for password form validation
const isPasswordFormValid = computed(() => {
  const currentPasswordValid = !validateCurrentPassword(passwordForm.value.currentPassword)
  const newPasswordValid = !validateNewPassword(passwordForm.value.newPassword)
  const confirmPasswordValid = !validateConfirmPassword(passwordForm.value.newPassword, passwordForm.value.confirmPassword)
  
  return currentPasswordValid && newPasswordValid && confirmPasswordValid
})

const changePassword = async () => {
  // Clear previous errors
  passwordErrors.value = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  }

  // Validate form
  const currentPasswordError = validateCurrentPassword(passwordForm.value.currentPassword)
  const newPasswordError = validateNewPassword(passwordForm.value.newPassword)
  const confirmPasswordError = validateConfirmPassword(passwordForm.value.newPassword, passwordForm.value.confirmPassword)

  if (currentPasswordError || newPasswordError || confirmPasswordError) {
    passwordErrors.value = {
      currentPassword: currentPasswordError,
      newPassword: newPasswordError,
      confirmPassword: confirmPasswordError
    }
    return
  }

  try {
    isUpdating.value = true
    await authStore.changePassword(
      passwordForm.value.currentPassword,
      passwordForm.value.newPassword,
      passwordForm.value.confirmPassword
    )
    
    // Clear form on success
    passwordForm.value = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }
    
    showSuccessMessage.value = true
    successMessage.value = 'Password changed successfully!'
    setTimeout(() => {
      showSuccessMessage.value = false
    }, 3000)
  } catch (error) {
    console.error('Failed to change password:', error)
  } finally {
    isUpdating.value = false
  }
}

// Initialize form when user data is available
const initializeForm = () => {
  if (authStore.user) {
    profileForm.value = {
      name: authStore.user.name,
      email: authStore.user.email,
      theme: authStore.user.theme || 'system'
    }
    localTheme.value = authStore.user.theme || 'system'
  }
}

// Watch for changes in user data and update form accordingly
// Only update form if we're not currently updating (to prevent form reset during save)
// and if the watcher is enabled (to prevent reset on page refresh)
watch(() => authStore.user, (newUser) => {
  if (newUser && !isUpdating.value && !isLoading.value && enableWatcher.value) {
    profileForm.value = {
      name: newUser.name,
      email: newUser.email,
      theme: newUser.theme || 'system'
    }
    localTheme.value = newUser.theme || 'system'
  }
}, { deep: true })

onMounted(async () => {
  // Initialize form with user data from localStorage (if available)
  initializeForm()
  isFormInitialized.value = true
  
  // Only load user data from API if we have a token but no user data
  if (!authStore.user && authStore.accessToken) {
    isLoading.value = true
    try {
      await authStore.loadUser()
    } catch (error) {
      console.error('Failed to load user data:', error)
    } finally {
      isLoading.value = false
    }
  }
  
  // Enable watcher only after everything is initialized
  enableWatcher.value = true
})
</script>
