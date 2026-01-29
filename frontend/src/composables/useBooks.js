import { ref } from 'vue'
import { bookAPI } from '@/services/api'

export function useBooks() {
  const books = ref([])
  const loading = ref(false)
  const error = ref(null)
  const pagination = ref({
    page: 1,
    limit: 6,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false
  })

  const fetchBooks = async (params = {}) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await bookAPI.getBooks(params)
      books.value = response.data
      pagination.value = response.pagination
    } catch (err) {
      error.value = err.message
      console.error('Error fetching books:', err)
    } finally {
      loading.value = false
    }
  }

  return {
    books,
    loading,
    error,
    pagination,
    fetchBooks
  }
}

export function useBook(id) {
  const book = ref(null)
  const loading = ref(false)
  const error = ref(null)

  const fetchBook = async () => {
    if (!id) return
    
    loading.value = true
    error.value = null
    
    try {
      const response = await bookAPI.getBook(id)
      book.value = response.data
    } catch (err) {
      error.value = err.message
      console.error('Error fetching book:', err)
    } finally {
      loading.value = false
    }
  }

  const updateBook = async (bookData) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await bookAPI.updateBook(id, bookData)
      book.value = response.data
      return response
    } catch (err) {
      error.value = err.message
      console.error('Error updating book:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteBook = async () => {
    loading.value = true
    error.value = null
    
    try {
      const response = await bookAPI.deleteBook(id)
      return response
    } catch (err) {
      error.value = err.message
      console.error('Error deleting book:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    book,
    loading,
    error,
    fetchBook,
    updateBook,
    deleteBook
  }
}

export function useBookForm() {
  const loading = ref(false)
  const error = ref(null)
  const validationErrors = ref([])

  const createBook = async (bookData) => {
    loading.value = true
    error.value = null
    validationErrors.value = []
    
    try {
      const response = await bookAPI.createBook(bookData)
      return response
    } catch (err) {
      error.value = err.message
      
      // Parse validation errors if available
      if (err.message.includes('Validation failed')) {
        // This would need to be enhanced based on actual API error structure
        validationErrors.value = [err.message]
      }
      
      console.error('Error creating book:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    validationErrors,
    createBook
  }
}
