<template>
  <div class="container mt-4">
    <Breadcrumb :items="breadcrumbItems" />

    <div class="d-flex justify-content-between align-items-center mb-4">
      <h2>User Management</h2>
      <router-link to="/users/create" class="btn btn-primary">
        <i class="bi bi-plus-circle"></i> Create New User
      </router-link>
    </div>

    <!-- Error Alert -->
    <ErrorAlert v-if="error" :message="error" @close="error = null" />

    <!-- Search and Filter -->
    <div class="row mb-3">
      <div class="col-md-6">
        <div class="input-group">
          <span class="input-group-text"><i class="bi bi-search"></i></span>
          <input 
            type="text" 
            class="form-control" 
            placeholder="Search by email, first name, or last name..." 
            v-model="searchQuery"
          />
        </div>
      </div>
      <div class="col-md-3">
        <select class="form-select" v-model="roleFilter">
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="user">User</option>
        </select>
      </div>
    </div>

    <!-- Loading Spinner -->
    <LoadingSpinner v-if="loading" />

    <div v-else>
      <div v-if="filteredUsers.length === 0" class="alert alert-info">
        No users found matching your search criteria.
      </div>

      <!-- Users Table -->
      <div v-else class="card">
        <div class="card-body">
          <o-table 
            :data="paginatedUsers" 
            :bordered="true" 
            :striped="true" 
            :hoverable="true"
            :mobile-cards="true"
            :paginated="filteredUsers.length > perPage"
            :per-page="perPage"
            :current-page="currentPage"
            @page-change="onPageChange"
            :total="filteredUsers.length"
            pagination-position="bottom"
            aria-next-label="Next page"
            aria-previous-label="Previous page"
            aria-page-label="Page"
            aria-current-label="Current page"
          >
            <o-table-column field="email" label="Email" sortable v-slot="props">
              {{ props.row.email }}
            </o-table-column>

            <o-table-column field="firstName" label="First Name" sortable v-slot="props">
              {{ props.row.firstName }}
            </o-table-column>

            <o-table-column field="lastName" label="Last Name" sortable v-slot="props">
              {{ props.row.lastName }}
            </o-table-column>

            <o-table-column field="role" label="Role" sortable v-slot="props">
              <span :class="props.row.role === 'admin' ? 'badge bg-danger' : 'badge bg-primary'">
                {{ props.row.role }}
              </span>
            </o-table-column>

            <o-table-column label="Actions" v-slot="props">
              <router-link 
                :to="`/users/edit/${props.row._id}`" 
                class="btn btn-sm btn-outline-primary"
              >
                <i class="bi bi-pencil"></i> Edit
              </router-link>
            </o-table-column>
          </o-table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import Breadcrumb from '@/components/Breadcrumb.vue';
import ErrorAlert from '@/components/ErrorAlert.vue';
import LoadingSpinner from '@/components/LoadingSpinner.vue';
import { userAPI } from '@/services/api';

const users = ref([]);
const loading = ref(true);
const error = ref(null);
const searchQuery = ref('');
const roleFilter = ref('');
const currentPage = ref(1);
const perPage = ref(10);

const breadcrumbItems = [
  { text: 'Home', to: '/' },
  { text: 'User Management', active: true }
];

// Filtered users based on search and filters
const filteredUsers = computed(() => {
  let filtered = users.value;

  // Search filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(user => 
      user.email.toLowerCase().includes(query) ||
      user.firstName.toLowerCase().includes(query) ||
      user.lastName.toLowerCase().includes(query)
    );
  }

  // Role filter
  if (roleFilter.value) {
    filtered = filtered.filter(user => user.role === roleFilter.value);
  }

  return filtered;
});

// Paginated users
const paginatedUsers = computed(() => {
  const start = (currentPage.value - 1) * perPage.value;
  const end = start + perPage.value;
  return filteredUsers.value.slice(start, end);
});

onMounted(async () => {
  await fetchUsers();
});

async function fetchUsers() {
  try {
    loading.value = true;
    error.value = null;
    const response = await userAPI.getAll();
    // Extract users from the response data
    users.value = response.data || response || [];
  } catch (err) {
    error.value = err.message || 'Failed to fetch users';
    console.error('Failed to fetch users:', err);
  } finally {
    loading.value = false;
  }
}

function onPageChange(page) {
  currentPage.value = page;
}
</script>

<style scoped>
.badge {
  font-size: 0.875rem;
  padding: 0.35em 0.65em;
}

/* Ensure Oruga table uses Bootstrap styling */
:deep(.o-table) {
  width: 100%;
}

:deep(.o-table__wrapper) {
  overflow-x: auto;
}

:deep(.o-table table) {
  width: 100%;
  border-collapse: collapse;
}

:deep(.o-table th),
:deep(.o-table td) {
  padding: 0.75rem;
  border: 1px solid #dee2e6;
  text-align: left;
}

:deep(.o-table th) {
  background-color: #f8f9fa;
  font-weight: 600;
  border-bottom: 2px solid #dee2e6;
}

:deep(.o-table tbody tr:hover) {
  background-color: #f8f9fa;
}

:deep(.o-table .is-sortable) {
  cursor: pointer;
}

:deep(.o-table .is-sortable:hover) {
  background-color: #e9ecef;
}

:deep(.o-pag) {
  margin-top: 1rem;
  display: flex;
  justify-content: center;
  gap: 0.5rem;
}

:deep(.o-pag__link) {
  padding: 0.375rem 0.75rem;
  border: 1px solid #dee2e6;
  border-radius: 0.25rem;
  background-color: #fff;
  color: #0d6efd;
  text-decoration: none;
  cursor: pointer;
}

:deep(.o-pag__link:hover) {
  background-color: #e9ecef;
}

:deep(.o-pag__link.is-current) {
  background-color: #0d6efd;
  color: #fff;
  border-color: #0d6efd;
}
</style>
