<template>
  <div class="permission-manage">
    <div class="page-header">
      <h1 class="page-title">權限管理</h1>
      <button @click="showCreateModal = true" class="btn btn-primary">
        新增權限
      </button>
    </div>

    <div class="table-card">
      <div v-if="loading" class="loading">載入中...</div>

      <table v-else class="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>權限名稱</th>
            <th>描述</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="permission in permissions" :key="permission.id">
            <td>{{ permission.id }}</td>
            <td>{{ permission.name }}</td>
            <td>{{ permission.description || '-' }}</td>
            <td>
              <button
                @click="handleEdit(permission)"
                class="btn-icon"
                title="編輯"
              >
                ✏️
              </button>
              <button
                @click="handleDelete(permission.id)"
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
          <h2>{{ showEditModal ? '編輯權限' : '新增權限' }}</h2>
          <button @click="closeModal" class="modal-close">×</button>
        </div>

        <form @submit.prevent="handleSubmit" class="modal-body">
          <div class="form-group">
            <label for="name">權限名稱 *</label>
            <input
              id="name"
              v-model="form.name"
              type="text"
              placeholder="例如：user:manage"
              required
            />
            <small>格式：資源:操作，例如 user:manage、visitor:review</small>
          </div>

          <div class="form-group">
            <label for="description">描述</label>
            <textarea
              id="description"
              v-model="form.description"
              rows="3"
              placeholder="請描述此權限的用途"
            ></textarea>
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
  name: 'PermissionManage',

  data() {
    return {
      permissions: [],
      loading: false,
      submitting: false,
      showCreateModal: false,
      showEditModal: false,
      errorMessage: '',
      form: {
        name: '',
        description: ''
      },
      editingPermissionId: null
    }
  },

  mounted() {
    this.loadPermissions()
  },

  methods: {
    async loadPermissions() {
      this.loading = true
      try {
        const response = await axios.get('/api/permissions')
        this.permissions = response.data.items || response.data
      } catch (error) {
        console.error('載入權限失敗:', error)
      } finally {
        this.loading = false
      }
    },

    handleEdit(permission) {
      this.editingPermissionId = permission.id
      this.form = {
        name: permission.name,
        description: permission.description || ''
      }
      this.showEditModal = true
    },

    async handleDelete(permissionId) {
      if (!confirm('確定要刪除此權限嗎？此操作可能影響現有角色。')) return

      try {
        await axios.delete(`/api/permissions/${permissionId}`)
        this.loadPermissions()
      } catch (error) {
        alert('刪除失敗：' + (error.response?.data?.detail || '未知錯誤'))
      }
    },

    async handleSubmit() {
      this.errorMessage = ''
      this.submitting = true

      try {
        if (this.showEditModal) {
          await axios.put(`/api/permissions/${this.editingPermissionId}`, this.form)
        } else {
          await axios.post('/api/permissions', this.form)
        }
        this.closeModal()
        this.loadPermissions()
      } catch (error) {
        this.errorMessage = error.response?.data?.detail || '操作失敗'
      } finally {
        this.submitting = false
      }
    },

    closeModal() {
      this.showCreateModal = false
      this.showEditModal = false
      this.editingPermissionId = null
      this.errorMessage = ''
      this.form = {
        name: '',
        description: ''
      }
    }
  }
}
</script>

<style scoped>
.permission-manage {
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

small {
  display: block;
  color: #666;
  margin-top: 4px;
  font-size: 12px;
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
