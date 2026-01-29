<template>
  <div class="home-page">
    <div class="container-fluid px-0">
      <!-- Carousel for Highlighted Books -->
      <div v-if="highlightedBooks.length > 0" id="highlightedCarousel" class="carousel slide" data-bs-ride="carousel">
        <div class="carousel-indicators">
          <button 
            v-for="(book, index) in highlightedBooks" 
            :key="book._id"
            type="button" 
            data-bs-target="#highlightedCarousel" 
            :data-bs-slide-to="index"
            :class="{ active: index === 0 }"
            :aria-label="`Slide ${index + 1}`"
          ></button>
        </div>
        <div class="carousel-inner">
          <div 
            v-for="(book, index) in highlightedBooks" 
            :key="book._id"
            class="carousel-item"
            :class="{ active: index === 0 }"
          >
            <router-link :to="`/book/detail/${book._id}`">
              <img 
                :src="book.coverImage" 
                class="d-block w-100 carousel-img" 
                :alt="book.title"
                @error="handleImageError"
              />
            </router-link>
          </div>
        </div>
        <button 
          class="carousel-control-prev" 
          type="button" 
          data-bs-target="#highlightedCarousel" 
          data-bs-slide="prev"
        >
          <span class="carousel-control-prev-icon" aria-hidden="true"></span>
          <span class="visually-hidden">Previous</span>
        </button>
        <button 
          class="carousel-control-next" 
          type="button" 
          data-bs-target="#highlightedCarousel" 
          data-bs-slide="next"
        >
          <span class="carousel-control-next-icon" aria-hidden="true"></span>
          <span class="visually-hidden">Next</span>
        </button>
      </div>
    </div>

    <div class="container mt-4">
      <!-- Tab Navigation -->
      <ul class="nav nav-tabs mb-4">
        <li class="nav-item">
          <a 
            class="nav-link" 
            :class="{ active: activeTab === 'new' }"
            href="#"
            @click.prevent="activeTab = 'new'"
          >
            New
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link" 
            :class="{ active: activeTab === 'trending' }"
            href="#"
            @click.prevent="activeTab = 'trending'"
          >
            Trending
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link" 
            :class="{ active: activeTab === 'hot' }"
            href="#"
            @click.prevent="activeTab = 'hot'"
          >
            Hot
          </a>
        </li>
      </ul>

      <!-- Loading State -->
      <LoadingSpinner v-if="loading" message="Loading books..." />

      <!-- Error State -->
      <ErrorAlert v-else-if="error" :message="error" @dismiss="error = null" />

      <!-- Books List -->
      <div v-else class="books-list">
        <div 
          v-for="book in displayedBooks" 
          :key="book._id"
          class="book-list-item mb-3"
        >
          <div class="row g-0">
            <div class="col-auto">
              <router-link :to="`/book/detail/${book._id}`">
                <img 
                  :src="book.coverImage" 
                  :alt="book.title" 
                  class="book-list-cover"
                  @error="handleBookImageError"
                />
              </router-link>
            </div>
            <div class="col">
              <div class="book-list-content">
                <router-link 
                  :to="`/book/detail/${book._id}`" 
                  class="book-list-title text-decoration-none"
                >
                  <h5 class="mb-2">{{ book.title }}</h5>
                </router-link>
                <p class="book-list-description text-muted mb-0">
                  {{ book.description }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="!loading && !error && displayedBooks.length === 0" class="text-center py-5">
        <i class="bi bi-inbox display-1 text-muted"></i>
        <p class="mt-3 text-muted">No books available yet.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { bookAPI } from '@/services/api'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'

const highlightedBooks = ref([])
const newBooks = ref([])
const trendingBooks = ref([])
const hotBooks = ref([])
const activeTab = ref('new')
const loading = ref(false)
const error = ref(null)

const displayedBooks = computed(() => {
  switch (activeTab.value) {
    case 'new':
      return newBooks.value
    case 'trending':
      return trendingBooks.value
    case 'hot':
      return hotBooks.value
    default:
      return newBooks.value
  }
})

const loadHomepageData = async () => {
  loading.value = true
  error.value = null
  
  try {
    // Fetch highlighted books for carousel
    const highlightedResponse = await bookAPI.getBooks({ 
      isHighlighted: true, 
      limit: 6 
    })
    highlightedBooks.value = highlightedResponse.data
    
    // Fetch new books (latest 6 added books by createdAt)
    const newResponse = await bookAPI.getBooks({ 
      sortBy: 'createdAt', 
      sortOrder: 'desc', 
      limit: 6 
    })
    newBooks.value = newResponse.data
    
    // Fetch trending books (recently borrowed books)
    const trendingResponse = await bookAPI.getTrendingBooks(6)
    trendingBooks.value = trendingResponse.data || []
    
    // Fetch hot books (most borrowed books)
    const hotResponse = await bookAPI.getHotBooks(6)
    hotBooks.value = hotResponse.data || []
    
  } catch (err) {
    console.error('Error loading homepage data:', err)
    error.value = 'Failed to load books. Please try again later.'
  } finally {
    loading.value = false
  }
}

const handleImageError = (event) => {
  event.target.src = 'https://via.placeholder.com/1200x500?text=No+Image'
}

const handleBookImageError = (event) => {
  event.target.src = 'https://via.placeholder.com/100x150?text=No+Image'
}

onMounted(() => {
  loadHomepageData()
})
</script>

<style scoped>
.carousel-img {
  height: 500px;
  object-fit: cover;
}

.carousel-item a {
  display: block;
}

.nav-tabs .nav-link {
  color: #6c757d;
  font-weight: 500;
  cursor: pointer;
}

.nav-tabs .nav-link.active {
  color: #0d6efd;
  font-weight: 600;
}

.books-list {
  max-width: 100%;
}

.book-list-item {
  border: 1px solid #dee2e6;
  border-radius: 0.375rem;
  padding: 1rem;
  transition: box-shadow 0.3s ease;
}

.book-list-item:hover {
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
}

.book-list-cover {
  width: 100px;
  height: 150px;
  object-fit: cover;
  border-radius: 0.25rem;
  margin-right: 1rem;
}

.book-list-content {
  padding: 0.5rem 1rem;
}

.book-list-title {
  color: #212529;
  font-weight: 600;
}

.book-list-title:hover {
  color: #0d6efd;
}

.book-list-description {
  font-size: 0.9rem;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

@media (max-width: 767px) {
  .carousel-img {
    height: 300px;
  }
  
  .book-list-cover {
    width: 80px;
    height: 120px;
  }
  
  .book-list-content {
    padding: 0.25rem 0.5rem;
  }
}
</style>
