<template>
  <div v-if="message" class="alert alert-danger alert-dismissible fade show" role="alert">
    <i class="bi bi-exclamation-triangle-fill me-2"></i>
    <strong>Error:</strong> {{ message }}
    <button type="button" class="btn-close" @click="dismiss" aria-label="Close"></button>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'

defineProps({
  message: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['dismiss'])

const dismiss = () => {
  emit('dismiss')
}
</script>

<style scoped>
.alert {
  margin-bottom: 1.5rem;
}
</style>
