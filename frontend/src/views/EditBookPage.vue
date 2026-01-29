<template>
  <div class="edit-book-page">
    <div class="container py-4">
      <!-- Breadcrumb -->
      <Breadcrumb :items="breadcrumbItems" />

      <div class="row justify-content-center">
        <div class="col-lg-8">
          <div class="page-header mb-4">
            <h1 class="mb-3">
              <i class="bi bi-pencil-square me-2"></i>Edit Book
            </h1>
            <p class="text-muted">Update book information or delete the book</p>
          </div>

          <!-- Loading State -->
          <LoadingSpinner v-if="loading && !book" message="Loading book details..." />

          <!-- Error State -->
          <ErrorAlert :message="error" @dismiss="error = null" />

          <!-- Success Message -->
          <div v-if="successMessage" class="alert alert-success alert-dismissible fade show" role="alert">
            <i class="bi bi-check-circle-fill me-2"></i>
            <strong>Success!</strong> {{ successMessage }}
            <button type="button" class="btn-close" @click="successMessage = null"></button>
          </div>

          <!-- Edit Book Form -->
          <div v-if="book" class="card">
            <div class="card-body">
              <form @submit.prevent="handleUpdate">
                <div class="mb-3">
                  <label for="title" class="form-label">
                    Title <span class="text-danger">*</span>
                  </label>
                  <input 
                    type="text" 
                    class="form-control" 
                    id="title"
                    v-model="formData.title"
                    required
                  />
                </div>

                <div class="mb-3">
                  <label for="author" class="form-label">
                    Author <span class="text-danger">*</span>
                  </label>
                  <input 
                    type="text" 
                    class="form-control" 
                    id="author"
                    v-model="formData.author"
                    required
                  />
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label for="isbn" class="form-label">
                      ISBN <span class="text-danger">*</span>
                    </label>
                    <input 
                      type="text" 
                      class="form-control" 
                      id="isbn"
                      v-model="formData.isbn"
                      required
                    />
                  </div>
                  <div class="col-md-6 mb-3">
                    <label for="year" class="form-label">
                      Publication Year <span class="text-danger">*</span>
                    </label>
                    <input 
                      type="number" 
                      class="form-control" 
                      id="year"
                      v-model="formData.year"
                      required
                      min="1000"
                      :max="new Date().getFullYear() + 1"
                    />
                  </div>
                </div>

                <div class="mb-3">
                  <label for="publisher" class="form-label">
                    Publisher <span class="text-danger">*</span>
                  </label>
                  <input 
                    type="text" 
                    class="form-control" 
                    id="publisher"
                    v-model="formData.publisher"
                    required
                  />
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label for="category" class="form-label">
                      Category <span class="text-danger">*</span>
                    </label>
                    <select 
                      class="form-select" 
                      id="category"
                      v-model="formData.category"
                      required
                    >
                      <option value="">Select a category</option>
                      <option v-for="cat in categories" :key="cat" :value="cat">
                        {{ cat }}
                      </option>
                    </select>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label for="location" class="form-label">
                      Location <span class="text-danger">*</span>
                    </label>
                    <select 
                      class="form-select" 
                      id="location"
                      v-model="formData.location"
                      required
                    >
                      <option value="">Select a location</option>
                      <option v-for="loc in locations" :key="loc" :value="loc">
                        {{ loc }}
                      </option>
                    </select>
                  </div>
                </div>

                <div class="mb-3">
                  <label for="coverImage" class="form-label">
                    Cover Image URL <span class="text-danger">*</span>
                  </label>
                  <input 
                    type="text" 
                    class="form-control" 
                    id="coverImage"
                    v-model="formData.coverImage"
                    required
                  />
                  <div v-if="formData.coverImage" class="mt-2">
                    <img 
                      :src="formData.coverImage" 
                      alt="Cover preview" 
                      class="img-thumbnail"
                      style="max-height: 200px;"
                      @error="handleImageError"
                    />
                  </div>
                </div>

                <div class="mb-3">
                  <label for="description" class="form-label">
                    Description <span class="text-danger">*</span>
                  </label>
                  <textarea 
                    class="form-control" 
                    id="description"
                    v-model="formData.description"
                    required
                    rows="5"
                  ></textarea>
                </div>

                <div class="mb-4">
                  <div class="form-check">
                    <input 
                      class="form-check-input" 
                      type="checkbox" 
                      id="isHighlighted"
                      v-model="formData.isHighlighted"
                    />
                    <label class="form-check-label" for="isHighlighted">
                      <i class="bi bi-star me-1"></i>Mark as Featured Book
                    </label>
                  </div>
                </div>

                <div class="d-flex gap-2 flex-wrap">
                  <button 
                    type="submit" 
                    class="btn btn-primary btn-lg"
                    :disabled="loading"
                  >
                    <span v-if="loading">
                      <span class="spinner-border spinner-border-sm me-2"></span>
                      Updating...
                    </span>
                    <span v-else>
                      <i class="bi bi-check-circle me-1"></i>Update Book
                    </span>
                  </button>
                  <button 
                    type="button" 
                    class="btn btn-danger btn-lg"
                    @click="showDeleteConfirm = true"
                    :disabled="loading"
                  >
                    <i class="bi bi-trash me-1"></i>Delete Book
                  </button>
                  <router-link 
                    :to="`/book/detail/${bookId}`" 
                    class="btn btn-outline-secondary btn-lg"
                  >
                    <i class="bi bi-x-circle me-1"></i>Cancel
                  </router-link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div 
      v-if="showDeleteConfirm" 
      class="modal show d-block" 
      tabindex="-1"
      style="background-color: rgba(0, 0, 0, 0.5);"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              <i class="bi bi-exclamation-triangle text-danger me-2"></i>Confirm Delete
            </h5>
            <button 
              type="button" 
              class="btn-close" 
              @click="showDeleteConfirm = false"
            ></button>
          </div>
          <div class="modal-body">
            <p>Are you sure you want to delete this book?</p>
            <p class="text-muted mb-0">
              <strong>{{ book?.title }}</strong> by {{ book?.author }}
            </p>
            <p class="text-danger mt-2 mb-0">
              <small>This action cannot be undone.</small>
            </p>
          </div>
          <div class="modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary" 
              @click="showDeleteConfirm = false"
              :disabled="loading"
            >
              Cancel
            </button>
            <button 
              type="button" 
              class="btn btn-danger"
              @click="handleDelete"
              :disabled="loading"
            >
              <span v-if="loading">
                <span class="spinner-border spinner-border-sm me-2"></span>
                Deleting...
              </span>
              <span v-else>
                <i class="bi bi-trash me-1"></i>Delete
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBook } from '@/composables/useBooks'
import { CATEGORIES, LOCATIONS } from '@/services/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'

