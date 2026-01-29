<template>
  <div class="book-card card h-100 shadow-sm">
    <router-link :to="`/book/detail/${book._id}`" class="book-cover-link">
      <img 
        :src="book.coverImage" 
        class="card-img-top" 
        :alt="book.title"
        @error="handleImageError"
      />
    </router-link>
    <div class="card-body d-flex flex-column">
      <h5 class="card-title">{{ book.title }}</h5>
      <p class="card-text book-description">{{ truncateText(book.description, 100) }}</p>
      <p class="card-text text-muted small mb-3">
        <i class="bi bi-clock me-1"></i>Last Updated: {{ formatDate(book.updatedAt) }}
      </p>
      <div class="mt-auto d-flex gap-2">
        <router-link 
          :to="`/book/edit/${book._id}`" 
          class="btn btn-sm btn-warning flex-fill"
        >
          <i class="bi bi-pencil me-1"></i>Edit
        </router-link>
      </div>
    </div>
    <div v-if="book.isHighlighted" class="position-absolute top-0 end-0 m-2">
      <span class="badge bg-warning text-dark">
        <i class="bi bi-star-fill"></i>
      </span>
    </div>
  </div>
</template>

<script setup>
import { defineProps } from 'vue'

const props = defineProps({
  book: {
    type: Object,
    required: true
  }
})

const handleImageError = (event) => {
  event.target.src = 'https://via.placeholder.com/300x400?text=No+Image'
}

const truncateText = (text, maxLength) => {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

const formatDate = (date) => {
  if (!date) return 'N/A'
  const d = new Date(date)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.book-card {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  position: relative;
  overflow: hidden;
}

.book-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2) !important;
}

.book-cover-link {
  display: block;
  text-decoration: none;
  cursor: pointer;
}

.card-img-top {
  height: 300px;
  object-fit: cover;
  transition: opacity 0.3s ease;
}

.book-cover-link:hover .card-img-top {
  opacity: 0.9;
}

.card-title {
  font-size: 1.1rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  margin-bottom: 0.75rem;
}

.book-description {
  font-size: 0.9rem;
  color: #666;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  margin-bottom: 0.5rem;
}

.card-text.small {
  font-size: 0.85rem;
}
</style>
