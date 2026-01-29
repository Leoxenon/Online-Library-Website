<template>
  <div class="container mt-4">
    <Breadcrumb :items="breadcrumbItems" />

    <LoadingSpinner v-if="initialLoading" />

    <div v-else>
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2>Edit User</h2>
        <button 
          type="button" 
          class="btn btn-danger"
          @click="confirmDelete"
          :disabled="isCurrentUser"
        >
          <i class="bi bi-trash"></i> Delete User
        </button>
      </div>

      <ErrorAlert v-if="error" :message="error" @close="error = null" />

      <div class="row">
        <!-- Left Column: Edit Form -->
        <div class="col-lg-6">
          <div class="card">
            <div class="card-header bg-primary text-white">
              <h5 class="mb-0">User Information</h5>
            </div>
            <div class="card-body">
              <form @submit.prevent="handleSubmit">
                <!-- Email -->
                <div class="mb-3">
                  <label for="email" class="form-label">
                    Email <span class="text-danger">*</span>
                  </label>
                  <input
                    type="email"
                    class="form-control"
                    :class="{ 'is-invalid': errors.email }"
                    id="email"
                    v-model="formData.email"
                    required
                  />
                  <div v-if="errors.email" class="invalid-feedback">
                    {{ errors.email }}
                  </div>
                </div>

                <!-- First Name -->
                <div class="mb-3">
                  <label for="firstName" class="form-label">First Name</label>
                  <input
                    type="text"
                    class="form-control"
                    id="firstName"
                    v-model="formData.firstName"
                  />
                </div>

                <!-- Last Name -->
                <div class="mb-3">
                  <label for="lastName" class="form-label">Last Name</label>
                  <input
                    type="text"
                    class="form-control"
                    id="lastName"
                    v-model="formData.lastName"
                  />
                </div>

                <!-- Password -->
                <div class="mb-3">
                  <label for="password" class="form-label">
                    Password <small class="text-muted">(leave blank to keep current)</small>
                  </label>
                  <input
                    type="password"
                    class="form-control"
                    :class="{ 'is-invalid': errors.password }"
                    id="password"
                    v-model="formData.password"
                    placeholder="Enter new password"
                  />
                  <div v-if="errors.password" class="invalid-feedback">
                    {{ errors.password }}
                  </div>
                </div>

                <!-- Role -->
                <div class="mb-3">
                  <label for="role" class="form-label">
                    Role <span class="text-danger">*</span>
                  </label>
                  <select
                    class="form-select"
                    id="role"
                    v-model="formData.role"
                    required
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <!-- Active Status -->
                <div class="mb-3 form-check">
                  <input
                    type="checkbox"
                    class="form-check-input"
                    id="isActive"
                    v-model="formData.isActive"
                  />
                  <label class="form-check-label" for="isActive">
                    Active
                  </label>
                </div>

                <!-- Submit Buttons -->
                <div class="d-flex gap-2">
                  <button type="submit" class="btn btn-primary" :disabled="saving">
                    <span v-if="saving">
                      <span class="spinner-border spinner-border-sm me-2"></span>
                      Saving...
                    </span>
                    <span v-else>
                      <i class="bi bi-check-circle"></i> Save Changes
                    </span>
                  </button>
                  <router-link to="/users" class="btn btn-secondary">
                    <i class="bi bi-x-circle"></i> Cancel
                  </router-link>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- Right Column: Borrowing History -->
        <div class="col-lg-6">
          <div class="card">
            <div class="card-header bg-info text-white">
              <h5 class="mb-0">Borrowing History</h5>
            </div>
            <div class="card-body">
              <LoadingSpinner v-if="loadingBorrowings" />
              
              <div v-else-if="borrowings.length === 0" class="text-center py-4">
                <i class="bi bi-inbox fs-1 text-muted"></i>
                <p class="text-muted mt-3">No borrowing history found</p>
              </div>

              <o-table
                v-else
                :data="paginatedBorrowings"
                :bordered="true"
                :striped="true"
                :hoverable="true"
                :mobile-cards="true"
                :paginated="borrowings.length > perPage"
                :per-page="perPage"
                :current-page="currentPage"
                @page-change="onPageChange"
                :total="filteredBorrowings.length"
                pagination-position="bottom"
              >
                <o-table-column field="bookTitle" label="Book Title" v-slot="props">
                  {{ props.row.bookTitle }}
                </o-table-column>

                <o-table-column field="borrowDate" label="Borrow Date" sortable v-slot="props">
                  {{ formatDate(props.row.borrowDate) }}
                </o-table-column>

                <o-table-column field="dueDate" label="Due Date" sortable v-slot="props">
                  {{ formatDate(props.row.dueDate) }}
                </o-table-column>

                <o-table-column field="returnDate" label="Return Date" sortable v-slot="props">
                  {{ props.row.returnDate ? formatDate(props.row.returnDate) : '-' }}
                </o-table-column>

                <o-table-column field="status" label="Status" sortable v-slot="props">
                  <span 
                    class="badge" 
                    :class="{
                      'bg-success': props.row.status === 'returned',
                      'bg-warning text-dark': props.row.status === 'borrowed',
                      'bg-danger': props.row.status === 'overdue'
                    }"
                  >
                    {{ props.row.status }}
                  </span>
                </o-table-column>
              </o-table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div class="modal fade" id="deleteModal" tabindex="-1" ref="deleteModalRef">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Confirm Delete</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <p>Are you sure you want to delete this user?</p>
            <p><strong>{{ formData.email }}</strong></p>
            <p class="text-danger">
              <i class="bi bi-exclamation-triangle me-2"></i>
              This action cannot be undone.
            </p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-danger" @click="deleteUser" :disabled="deleting">
              <span v-if="deleting">
                <span class="spinner-border spinner-border-sm me-2"></span>
                Deleting...
              </span>
              <span v-else>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Modal } from 'bootstrap';