const route = useRoute()
const router = useRouter()
const bookId = ref(route.params.id)

const { book, loading, error, fetchBook, updateBook, deleteBook } = useBook(bookId.value)

const breadcrumbItems = computed(() => {
  const items = [
    { text: 'Books', to: '/books' }
  ]
  
  if (book.value) {
    items.push({ text: book.value.title, to: `/book/detail/${book.value._id}` })
    items.push({ text: 'Edit', to: '#', active: true })
  } else {
    items.push({ text: 'Edit', to: '#', active: true })
  }
  
  return items
})

const categories = CATEGORIES
const locations = LOCATIONS
const successMessage = ref(null)
const showDeleteConfirm = ref(false)

const formData = ref({
  title: '',
  author: '',
  isbn: '',
  year: '',
  publisher: '',
  category: '',
  location: '',
  coverImage: '',
  description: '',
  isHighlighted: false
})

const loadBook = async () => {
  await fetchBook()
  
  if (book.value) {
    // Populate form with book data
    formData.value = {
      title: book.value.title,
      author: book.value.author,
      isbn: book.value.isbn,
      year: book.value.year,
      publisher: book.value.publisher,
      category: book.value.category,
      location: book.value.location,
      coverImage: book.value.coverImage,
      description: book.value.description,
      isHighlighted: book.value.isHighlighted || false
    }
  }
}

const handleUpdate = async () => {
  successMessage.value = null
  
  try {
    await updateBook(formData.value)
    successMessage.value = 'Book has been updated successfully!'
    
    // Redirect after a short delay
    setTimeout(() => {
      router.push(`/book/detail/${bookId.value}`)
    }, 1500)
  } catch (err) {
    console.error('Error updating book:', err)
  }
}

const handleDelete = async () => {
  try {
    await deleteBook()
    showDeleteConfirm.value = false
    
    // Redirect to books list after successful deletion
    router.push('/books')
  } catch (err) {
    console.error('Error deleting book:', err)
    showDeleteConfirm.value = false
  }
}

const handleImageError = (event) => {
  event.target.src = 'https://via.placeholder.com/200x300?text=Invalid+Image'
}

onMounted(() => {
  loadBook()
})

// Watch for route changes
watch(() => route.params.id, (newId) => {
  if (newId) {
    bookId.value = newId
    loadBook()
  }
})
</script>

<style scoped>
.page-header h1 {
  font-size: 2rem;
  font-weight: 700;
  color: #333;
}

.card {
  border: none;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.form-label {
  font-weight: 600;
  color: #555;
}

.form-label .text-danger {
  font-weight: 700;
}

.img-thumbnail {
  border: 2px solid #dee2e6;
}

.modal.show {
  display: block;
}
</style>
