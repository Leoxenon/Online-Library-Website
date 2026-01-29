<template>
  <div class="book-detail-page">
    <div class="container py-4">
      <!-- Breadcrumb -->
      <Breadcrumb :items="breadcrumbItems" />

      <!-- Loading State -->
      <LoadingSpinner v-if="loading" message="Loading book details..." />

      <!-- Error State -->
      <ErrorAlert v-else-if="error" :message="error" @dismiss="error = null" />

      <!-- Book Details -->
      <div v-else-if="book" class="book-details">
        <div class="row">
          <!-- Book Cover -->
          <div class="col-md-4 mb-4">
            <img 
              :src="book.coverImage" 
              :alt="book.title" 
              class="img-fluid rounded shadow"
              @error="handleImageError"
            />
            <div v-if="book.isHighlighted" class="mt-3">
              <span class="badge bg-warning text-dark fs-6">
                <i class="bi bi-star-fill me-1"></i>Featured Book
              </span>
            </div>
          </div>

          <!-- Book Information -->
          <div class="col-md-8">
            <h1 class="display-5 fw-bold mb-3">{{ book.title }}</h1>
            
            <div class="book-meta mb-4">
              <div class="meta-item">
                <i class="bi bi-person-fill text-primary me-2"></i>
                <strong>Author:</strong> {{ book.author }}
              </div>
              <div class="meta-item">
                <i class="bi bi-book-fill text-primary me-2"></i>
                <strong>Publisher:</strong> {{ book.publisher }}
              </div>
              <div class="meta-item">
                <i class="bi bi-calendar-fill text-primary me-2"></i>
                <strong>Year:</strong> {{ book.year }}
              </div>
              <div class="meta-item">
                <i class="bi bi-upc text-primary me-2"></i>
                <strong>ISBN:</strong> {{ book.isbn }}
              </div>
              <div class="meta-item">
                <i class="bi bi-tag-fill text-primary me-2"></i>
                <strong>Category:</strong> 
                <span class="badge bg-primary ms-2">{{ book.category }}</span>
              </div>
              <div class="meta-item">
                <i class="bi bi-geo-alt-fill text-primary me-2"></i>
                <strong>Location:</strong> 
                <span class="badge bg-secondary ms-2">{{ book.location }}</span>
              </div>
              <div class="meta-item">
                <i class="bi bi-eye-fill text-primary me-2"></i>
                <strong>Views:</strong> {{ book.viewCount || 0 }}
              </div>
            </div>

            <div class="book-description mb-4">
              <h4 class="mb-3">Description</h4>
              <p class="lead">{{ book.description }}</p>
            </div>

            <!-- Borrowing Information (Admin only) -->
            <div v-if="isAdmin && currentBorrower" class="alert alert-info mb-3">
              <h6 class="alert-heading">
                <i class="bi bi-info-circle me-2"></i>
                Current Borrower
              </h6>
              <p class="mb-0">
                <strong>{{ currentBorrower.user?.firstName }} {{ currentBorrower.user?.lastName }}</strong>
                ({{ currentBorrower.user?.email }})
                <br>
                <small>Borrowed: {{ formatDate(currentBorrower.borrowDate) }}</small>
                <br>
                <small>Due: {{ formatDate(currentBorrower.dueDate) }}</small>
              </p>
            </div>

            <!-- Book Unavailable Notice (Non-admin users) -->
            <div v-if="!isAdmin && isBookBorrowed" class="alert alert-warning mb-3">
              <h6 class="alert-heading">
                <i class="bi bi-exclamation-triangle me-2"></i>
                Book Unavailable
              </h6>
              <p class="mb-0">
                This book is currently borrowed and will be available when returned.
              </p>
            </div>

            <!-- Action Buttons -->
            <div class="action-buttons d-flex gap-2 flex-wrap">
              <!-- Admin Actions - Edit Button -->
              <template v-if="isAdmin">
                <router-link 
                  :to="`/book/edit/${book._id}`" 
                  class="btn btn-warning"
                >
                  <i class="bi bi-pencil-square me-1"></i>Edit Book
                </router-link>
              </template>

              <!-- Borrow/Return Actions - Available for all authenticated users -->
              <template v-if="isAuthenticated">
                <button
                  v-if="!userHasBorrowed && !isBookBorrowed"
                  class="btn btn-success"
                  @click="borrowBook"
                  :disabled="borrowing"
                >
                  <span v-if="borrowing">
                    <span class="spinner-border spinner-border-sm me-2"></span>
                    Borrowing...
                  </span>
                  <span v-else>
                    <i class="bi bi-book me-1"></i>Borrow Book
                  </span>
                </button>

                <button
                  v-else-if="userHasBorrowed"
                  class="btn btn-info"
                  @click="returnBook"
                  :disabled="returning"
                >
                  <span v-if="returning">
                    <span class="spinner-border spinner-border-sm me-2"></span>
                    Returning...
                  </span>
                  <span v-else>
                    <i class="bi bi-arrow-return-left me-1"></i>Return Book
                  </span>
                </button>

                <button
                  v-else-if="isBookBorrowed"
                  class="btn btn-secondary"
                  disabled
                >
                  <i class="bi bi-lock-fill me-1"></i>Currently Unavailable
                </button>
              </template>

              <!-- Guest User - Show Login Prompt -->
              <template v-else>
                <router-link 
                  to="/login" 
                  class="btn btn-outline-primary"
                >
                  <i class="bi bi-box-arrow-in-right me-1"></i>Sign in to Borrow
                </router-link>
              </template>
            </div>

            <!-- Success/Error Messages -->
            <div v-if="borrowSuccess" class="alert alert-success mt-3">
              <i class="bi bi-check-circle-fill me-2"></i>
              {{ borrowSuccess }}
            </div>
            <div v-if="borrowError" class="alert alert-danger mt-3">
              <i class="bi bi-exclamation-triangle-fill me-2"></i>
              {{ borrowError }}
            </div>
          </div>
        </div>

        <!-- Borrowing History Section (Admin only) -->
        <div v-if="isAdmin" class="borrowing-history mt-5">
          <h3 class="mb-4">
            <i class="bi bi-clock-history me-2"></i>Borrowing History
          </h3>

          <LoadingSpinner v-if="loadingHistory" message="Loading history..." />

          <div v-else-if="borrowHistory.length > 0" class="card">
            <div class="card-body">
              <o-table
                :data="borrowHistory"
                :hoverable="true"
                :striped="true"
                :mobile-cards="false"
              >
                <o-table-column field="user" label="User" v-slot="props">
                  {{ props.row.user?.firstName }} {{ props.row.user?.lastName }}
                  <br>
                  <small class="text-muted">{{ props.row.user?.email }}</small>
                </o-table-column>

                <o-table-column field="borrowDate" label="Borrow Date" v-slot="props" sortable>
                  {{ formatDate(props.row.borrowDate) }}
                </o-table-column>

                <o-table-column field="dueDate" label="Due Date" v-slot="props" sortable>
                  {{ formatDate(props.row.dueDate) }}
                </o-table-column>

                <o-table-column field="returnDate" label="Return Date" v-slot="props" sortable>
                  {{ props.row.returnDate ? formatDate(props.row.returnDate) : '-' }}
                </o-table-column>

                <o-table-column field="status" label="Status" v-slot="props" sortable>
                  <span
                    class="badge"
                    :class="props.row.status === 'active' ? 'bg-success' : 'bg-secondary'"
                  >
                    {{ props.row.status }}
                  </span>
                </o-table-column>

                <template #empty>
                  <div class="text-center py-4">
                    <i class="bi bi-inbox fs-1 text-muted"></i>
                    <p class="text-muted mt-2">No borrowing history</p>
                  </div>
                </template>
              </o-table>

              <!-- History Pagination -->
              <Pagination
                v-if="historyPagination.totalPages > 1"
                :current-page="historyPagination.page"
                :total-pages="historyPagination.totalPages"
                @page-change="changeHistoryPage"
              />
            </div>
          </div>

          <div v-else class="alert alert-info">
            <i class="bi bi-info-circle me-2"></i>
            This book has not been borrowed yet.
          </div>
        </div>

        <!-- Related Books Section -->
        <div v-if="relatedBooks.length > 0" class="related-books mt-5">
          <h3 class="mb-4">
            <i class="bi bi-collection me-2"></i>Related Books in {{ book.category }}
          </h3>
          <div class="row g-4">
            <div 
              v-for="relatedBook in relatedBooks" 
              :key="relatedBook._id"
              class="col-12 col-sm-6 col-lg-4 col-xl-2"
            >
              <BookCard :book="relatedBook" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBook } from '@/composables/useBooks'
