import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '@/views/HomePage.vue'
import BooksPage from '@/views/BooksPage.vue'
import SearchPage from '@/views/SearchPage.vue'
import BookDetailPage from '@/views/BookDetailPage.vue'
import AddBookPage from '@/views/AddBookPage.vue'
import EditBookPage from '@/views/EditBookPage.vue'
import LoginPage from '@/views/LoginPage.vue'
import UserListPage from '@/views/UserListPage.vue'
import CreateUserPage from '@/views/CreateUserPage.vue'
import EditUserPage from '@/views/EditUserPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: LoginPage,
      meta: { requiresGuest: true }
    },
    {
      path: '/',
      name: 'Home',
      component: HomePage
    },
    {
      path: '/books',
      name: 'Books',
      component: BooksPage
    },
    {
      path: '/search',
      name: 'Search',
      component: SearchPage
    },
    {
      path: '/book/detail/:id',
      name: 'BookDetail',
      component: BookDetailPage
    },
    {
      path: '/book/add',
      name: 'AddBook',
      component: AddBookPage,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/book/edit/:id',
      name: 'EditBook',
      component: EditBookPage,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/users',
      name: 'UserList',
      component: UserListPage,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/users/create',
      name: 'CreateUser',
      component: CreateUserPage,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/users/edit/:id',
      name: 'EditUser',
      component: EditUserPage,
      meta: { requiresAuth: true, requiresAdmin: true }
    }
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// Navigation guards
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const userStr = localStorage.getItem('user')
  const user = userStr ? JSON.parse(userStr) : null
  
  const isAuthenticated = !!token
  const isAdmin = user?.role === 'admin'
  
  // Check if route requires authentication
  if (to.meta.requiresAuth && !isAuthenticated) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }
  
  // Check if route requires admin role
  if (to.meta.requiresAdmin && !isAdmin) {
    next({ name: 'Home' })
    return
  }
  
  // Redirect to home if already logged in and trying to access login page
  if (to.meta.requiresGuest && isAuthenticated) {
    next({ name: 'Home' })
    return
  }
  
  next()
})

export default router

