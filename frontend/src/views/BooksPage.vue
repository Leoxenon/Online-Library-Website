<template>
  <div class="books-page">
    <div class="container py-4">
      <!-- Breadcrumb and Add Button -->
      <div class="d-flex justify-content-between align-items-center mb-4">
        <Breadcrumb :items="breadcrumbItems" />
        <router-link v-if="isAdmin" to="/book/add" class="btn btn-primary">
          <i class="bi bi-plus-circle me-1"></i>Add
        </router-link>
      </div>

      <!-- Loading State -->
      <LoadingSpinner v-if="loading" message="Loading books..." />

      <!-- Error State -->
      <ErrorAlert v-else-if="error" :message="error" @dismiss="error = null" />

      <!-- Books Grid -->
      <div v-else>
        <div v-if="books.length > 0">
          <div class="row g-4 mb-4">
            <div 
              v-for="book in books" 
              :key="book._id"
              class="col-12 col-sm-6 col-md-4"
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

        <!-- Empty State -->
        <div v-else class="text-center py-5">
          <i class="bi bi-inbox display-1 text-muted"></i>
          <h3 class="mt-3">No books found</h3>
          <p class="text-muted">{{ isAdmin ? 'Start by adding your first book' : 'No books available yet' }}</p>
          <router-link v-if="isAdmin" to="/book/add" class="btn btn-primary">
            <i class="bi bi-plus-circle me-1"></i>Add Book
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBooks } from '@/composables/useBooks'
import { useAuth } from '@/composables/useAuth'
import BookCard from '@/components/BookCard.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'
import Pagination from '@/components/Pagination.vue'
import Breadcrumb from '@/components/Breadcrumb.vue'

const route = useRoute()
const router = useRouter()
const { isAdmin } = useAuth()
const { books, loading, error, pagination, fetchBooks } = useBooks()

const breadcrumbItems = ref([
  { text: 'Books', to: null }
])

const loadBooks = async (page = 1) => {
  const params = {
    page,
    limit: 6,
    sortBy: 'updatedAt',
    sortOrder: 'desc'
  }

  await fetchBooks(params)
}

const handlePageChange = (page) => {
  router.push({
    query: { page }
  })
  loadBooks(page)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  const page = parseInt(route.query.page) || 1
  loadBooks(page)
})
</script>

<style scoped>
.d-flex {
  align-items: center;
}
</style>
