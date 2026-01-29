<template>
  <div class="add-book-page">
    <div class="container py-4">
      <!-- Breadcrumb -->
      <Breadcrumb :items="breadcrumbItems" />

      <div class="row justify-content-center">
        <div class="col-lg-8">
          <div class="page-header mb-4">
            <h1 class="mb-3">
              <i class="bi bi-plus-circle me-2"></i>Add New Book
            </h1>
            <p class="text-muted">Fill in the form below to add a new book to the library</p>
          </div>

          <!-- Success Message -->
          <div v-if="successMessage" class="alert alert-success alert-dismissible fade show" role="alert">
            <i class="bi bi-check-circle-fill me-2"></i>
            <strong>Success!</strong> {{ successMessage }}
            <button type="button" class="btn-close" @click="successMessage = null"></button>
          </div>

          <!-- Error Message -->
          <ErrorAlert :message="error" @dismiss="error = null" />

          <!-- Validation Errors -->
          <div v-if="validationErrors.length > 0" class="alert alert-danger">
            <strong>Please fix the following errors:</strong>
            <ul class="mb-0 mt-2">
              <li v-for="(err, index) in validationErrors" :key="index">{{ err }}</li>
            </ul>
          </div>

          <!-- Add Book Form -->
          <div class="card">
            <div class="card-body">
              <form @submit.prevent="handleSubmit">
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
                    placeholder="Enter book title"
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
                    placeholder="Enter author name"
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
                      placeholder="Enter ISBN"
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
                      placeholder="Enter year"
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
                    placeholder="Enter publisher name"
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
                    placeholder="Enter cover image URL or base64"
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
                    placeholder="Enter book description"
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

                <div class="d-flex gap-2">
                  <button 
                    type="submit" 
                    class="btn btn-primary btn-lg"
                    :disabled="loading"
                  >
                    <span v-if="loading">
                      <span class="spinner-border spinner-border-sm me-2"></span>
                      Adding...
                    </span>
                    <span v-else>
                      <i class="bi bi-plus-circle me-1"></i>Add Book
                    </span>
                  </button>
                  <button 
                    type="button" 
                    class="btn btn-outline-secondary btn-lg"
                    @click="resetForm"
                    :disabled="loading"
                  >
                    <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
                  </button>
                  <router-link 
                    to="/books" 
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
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useBookForm } from '@/composables/useBooks'
import { CATEGORIES, LOCATIONS } from '@/services/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'

const router = useRouter()
const { loading, error, validationErrors, createBook } = useBookForm()

const breadcrumbItems = [
  { text: 'Books', to: '/books' },
  { text: 'Add', to: '#', active: true }
]

const categories = CATEGORIES
const locations = LOCATIONS
const successMessage = ref(null)

const formData = ref({
  title: '',
  author: '',
  isbn: '',
  year: new Date().getFullYear(),
  publisher: '',
  category: '',
  location: '',
  coverImage: '',
  description: '',
  isHighlighted: false
})

const handleSubmit = async () => {
  successMessage.value = null
  validationErrors.value = []
  
  try {
    const response = await createBook(formData.value)
    successMessage.value = 'Book has been added successfully!'
    
    // Reset form after successful submission
    setTimeout(() => {
      router.push(`/book/detail/${response.data._id}`)
    }, 1500)
  } catch (err) {
    // Error is handled by the composable
    console.error('Error adding book:', err)
  }
}

const resetForm = () => {
  formData.value = {
    title: '',
    author: '',
    isbn: '',
    year: new Date().getFullYear(),
    publisher: '',
    category: '',
    location: '',
    coverImage: '',
    description: '',
    isHighlighted: false
  }
  successMessage.value = null
  error.value = null
  validationErrors.value = []
}

const handleImageError = (event) => {
  event.target.src = 'https://via.placeholder.com/200x300?text=Invalid+Image'
}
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
</style>
