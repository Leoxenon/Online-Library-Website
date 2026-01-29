<template>
  <div class="container my-4">
    <Breadcrumb :items="breadcrumbItems" />

    <div class="row justify-content-center">
      <div class="col-lg-8">
        <div class="card">
          <div class="card-header bg-primary text-white">
            <h4 class="mb-0">
              <i class="bi bi-person-plus-fill me-2"></i>
              Create New User
            </h4>
          </div>
          <div class="card-body">
            <!-- Error Alert -->
            <ErrorAlert v-if="error" :message="error" @dismiss="error = null" />

            <!-- Success Alert -->
            <div v-if="success" class="alert alert-success alert-dismissible fade show">
              <i class="bi bi-check-circle-fill me-2"></i>
              {{ success }}
              <button type="button" class="btn-close" @click="success = null"></button>
            </div>

            <form @submit.prevent="handleSubmit">
              <!-- Email -->
              <div class="mb-3">
                <label for="email" class="form-label">
                  Email <span class="text-danger">*</span>
                </label>
                <input
                  type="email"
                  class="form-control"
                  :class="{ 'is-invalid': errors.email }"
                  id="email"
                  v-model="formData.email"
                  placeholder="user@example.com"
                  required
                />
                <div v-if="errors.email" class="invalid-feedback">
                  {{ errors.email }}
                </div>
              </div>

              <!-- First Name -->
              <div class="mb-3">
                <label for="firstName" class="form-label">First Name</label>
                <input
                  type="text"
                  class="form-control"
                  id="firstName"
                  v-model="formData.firstName"
                  placeholder="John"
                />
              </div>

              <!-- Last Name -->
              <div class="mb-3">
                <label for="lastName" class="form-label">Last Name</label>
                <input
                  type="text"
                  class="form-control"
                  id="lastName"
                  v-model="formData.lastName"
                  placeholder="Doe"
                />
              </div>

              <!-- Password -->
              <div class="mb-3">
                <label for="password" class="form-label">
                  Password <span class="text-danger">*</span>
                </label>
                <input
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': errors.password }"
                  id="password"
                  v-model="formData.password"
                  placeholder="Enter password"
                  required
                />
                <div v-if="errors.password" class="invalid-feedback">
                  {{ errors.password }}
                </div>
                <!-- Password strength indicator -->
                <div v-if="formData.password" class="mt-2">
                  <small>Password strength:</small>
                  <div class="progress" style="height: 5px;">
                    <div
                      class="progress-bar"
                      :class="passwordStrengthClass"
                      :style="{ width: passwordStrengthWidth }"
                    ></div>
                  </div>
                  <small :class="passwordStrengthTextClass">
                    {{ passwordStrengthText }}
                  </small>
                </div>
              </div>

              <!-- Confirm Password -->
              <div class="mb-3">
                <label for="confirmPassword" class="form-label">
                  Confirm Password <span class="text-danger">*</span>
                </label>
                <input
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': errors.confirmPassword }"
                  id="confirmPassword"
                  v-model="formData.confirmPassword"
                  placeholder="Confirm password"
                  required
                />
                <div v-if="errors.confirmPassword" class="invalid-feedback">
                  {{ errors.confirmPassword }}
                </div>
              </div>

              <!-- Role -->
              <div class="mb-3">
                <label for="role" class="form-label">
                  Role <span class="text-danger">*</span>
                </label>
                <select
                  class="form-select"
                  id="role"
                  v-model="formData.role"
                  required
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <!-- Active Status -->
              <div class="mb-4">
                <div class="form-check">
                  <input
                    class="form-check-input"
                    type="checkbox"
                    id="isActive"
                    v-model="formData.isActive"
                  />
                  <label class="form-check-label" for="isActive">
                    Active Account
                  </label>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="d-flex gap-2">
                <button
                  type="submit"
                  class="btn btn-primary"
                  :disabled="loading"
                >
                  <span v-if="loading">
                    <span class="spinner-border spinner-border-sm me-2"></span>
                    Creating...
                  </span>
                  <span v-else>
                    <i class="bi bi-check-circle me-2"></i>
                    Create User
                  </span>
                </button>
                <router-link to="/users" class="btn btn-secondary">
                  <i class="bi bi-x-circle me-2"></i>
                  Cancel
                </router-link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { userAPI } from '@/services/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'

const router = useRouter()

const breadcrumbItems = [
  { text: 'Home', to: '/' },
  { text: 'User Management', to: '/users' },
  { text: 'Create User', active: true }
]

const formData = reactive({
  email: '',
  firstName: '',
  lastName: '',
  password: '',
  confirmPassword: '',
  role: 'user',
  isActive: true
})

const errors = reactive({
  email: '',
  password: '',
  confirmPassword: ''
})

const error = ref(null)
const success = ref(null)
const loading = ref(false)

// Password strength indicator
const passwordStrength = computed(() => {
  const password = formData.password
  if (!password) return 0

  let strength = 0
  if (password.length >= 6) strength++
  if (password.length >= 10) strength++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++
  if (/\d/.test(password)) strength++
  if (/[^a-zA-Z\d]/.test(password)) strength++

  return Math.min(strength, 4)
})

const passwordStrengthWidth = computed(() => {
  return `${(passwordStrength.value / 4) * 100}%`
})

const passwordStrengthClass = computed(() => {
  const classes = ['bg-danger', 'bg-warning', 'bg-info', 'bg-success']
  return classes[Math.max(0, passwordStrength.value - 1)] || 'bg-danger'
})

const passwordStrengthTextClass = computed(() => {
  const classes = ['text-danger', 'text-warning', 'text-info', 'text-success']
  return classes[Math.max(0, passwordStrength.value - 1)] || 'text-danger'
})

const passwordStrengthText = computed(() => {
  const texts = ['Weak', 'Fair', 'Good', 'Strong']
  return texts[Math.max(0, passwordStrength.value - 1)] || 'Too short'
})

function validateForm() {
  errors.email = ''
  errors.password = ''
  errors.confirmPassword = ''
  error.value = null

  let isValid = true

  if (!formData.email) {
    errors.email = 'Email is required'
    isValid = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    errors.email = 'Please enter a valid email address'
    isValid = false
  }

  if (!formData.password) {
    errors.password = 'Password is required'
    isValid = false
  } else if (formData.password.length < 6) {
    errors.password = 'Password must be at least 6 characters'
    isValid = false
  }

  if (!formData.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password'
    isValid = false
  } else if (formData.password !== formData.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match'
    isValid = false
  }

  return isValid
}

async function handleSubmit() {
  if (!validateForm()) {
    return
  }

  loading.value = true
  error.value = null
  success.value = null

  try {
    const userData = {
      email: formData.email,
      firstName: formData.firstName,
      lastName: formData.lastName,
      password: formData.password,
      role: formData.role,
      isActive: formData.isActive
    }

    const response = await userAPI.createUser(userData)

    if (response.success) {
      success.value = 'User created successfully!'
      
      // Redirect after a short delay
      setTimeout(() => {
        router.push('/users')
      }, 1500)
    }
  } catch (err) {
    error.value = err.message || 'Failed to create user'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.form-label {
  font-weight: 500;
}
</style>
