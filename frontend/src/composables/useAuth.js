import { ref, computed } from 'vue'
import { authAPI } from '@/services/api'

const user = ref(null)
const token = ref(null)

// Initialize from localStorage
const storedToken = localStorage.getItem('token')
const storedUser = localStorage.getItem('user')

if (storedToken && storedUser) {
  token.value = storedToken
  try {
    user.value = JSON.parse(storedUser)
  } catch (e) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }
}

export function useAuth() {
  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const currentUser = computed(() => user.value)

  async function login(email, password) {
    try {
      const response = await authAPI.login(email, password)
      
      if (response.success) {
        token.value = response.token
        user.value = response.user
        
        // Store in localStorage
        localStorage.setItem('token', response.token)
        localStorage.setItem('user', JSON.stringify(response.user))
        
        return { success: true }
      } else {
        return { success: false, error: response.error || 'Login failed' }
      }
    } catch (error) {
      return { success: false, error: error.message || 'Login failed' }
    }
  }

  function logout() {
    token.value = null
    user.value = null
    authAPI.logout()
  }

  return {
    user: currentUser,
    isAuthenticated,
    isAdmin,
    login,
    logout
  }
}