import Breadcrumb from '@/components/Breadcrumb.vue';
import ErrorAlert from '@/components/ErrorAlert.vue';
import LoadingSpinner from '@/components/LoadingSpinner.vue';
import { userAPI, bookAPI } from '@/services/api';
import { useAuth } from '@/composables/useAuth';

const router = useRouter();
const route = useRoute();
const { user: currentUser } = useAuth();

const userId = route.params.id;
const initialLoading = ref(true);
const saving = ref(false);
const deleting = ref(false);
const error = ref(null);
const deleteModalRef = ref(null);
let deleteModal = null;

const formData = ref({
  email: '',
  firstName: '',
  lastName: '',
  password: '',
  role: 'user',
  isActive: true
});

const errors = ref({});

const borrowings = ref([]);
const loadingBorrowings = ref(false);
const currentPage = ref(1);
const perPage = ref(5);
const searchQuery = ref('');
const statusFilter = ref('');

const breadcrumbItems = [
  { text: 'Home', to: '/' },
  { text: 'User Management', to: '/users' },
  { text: 'Edit User', active: true }
];

const isCurrentUser = computed(() => currentUser.value?._id === userId);

// Filtered borrowings
const filteredBorrowings = computed(() => {
  let filtered = borrowings.value;

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(b => 
      b.bookTitle.toLowerCase().includes(query)
    );
  }

  if (statusFilter.value) {
    filtered = filtered.filter(b => b.status === statusFilter.value);
  }

  return filtered;
});

// Paginated borrowings
const paginatedBorrowings = computed(() => {
  const start = (currentPage.value - 1) * perPage.value;
  const end = start + perPage.value;
  return filteredBorrowings.value.slice(start, end);
});

onMounted(async () => {
  deleteModal = new Modal(deleteModalRef.value);
  await Promise.all([fetchUser(), fetchBorrowings()]);
  initialLoading.value = false;
});

async function fetchUser() {
  try {
    const user = await userAPI.getById(userId);
    formData.value = {
      email: user.email,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      password: '',
      role: user.role,
      isActive: user.isActive !== false
    };
  } catch (err) {
    error.value = err.message || 'Failed to fetch user';
  }
}

async function fetchBorrowings() {
  try {
    loadingBorrowings.value = true;
    const response = await bookAPI.getUserBorrowings(userId);
    
    // Fetch book titles for each borrowing
    const borrowingsWithTitles = await Promise.all(
      response.map(async (borrowing) => {
        try {
          const book = await bookAPI.getById(borrowing.bookId);
          return {
            ...borrowing,
            bookTitle: book.title
          };
        } catch {
          return {
            ...borrowing,
            bookTitle: 'Unknown Book'
          };
        }
      })
    );
    
    borrowings.value = borrowingsWithTitles;
  } catch (err) {
    console.error('Failed to fetch borrowings:', err);
  } finally {
    loadingBorrowings.value = false;
  }
}

async function handleSubmit() {
  errors.value = {};
  
  // Validate email
  if (!formData.value.email) {
    errors.value.email = 'Email is required';
    return;
  }

  // Validate password if provided
  if (formData.value.password && formData.value.password.length < 6) {
    errors.value.password = 'Password must be at least 6 characters';
    return;
  }

  try {
    saving.value = true;
    const updateData = {
      email: formData.value.email,
      firstName: formData.value.firstName,
      lastName: formData.value.lastName,
      role: formData.value.role,
      isActive: formData.value.isActive
    };

    // Only include password if it's not empty
    if (formData.value.password) {
      updateData.password = formData.value.password;
    }

    await userAPI.update(userId, updateData);
    router.push('/users');
  } catch (err) {
    error.value = err.message || 'Failed to update user';
  } finally {
    saving.value = false;
  }
}

function confirmDelete() {
  deleteModal.show();
}

async function deleteUser() {
  try {
    deleting.value = true;
    await userAPI.delete(userId);
    deleteModal.hide();
    router.push('/users');
  } catch (err) {
    error.value = err.message || 'Failed to delete user';
    deleteModal.hide();
  } finally {
    deleting.value = false;
  }
}

function onPageChange(page) {
  currentPage.value = page;
}

function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}
</script>

<style scoped>
.badge {
  font-size: 0.875rem;
  padding: 0.35em 0.65em;
}
</style>