import { useAuth } from '@/composables/useAuth'
import { bookAPI, userAPI } from '@/services/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import BookCard from '@/components/BookCard.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'
import Pagination from '@/components/Pagination.vue'

const route = useRoute()
const router = useRouter()
const bookId = ref(route.params.id)

const { user, isAuthenticated, isAdmin } = useAuth()
const { book, loading, error, fetchBook } = useBook(bookId.value)

const relatedBooks = ref([])
const currentBorrower = ref(null)
const userHasBorrowed = ref(false)
const borrowing = ref(false)
const returning = ref(false)
const borrowSuccess = ref('')
const borrowError = ref('')

// Borrowing history (Admin only)
const borrowHistory = ref([])
const loadingHistory = ref(false)
const historyPagination = reactive({
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0
})

const breadcrumbItems = computed(() => {
  const items = [
    { text: 'Books', to: '/books' }
  ]
  
  if (book.value) {
    items.push({ text: book.value.title, to: '#', active: true })
  }
  
  return items
})

// Check if the book is currently borrowed (by any user)
const isBookBorrowed = computed(() => {
  return currentBorrower.value !== null
})

const loadBookDetails = async () => {
  await fetchBook()
  
  // Load related books (same category)
  if (book.value && book.value.category) {
    try {
      const response = await bookAPI.getBooks({
        category: book.value.category,
        limit: 6
      })
      // Filter out the current book
      relatedBooks.value = response.data.filter(b => b._id !== book.value._id)
    } catch (err) {
      console.error('Error loading related books:', err)
    }
  }

  // Check borrowing status
  await checkBorrowingStatus()

  // Load current borrower info (to check availability)
  await loadCurrentBorrower()

  // Load borrowing history if admin
  if (isAdmin.value) {
    await loadBorrowingHistory()
  }
}

