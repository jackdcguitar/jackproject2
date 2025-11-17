<template>
  <div class="role-manage">
    <div class="page-header">
      <h1 class="page-title">角色管理</h1>
      <button @click="showCreateModal = true" class="btn btn-primary">
        新增角色
      </button>
    </div>

    <div class="table-card">
      <div v-if="loading" class="loading">載入中...</div>

      <table v-else class="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>角色名稱</th>
            <th>描述</th>
            <th>權限數量</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="role in roles" :key="role.id">
            <td>{{ role.id }}</td>
            <td>{{ role.name }}</td>
            <td>{{ role.description || '-' }}</td>
            <td>{{ role.permissions?.length || 0 }}</td>
            <td>
              <button
                @click="handleEdit(role)"
                class="btn-icon"
                title="編輯"
              >
                ✏️
              </button>
              <button
                @click="handleDelete(role.id)"
                class="btn-icon"
                title="刪除"
                :disabled="role.name === 'superadmin'"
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
          <h2>{{ showEditModal ? '編輯角色' : '新增角色' }}</h2>
          <button @click="closeModal" class="modal-close">×</button>
        </div>

        <form @submit.prevent="handleSubmit" class="modal-body">
          <div class="form-group">
            <label for="name">角色名稱 *</label>
            <input
              id="name"
              v-model="form.name"
              type="text"
              required
              :disabled="showEditModal && form.name === 'superadmin'"
            />
          </div>

          <div class="form-group">
            <label for="description">描述</label>
            <textarea
              id="description"
              v-model="form.description"
              rows="3"
            ></textarea>
          </div>

          <div class="form-group">
            <label>權限</label>
            <div class="permission-list">
              <label
                v-for="permission in availablePermissions"
                :key="permission.id"
                class="checkbox-label"
              >
                <input
                  v-model="form.permission_ids"
                  type="checkbox"
                  :value="permission.id"
                />
                {{ permission.name }} - {{ permission.description }}
              </label>
            </div>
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
  name: 'RoleManage',

  data() {
    return {
      roles: [],
      availablePermissions: [],
      loading: false,
      submitting: false,
      showCreateModal: false,
      showEditModal: false,
      errorMessage: '',
      form: {
        name: '',
        description: '',
        permission_ids: []
      },
      editingRoleId: null
    }
  },

  mounted() {
    this.loadRoles()
    this.loadPermissions()
  },

  methods: {
    async loadRoles() {
      this.loading = true
      try {
        const response = await axios.get('/api/roles')
        this.roles = response.data.items || response.data
      } catch (error) {
        console.error('載入角色失敗:', error)
      } finally {
        this.loading = false
      }
    },

    async loadPermissions() {
      try {
        const response = await axios.get('/api/permissions')
        this.availablePermissions = response.data.items || response.data
      } catch (error) {
        console.error('載入權限失敗:', error)
      }
    },

    handleEdit(role) {
      this.editingRoleId = role.id
      this.form = {
        name: role.name,
        description: role.description || '',
        permission_ids: role.permissions?.map(p => p.id) || []
      }
      this.showEditModal = true
    },

    async handleDelete(roleId) {
      if (!confirm('確定要刪除此角色嗎？')) return

      try {
        await axios.delete(`/api/roles/${roleId}`)
        this.loadRoles()
      } catch (error) {
        alert('刪除失敗：' + (error.response?.data?.detail || '未知錯誤'))
      }
    },

    async handleSubmit() {
      this.errorMessage = ''
      this.submitting = true

      try {
        if (this.showEditModal) {
          await axios.put(`/api/roles/${this.editingRoleId}`, this.form)
        } else {
          await axios.post('/api/roles', this.form)
        }
        this.closeModal()
        this.loadRoles()
      } catch (error) {
        this.errorMessage = error.response?.data?.detail || '操作失敗'
      } finally {
        this.submitting = false
      }
    },

    closeModal() {
      this.showCreateModal = false
      this.showEditModal = false
      this.editingRoleId = null
      this.errorMessage = ''
      this.form = {
        name: '',
        description: '',
        permission_ids: []
      }
    }
  }
}
</script>

<style scoped>
.role-manage {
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

.permission-list {
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 12px;
}

.permission-list .checkbox-label {
  display: block;
  padding: 8px;
  margin: 0;
}

.permission-list .checkbox-label:hover {
  background: #f5f5f5;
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

.btn-icon:hover:not(:disabled) {
  transform: scale(1.2);
}

.btn-icon:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}
</style>
