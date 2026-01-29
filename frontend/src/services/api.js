// API base configuration
const API_BASE_URL = '/api'

// Get JWT token from localStorage
function getAuthToken() {
  return localStorage.getItem('token')
}

// Get auth headers
function getAuthHeaders() {
  const token = getAuthToken()
  const headers = {
    'Content-Type': 'application/json',
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  
  return headers
}

// Helper function to handle API responses
async function handleResponse(response) {
  const data = await response.json()
  
  if (!response.ok) {
    // Handle 401 errors (unauthorized)
    // Only clear token and redirect if we had a token (it might be expired)
    // Don't redirect if user wasn't logged in to begin with
    if (response.status === 401) {
      const hadToken = !!localStorage.getItem('token')
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      
      // Only redirect to login if user was previously authenticated
      // This allows guest users to browse without forced login
      if (hadToken) {
        window.location.href = '/login'
      }
    }
    throw new Error(data.error || 'An error occurred')
  }
  
  return data
}

// Authentication API endpoints
export const authAPI = {
  // Login
  async login(email, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password })
    })
    return handleResponse(response)
  },
  
  // Logout (client-side only)
  logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },
  
  // Check if user is logged in
  isAuthenticated() {
    return !!getAuthToken()
  },
  
  // Get current user from localStorage
  getCurrentUser() {
    const userStr = localStorage.getItem('user')
    return userStr ? JSON.parse(userStr) : null
  }
}

// Book API endpoints
export const bookAPI = {
  // Get all books with pagination and filters
  async getBooks(params = {}) {
    const queryParams = new URLSearchParams()
    
    if (params.keyword) queryParams.append('keyword', params.keyword)
    if (params.category) queryParams.append('category', params.category)
    if (params.location) queryParams.append('location', params.location)
    if (params.sortBy) queryParams.append('sortBy', params.sortBy)
    if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder)
    if (params.isHighlighted !== undefined) queryParams.append('isHighlighted', params.isHighlighted)
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    
    const url = `${API_BASE_URL}/books?${queryParams.toString()}`
    const response = await fetch(url, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Get a single book by ID
  async getBook(id) {
    const response = await fetch(`${API_BASE_URL}/books/${id}`, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Create a new book
  async createBook(bookData) {
    const response = await fetch(`${API_BASE_URL}/books`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(bookData)
    })
    return handleResponse(response)
  },
  
  // Update an existing book
  async updateBook(id, bookData) {
    const response = await fetch(`${API_BASE_URL}/books/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(bookData)
    })
    return handleResponse(response)
  },
  
  // Delete a book
  async deleteBook(id) {
    const response = await fetch(`${API_BASE_URL}/books/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },

  // Increment view count for a book
  async incrementViewCount(id) {
    const response = await fetch(`${API_BASE_URL}/books/${id}/view`, {
      method: 'POST'
    })
    return handleResponse(response)
  },
  
  // Borrow a book
  async borrowBook(id, data = {}) {
    const response = await fetch(`${API_BASE_URL}/books/${id}/borrow`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    })
    return handleResponse(response)
  },
  
  // Return a book
  async returnBook(id, data = {}) {
    const response = await fetch(`${API_BASE_URL}/books/${id}/return`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    })
    return handleResponse(response)
  },
  
  // Get borrowing history for a book (Admin only)
  async getBorrowHistory(id, params = {}) {
    const queryParams = new URLSearchParams()
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    
    const url = `${API_BASE_URL}/books/${id}/borrow-history?${queryParams.toString()}`
    const response = await fetch(url, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Get current borrower info (Admin only)
  async getCurrentBorrower(id) {
    const response = await fetch(`${API_BASE_URL}/books/${id}/current-borrower`, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Check book availability (All authenticated users)
  async checkBookAvailability(id) {
    const response = await fetch(`${API_BASE_URL}/books/${id}/availability`, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Get trending books
  async getTrendingBooks(limit = 6) {
    const response = await fetch(`${API_BASE_URL}/trending?limit=${limit}`, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Get hot books
  async getHotBooks(limit = 6) {
    const response = await fetch(`${API_BASE_URL}/hot?limit=${limit}`, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },

  // Get user's borrowing records (for a specific user)
  async getUserBorrowings(userId, params = {}) {
    const queryParams = new URLSearchParams()
    if (params.status) queryParams.append('status', params.status)
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    
    const url = `${API_BASE_URL}/users/${userId}/borrowings?${queryParams.toString()}`
    const response = await fetch(url, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },

  // Alias methods for consistency
  async getById(id) {
    return this.getBook(id)
  }
}

// User API endpoints
export const userAPI = {
  // Get all users with pagination and filters (Admin only)
  async getUsers(params = {}) {
    const queryParams = new URLSearchParams()
    
    if (params.keyword) queryParams.append('keyword', params.keyword)
    if (params.role) queryParams.append('role', params.role)
    if (params.sortBy) queryParams.append('sortBy', params.sortBy)
    if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder)
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    
    const url = `${API_BASE_URL}/users?${queryParams.toString()}`
    const response = await fetch(url, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Get a single user by ID (Admin only)
  async getUser(id) {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Create a new user (Admin only)
  async createUser(userData) {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(userData)
    })
    return handleResponse(response)
  },
  
  // Update a user (Admin only)
  async updateUser(id, userData) {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(userData)
    })
    return handleResponse(response)
  },
  
  // Delete a user (Admin only)
  async deleteUser(id) {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },
  
  // Get user's borrowing records
  async getUserBorrowings(id, params = {}) {
    const queryParams = new URLSearchParams()
    if (params.status) queryParams.append('status', params.status)
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    
    const url = `${API_BASE_URL}/users/${id}/borrowings?${queryParams.toString()}`
    const response = await fetch(url, {
      headers: getAuthHeaders()
    })
    return handleResponse(response)
  },

  // Alias methods for consistency
  async getAll() {
    return this.getUsers()
  },

  async getById(id) {
    return this.getUser(id)
  },

  async create(userData) {
    return this.createUser(userData)
  },

  async update(id, userData) {
    return this.updateUser(id, userData)
  },

  async delete(id) {
    return this.deleteUser(id)
  }
}

// Constants for form validation
export const CATEGORIES = [
  'Science', 'Technology', 'Engineering', 'Mathematics',
  'Arts', 'Literature', 'History', 'Geography',
  'Philosophy', 'Psychology', 'Sociology', 'Economics',
  'Business', 'Law', 'Medicine', 'Health',
  'Education', 'Politics', 'Religion', 'Environment'
]

export const LOCATIONS = [
  'Shelf A1', 'Shelf A2', 'Shelf A3',
  'Shelf B1', 'Shelf B2', 'Shelf B3',
  'Shelf C1', 'Shelf C2', 'Shelf C3'
]