const checkBorrowingStatus = async () => {
  if (!user.value || !book.value) return

  try {
    const response = await userAPI.getUserBorrowings(user.value._id, {
      status: 'active'
    })

    if (response.success) {
      userHasBorrowed.value = response.data.some(
        b => b.bookId === book.value._id
      )
    }
  } catch (err) {
    console.error('Error checking borrowing status:', err)
  }
}

const loadCurrentBorrower = async () => {
  if (!book.value) return

  try {
    if (isAdmin.value) {
      // Admin: Get full borrower details
      const response = await bookAPI.getCurrentBorrower(book.value._id)
      if (response.success && response.data) {
        currentBorrower.value = response.data
      } else {
        currentBorrower.value = null
      }
    } else {
      // Regular user: Just check availability
      const response = await bookAPI.checkBookAvailability(book.value._id)
      if (response.success) {
        // Set a flag to indicate book is borrowed (without borrower details)
        currentBorrower.value = response.data.isBorrowed ? { minimal: true } : null
      } else {
        currentBorrower.value = null
      }
    }
  } catch (err) {
    // If error (e.g., 404), the book is not borrowed
    currentBorrower.value = null
    // Only log error for admins (non-admins might get 403)
    if (isAdmin.value) {
      console.error('Error loading current borrower:', err)
    }
  }
}

const loadBorrowingHistory = async () => {
  if (!isAdmin.value || !book.value) return

  loadingHistory.value = true

  try {
    const response = await bookAPI.getBorrowHistory(book.value._id, {
      page: historyPagination.page,
      limit: historyPagination.limit
    })

    if (response.success) {
      borrowHistory.value = response.data
      historyPagination.total = response.pagination.total
      historyPagination.totalPages = response.pagination.totalPages
    }
  } catch (err) {
    console.error('Error loading borrowing history:', err)
  } finally {
    loadingHistory.value = false
  }
}

const changeHistoryPage = (page) => {
  historyPagination.page = page
  loadBorrowingHistory()
}

