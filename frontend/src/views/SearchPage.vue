<template>
  <div class="search-page">
    <div class="container-fluid py-4">
      <div class="row">
        <!-- Left Side: Search Results -->
        <div class="col-lg-9">
          <!-- Breadcrumb -->
          <Breadcrumb :items="breadcrumbItems" class="mb-4" />

          <!-- Loading State -->
          <LoadingSpinner v-if="loading" message="Searching..." />

          <!-- Error State -->
          <ErrorAlert v-else-if="error" :message="error" @dismiss="error = null" />

          <!-- Search Results -->
          <div v-else-if="hasSearched">
            <div v-if="books.length > 0">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <p class="text-muted mb-0">
                  Found {{ pagination.total }} book{{ pagination.total !== 1 ? 's' : '' }}
                </p>
                <small class="text-muted">
                  Sorted by: {{ getSortLabel(searchParams.sortBy) }} 
                  ({{ searchParams.sortOrder === 'asc' ? 'Ascending' : 'Descending' }})
                </small>
              </div>

              <div class="row g-4 mb-4">
                <div 
                  v-for="book in books" 
                  :key="book._id"
                  class="col-12 col-md-6"
                >
                  <BookCard :book="book" />
                </div>
              </div>

              <!-- Pagination -->
              <Pagination 
                :current-page="pagination.page"
                :total-pages="pagination.totalPages"
                @page-change="handlePageChange"
              />
            </div>

            <!-- No Results -->
            <div v-else class="text-center py-5">
              <i class="bi bi-search display-1 text-muted"></i>
              <h3 class="mt-3">No results found</h3>
              <p class="text-muted">
                We couldn't find any books matching your search criteria.
              </p>
            </div>
          </div>

          <!-- Initial State (No Search Yet) -->
          <div v-else class="text-center py-5">
            <i class="bi bi-search display-1 text-primary"></i>
            <h3 class="mt-3">Start Your Search</h3>
            <p class="text-muted">
              Use the search form on the right to find books in our collection.
            </p>
          </div>
        </div>

        <!-- Right Side: Search Form -->
        <div class="col-lg-3">
          <div class="search-sidebar">
            <div class="card">
              <div class="card-body">
                <form @submit.prevent="performSearch">
                  <div class="mb-3">
                    <label for="keyword" class="form-label">Search</label>
                    <input 
                      type="text" 
                      class="form-control" 
                      id="keyword"
                      v-model="searchParams.keyword"
                      placeholder="Title, author, ISBN..."
                    />
                  </div>

                  <div class="mb-3">
                    <label for="category" class="form-label">Category</label>
                    <select 
                      class="form-select" 
                      id="category"
                      v-model="searchParams.category"
                    >
                      <option value="">All Categories</option>
                      <option v-for="cat in categories" :key="cat" :value="cat">
                        {{ cat }}
                      </option>
                    </select>
                  </div>

                  <div class="mb-3">
                    <label for="location" class="form-label">Location</label>
                    <select 
                      class="form-select" 
                      id="location"
                      v-model="searchParams.location"
                    >
                      <option value="">All Locations</option>
                      <option v-for="loc in locations" :key="loc" :value="loc">
                        {{ loc }}
                      </option>
                    </select>
                  </div>

                  <div class="mb-3">
                    <label for="sortBy" class="form-label">Sort By</label>
                    <select 
                      class="form-select" 
                      id="sortBy"
                      v-model="searchParams.sortBy"
                    >
                      <option value="updatedAt">Last Updated</option>
                      <option value="title">Title</option>
                      <option value="author">Author</option>
                      <option value="year">Year</option>
                      <option value="createdAt">Publication Date</option>
                    </select>
                  </div>

                  <div class="mb-3">
                    <label for="sortOrder" class="form-label">Order</label>
                    <select 
                      class="form-select" 
                      id="sortOrder"
                      v-model="searchParams.sortOrder"
                    >
                      <option value="asc">Ascending</option>
                      <option value="desc">Descending</option>
                    </select>
                  </div>

                  <button type="submit" class="btn btn-primary w-100 mb-2">
                    <i class="bi bi-search me-1"></i>Search
                  </button>
                  
                  <button 
                    type="button" 
                    class="btn btn-outline-secondary w-100"
                    @click="clearFilters"
                  >
                    <i class="bi bi-x-circle me-1"></i>Clear Filters
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBooks } from '@/composables/useBooks'
import { CATEGORIES, LOCATIONS } from '@/services/api'
import BookCard from '@/components/BookCard.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'
import Pagination from '@/components/Pagination.vue'
import Breadcrumb from '@/components/Breadcrumb.vue'

const route = useRoute()
const router = useRouter()
const { books, loading, error, pagination, fetchBooks } = useBooks()

const categories = CATEGORIES
const locations = LOCATIONS
const hasSearched = ref(false)

const breadcrumbItems = ref([
  { text: 'Search', to: null }
])

const searchParams = ref({
  keyword: '',
  category: '',
  location: '',
  sortBy: 'updatedAt',
  sortOrder: 'desc'
})

const performSearch = async (page = 1) => {
  hasSearched.value = true
  
  const params = {
    page,
    limit: 4,
    sortBy: searchParams.value.sortBy || 'updatedAt',
    sortOrder: searchParams.value.sortOrder || 'desc'
  }

  if (searchParams.value.keyword) params.keyword = searchParams.value.keyword
  if (searchParams.value.category) params.category = searchParams.value.category
  if (searchParams.value.location) params.location = searchParams.value.location

  // Update URL with search parameters
  router.push({
    query: {
      ...searchParams.value,
      page
    }
  })

  await fetchBooks(params)
}

const handlePageChange = (page) => {
  performSearch(page)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const clearFilters = () => {
  searchParams.value = {
    keyword: '',
    category: '',
    location: '',
    sortBy: 'updatedAt',
    sortOrder: 'desc'
  }
  hasSearched.value = false
  router.push({ query: {} })
}

const getSortLabel = (sortBy) => {
  const labels = {
    'updatedAt': 'Last Updated',
    'title': 'Title',
    'author': 'Author',
    'year': 'Year',
    'createdAt': 'Publication Date'
  }
  return labels[sortBy] || sortBy
}

// Initialize from URL query parameters
const initializeFromQuery = () => {
  if (Object.keys(route.query).length > 0) {
    searchParams.value.keyword = route.query.keyword || ''
    searchParams.value.category = route.query.category || ''
    searchParams.value.location = route.query.location || ''
    searchParams.value.sortBy = route.query.sortBy || 'updatedAt'
    searchParams.value.sortOrder = route.query.sortOrder || 'desc'
    
    const page = parseInt(route.query.page) || 1
    performSearch(page)
  }
}

onMounted(() => {
  initializeFromQuery()
})
</script>

<style scoped>
.search-sidebar {
  position: sticky;
  top: 20px;
}

.card {
  border: none;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.form-label {
  font-weight: 600;
  color: #555;
  font-size: 0.9rem;
}

@media (max-width: 991px) {
  .search-sidebar {
    position: relative;
    top: 0;
    margin-bottom: 2rem;
  }
  
  .col-lg-9 {
    order: 2;
  }
  
  .col-lg-3 {
    order: 1;
  }
}
</style>
