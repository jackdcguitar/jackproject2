<template>
  <div class="user-manage">
    <div class="page-header">
      <h1 class="page-title">用戶管理</h1>
      <button @click="showCreateModal = true" class="btn btn-primary">
        新增用戶
      </button>
    </div>

    <div class="table-card">
      <div class="table-header">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜尋用戶名稱或帳號..."
          class="search-input"
          @input="handleSearch"
        />
      </div>

      <div v-if="loading" class="loading">載入中...</div>

      <table v-else class="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>帳號</th>
            <th>姓名</th>
            <th>Email</th>
            <th>角色</th>
            <th>狀態</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.id }}</td>
            <td>{{ user.username }}</td>
            <td>{{ user.full_name }}</td>
            <td>{{ user.email }}</td>
            <td>
              <span
                v-for="role in user.roles"
                :key="role.id"
                class="badge"
              >
                {{ role.name }}
              </span>
            </td>
            <td>
              <span :class="user.is_active ? 'status-active' : 'status-inactive'">
                {{ user.is_active ? '啟用' : '停用' }}
              </span>
            </td>
            <td>
              <button
                @click="handleEdit(user)"
                class="btn-icon"
                title="編輯"
              >
                ✏️
              </button>
              <button
                @click="handleDelete(user.id)"
                class="btn-icon"
                title="刪除"
              >
                🗑️
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新增/編輯 Modal -->
    <div v-if="showCreateModal || showEditModal" class="modal">
      <div class="modal-content">
        <div class="modal-header">
          <h2>{{ showEditModal ? '編輯用戶' : '新增用戶' }}</h2>
          <button @click="closeModal" class="modal-close">×</button>
        </div>

        <form @submit.prevent="handleSubmit" class="modal-body">
          <div class="form-group">
            <label for="username">帳號 *</label>
            <input
              id="username"
              v-model="form.username"
              type="text"
              required
              :disabled="showEditModal"
            />
          </div>

          <div class="form-group">
            <label for="full_name">姓名 *</label>
            <input
              id="full_name"
              v-model="form.full_name"
              type="text"
              required
            />
          </div>

          <div class="form-group">
            <label for="email">Email *</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              required
            />
          </div>

          <div v-if="!showEditModal" class="form-group">
            <label for="password">密碼 *</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              required
            />
          </div>

          <div class="form-group">
            <label for="roles">角色</label>
            <select id="roles" v-model="form.role_ids" multiple>
              <option v-for="role in availableRoles" :key="role.id" :value="role.id">
                {{ role.name }}
              </option>
            </select>
          </div>

          <div class="form-group">
            <label class="checkbox-label">
              <input v-model="form.is_active" type="checkbox" />
              啟用
            </label>
          </div>

          <div v-if="errorMessage" class="error-message">
            {{ errorMessage }}
          </div>

          <div class="modal-footer">
            <button type="button" @click="closeModal" class="btn btn-secondary">
              取消
            </button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '處理中...' : '確定' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import axios from '@/utils/axios'

export default {
  name: 'UserManage',

  data() {
    return {
      users: [],
      availableRoles: [],
      searchQuery: '',
      loading: false,
      submitting: false,
      showCreateModal: false,
      showEditModal: false,
      errorMessage: '',
      form: {
        username: '',
        full_name: '',
        email: '',
        password: '',
        role_ids: [],
        is_active: true
      },
      editingUserId: null
    }
  },

  mounted() {
    this.loadUsers()
    this.loadRoles()
  },

  methods: {
    async loadUsers() {
      this.loading = true
      try {
        const response = await axios.get('/api/users')
        this.users = response.data.items || response.data
      } catch (error) {
        console.error('載入用戶失敗:', error)
      } finally {
        this.loading = false
      }
    },

    async loadRoles() {
      try {
        const response = await axios.get('/api/roles')
        this.availableRoles = response.data.items || response.data
      } catch (error) {
        console.error('載入角色失敗:', error)
      }
    },

    handleSearch() {
      // 實作搜尋功能
      if (this.searchQuery) {
        this.loadUsers({ search: this.searchQuery })
      } else {
        this.loadUsers()
      }
    },

    handleEdit(user) {
      this.editingUserId = user.id
      this.form = {
        username: user.username,
        full_name: user.full_name,
        email: user.email,
        password: '',
        role_ids: user.roles.map(r => r.id),
        is_active: user.is_active
      }
      this.showEditModal = true
    },

    async handleDelete(userId) {
      if (!confirm('確定要刪除此用戶嗎？')) return

      try {
        await axios.delete(`/api/users/${userId}`)
        this.loadUsers()
      } catch (error) {
        alert('刪除失敗：' + (error.response?.data?.detail || '未知錯誤'))
      }
    },

    async handleSubmit() {
      this.errorMessage = ''
      this.submitting = true

      try {
        if (this.showEditModal) {
          await axios.put(`/api/users/${this.editingUserId}`, this.form)
        } else {
          await axios.post('/api/users', this.form)
        }
        this.closeModal()
        this.loadUsers()
      } catch (error) {
        this.errorMessage = error.response?.data?.detail || '操作失敗'
      } finally {
        this.submitting = false
      }
    },

    closeModal() {
      this.showCreateModal = false
      this.showEditModal = false
      this.editingUserId = null
      this.errorMessage = ''
      this.form = {
        username: '',
        full_name: '',
        email: '',
        password: '',
        role_ids: [],
        is_active: true
      }
    }
  }
}
</script>

<style scoped>
.user-manage {
  max-width: 1400px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-title {
  font-size: 32px;
  font-weight: 700;
  color: #333;
  margin: 0;
}

.table-card {
  background: white;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.table-header {
  margin-bottom: 20px;
}

.search-input {
  width: 100%;
  max-width: 400px;
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.badge {
  display: inline-block;
  padding: 4px 8px;
  background: #e3f2fd;
  color: #1976d2;
  border-radius: 4px;
  font-size: 12px;
  margin-right: 4px;
}

.status-active {
  color: #4caf50;
  font-weight: 600;
}

.status-inactive {
  color: #f44336;
  font-weight: 600;
}

.btn-icon {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 18px;
  margin: 0 4px;
  padding: 4px 8px;
  transition: transform 0.2s;
}

.btn-icon:hover {
  transform: scale(1.2);
}
</style>