const borrowBook = async () => {
  borrowing.value = true
  borrowError.value = ''
  borrowSuccess.value = ''

  try {
    const response = await bookAPI.borrowBook(book.value._id)

    if (response.success) {
      borrowSuccess.value = 'Book borrowed successfully!'
      userHasBorrowed.value = true
      
      // Reload borrowing status and current borrower info
      await checkBorrowingStatus()
      await loadCurrentBorrower()
      
      if (isAdmin.value) {
        await loadBorrowingHistory()
      }

      // Clear success message after 3 seconds
      setTimeout(() => {
        borrowSuccess.value = ''
      }, 3000)
    }
  } catch (err) {
    borrowError.value = err.message || 'Failed to borrow book'
    // Clear error message after 5 seconds
    setTimeout(() => {
      borrowError.value = ''
    }, 5000)
  } finally {
    borrowing.value = false
  }
}

const returnBook = async () => {
  returning.value = true
  borrowError.value = ''
  borrowSuccess.value = ''

  try {
    const response = await bookAPI.returnBook(book.value._id)

    if (response.success) {
      borrowSuccess.value = 'Book returned successfully!'
      userHasBorrowed.value = false
      
      // Reload borrowing status and current borrower info
      await checkBorrowingStatus()
      await loadCurrentBorrower()
      
      if (isAdmin.value) {
        await loadBorrowingHistory()
      }

      // Clear success message after 3 seconds
      setTimeout(() => {
        borrowSuccess.value = ''
      }, 3000)
    }
  } catch (err) {
    borrowError.value = err.message || 'Failed to return book'
    // Clear error message after 5 seconds
    setTimeout(() => {
      borrowError.value = ''
    }, 5000)
  } finally {
    returning.value = false
  }
}

const incrementViewCount = async () => {
  if (book.value && book.value._id) {
    // Check if this book has already been viewed in this session
    const viewedBooks = JSON.parse(sessionStorage.getItem('viewedBooks') || '[]')
    
    if (!viewedBooks.includes(book.value._id)) {
      try {
        await bookAPI.incrementViewCount(book.value._id)
        // Mark this book as viewed in current session
        viewedBooks.push(book.value._id)
        sessionStorage.setItem('viewedBooks', JSON.stringify(viewedBooks))
      } catch (err) {
        // Silent fail for view count increment - don't show error to user
        console.error('Error incrementing view count:', err)
      }
    }
  }
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

const goBack = () => {
  router.back()
}

const handleImageError = (event) => {
  event.target.src = 'https://via.placeholder.com/400x600?text=No+Image'
}

onMounted(async () => {
  await loadBookDetails()
  // Increment view count only after book is loaded successfully
  await incrementViewCount()
})

// Watch for route changes (in case user navigates to another book detail page)
watch(() => route.params.id, async (newId) => {
  if (newId && route.name === 'BookDetail') {
    bookId.value = newId
    await loadBookDetails()
    await incrementViewCount()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
})
</script>

<style scoped>
.book-details img {
  max-height: 600px;
  object-fit: cover;
  width: 100%;
}

.book-meta {
  font-size: 1.1rem;
}

.meta-item {
  padding: 0.75rem 0;
  border-bottom: 1px solid #e9ecef;
}

.meta-item:last-child {
  border-bottom: none;
}

.book-description {
  background-color: #f8f9fa;
  padding: 1.5rem;
  border-radius: 0.5rem;
}

.book-description p {
  margin-bottom: 0;
  line-height: 1.8;
}

.related-books h3 {
  font-size: 1.5rem;
  font-weight: 700;
  color: #333;
}

/* Ensure Oruga table uses Bootstrap styling */
:deep(.o-table) {
  width: 100%;
}

:deep(.o-table__wrapper) {
  overflow-x: auto;
}

:deep(.o-table table) {
  width: 100%;
  border-collapse: collapse;
}

:deep(.o-table th),
:deep(.o-table td) {
  padding: 0.75rem;
  border: 1px solid #dee2e6;
  text-align: left;
}

:deep(.o-table th) {
  background-color: #f8f9fa;
  font-weight: 600;
  border-bottom: 2px solid #dee2e6;
}

:deep(.o-table tbody tr:hover) {
  background-color: #f8f9fa;
}

:deep(.o-table .is-sortable) {
  cursor: pointer;
}

:deep(.o-table .is-sortable:hover) {
  background-color: #e9ecef;
}

@media (max-width: 767px) {
  .book-meta {
    font-size: 1rem;
  }
  
  .action-buttons {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  
  .action-buttons .btn {
    width: 100%;
  }
}
</style>
