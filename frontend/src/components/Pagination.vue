<template>
  <nav v-if="totalPages > 1" aria-label="Page navigation">
    <ul class="pagination justify-content-center">
      <li class="page-item" :class="{ disabled: currentPage === 1 }">
        <a 
          class="page-link" 
          href="#" 
          @click.prevent="changePage(currentPage - 1)"
          :tabindex="currentPage === 1 ? -1 : 0"
        >
          <i class="bi bi-chevron-left"></i> Previous
        </a>
      </li>
      
      <li 
        v-for="page in visiblePages" 
        :key="page"
        class="page-item" 
        :class="{ active: currentPage === page }"
      >
        <a 
          class="page-link" 
          href="#" 
          @click.prevent="changePage(page)"
        >
          {{ page }}
        </a>
      </li>
      
      <li class="page-item" :class="{ disabled: currentPage === totalPages }">
        <a 
          class="page-link" 
          href="#" 
          @click.prevent="changePage(currentPage + 1)"
          :tabindex="currentPage === totalPages ? -1 : 0"
        >
          Next <i class="bi bi-chevron-right"></i>
        </a>
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { computed, defineProps, defineEmits } from 'vue'

const props = defineProps({
  currentPage: {
    type: Number,
    required: true
  },
  totalPages: {
    type: Number,
    required: true
  },
  maxVisible: {
    type: Number,
    default: 5
  }
})

const emit = defineEmits(['page-change'])

const visiblePages = computed(() => {
  const pages = []
  let start = Math.max(1, props.currentPage - Math.floor(props.maxVisible / 2))
  let end = Math.min(props.totalPages, start + props.maxVisible - 1)
  
  if (end - start + 1 < props.maxVisible) {
    start = Math.max(1, end - props.maxVisible + 1)
  }
  
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  
  return pages
})

const changePage = (page) => {
  if (page >= 1 && page <= props.totalPages && page !== props.currentPage) {
    emit('page-change', page)
  }
}
</script>

<style scoped>
.pagination {
  margin-top: 2rem;
  margin-bottom: 2rem;
}

.page-link {
  color: #0d6efd;
  transition: all 0.3s ease;
}

.page-link:hover {
  transform: translateY(-2px);
}

.page-item.active .page-link {
  background-color: #0d6efd;
  border-color: #0d6efd;
}
</style>
