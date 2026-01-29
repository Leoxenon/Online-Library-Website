<template>
  <nav class="navbar navbar-expand-lg navbar-dark bg-primary">
    <div class="container-fluid">
      <router-link class="navbar-brand" to="/">
        <i class="bi bi-book-half me-2"></i>
        Online Library
      </router-link>
      <button 
        class="navbar-toggler" 
        type="button" 
        data-bs-toggle="collapse" 
        data-bs-target="#navbarNav"
        aria-controls="navbarNav" 
        aria-expanded="false" 
        aria-label="Toggle navigation"
      >
        <span class="navbar-toggler-icon"></span>
      </button>
      <div class="collapse navbar-collapse" id="navbarNav">
        <ul class="navbar-nav me-auto">
          <li class="nav-item">
            <router-link class="nav-link" to="/" exact-active-class="active">
              <i class="bi bi-house-door me-1"></i>
              Home
            </router-link>
          </li>
          <li class="nav-item">
            <router-link class="nav-link" to="/books" active-class="active">
              <i class="bi bi-book me-1"></i>
              Books
            </router-link>
          </li>
          <li class="nav-item">
            <router-link class="nav-link" to="/search" active-class="active">
              <i class="bi bi-search me-1"></i>
              Search
            </router-link>
          </li>
          <!-- Admin-only links -->
          <li v-if="isAdmin" class="nav-item">
            <router-link class="nav-link" to="/book/add" active-class="active">
              <i class="bi bi-plus-circle me-1"></i>
              Add Book
            </router-link>
          </li>
          <li v-if="isAdmin" class="nav-item">
            <router-link class="nav-link" to="/users" active-class="active">
              <i class="bi bi-people me-1"></i>
              User Management
            </router-link>
          </li>
        </ul>
        
        <!-- User info and logout (for authenticated users) -->
        <ul v-if="isAuthenticated" class="navbar-nav">
          <li class="nav-item dropdown">
            <a 
              class="nav-link dropdown-toggle" 
              href="#" 
              id="navbarDropdown" 
              role="button" 
              data-bs-toggle="dropdown" 
              aria-expanded="false"
            >
              <i class="bi bi-person-circle me-1"></i>
              {{ userDisplayName }}
              <span v-if="isAdmin" class="badge bg-warning text-dark ms-1">Admin</span>
            </a>
            <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="navbarDropdown">
              <li>
                <span class="dropdown-item-text">
                  <small class="text-muted">{{ user?.email }}</small>
                </span>
              </li>
              <li><hr class="dropdown-divider"></li>
              <li>
                <a class="dropdown-item" href="#" @click.prevent="handleLogout">
                  <i class="bi bi-box-arrow-right me-2"></i>
                  Logout
                </a>
              </li>
            </ul>
          </li>
        </ul>

        <!-- Sign in button (for guests) -->
        <ul v-else class="navbar-nav">
          <li class="nav-item">
            <router-link class="nav-link" to="/login">
              <i class="bi bi-box-arrow-in-right me-1"></i>
              Sign in
            </router-link>
          </li>
        </ul>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const router = useRouter()
const { user, isAuthenticated, isAdmin, logout } = useAuth()

const userDisplayName = computed(() => {
  if (!user.value) return 'User'
  const firstName = user.value.firstName || ''
  const lastName = user.value.lastName || ''
  return firstName || lastName ? `${firstName} ${lastName}`.trim() : user.value.email.split('@')[0]
})

function handleLogout() {
  logout()
  router.push('/login')
}
</script>

<style scoped>
.navbar-brand {
  font-weight: 600;
  font-size: 1.25rem;
}

.nav-link {
  transition: all 0.3s ease;
}

.nav-link:hover {
  transform: translateY(-2px);
}

.nav-link.active {
  font-weight: 600;
}

.dropdown-item:hover {
  background-color: rgba(0, 0, 0, 0.05);
}
</style>
