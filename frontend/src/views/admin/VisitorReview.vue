<template>
  <div class="visitor-review">
    <div class="page-header">
      <h1 class="page-title">訪客審核</h1>
    </div>

    <div class="filter-section">
      <select v-model="statusFilter" @change="handleFilterChange" class="filter-select">
        <option value="all">全部狀態</option>
        <option value="pending">待審核</option>
        <option value="approved">已核准</option>
        <option value="rejected">已拒絕</option>
      </select>

      <input
        v-model="searchQuery"
        type="text"
        placeholder="搜尋訪客姓名..."
        class="search-input"
        @input="handleSearch"
      />
    </div>

    <div class="table-card">
      <div v-if="loading" class="loading">載入中...</div>

      <table v-else class="data-table">
        <thead>
          <tr>
            <th>申請編號</th>
            <th>訪客姓名</th>
            <th>公司</th>
            <th>來訪目的</th>
            <th>預定時間</th>
            <th>受訪人</th>
            <th>狀態</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="visitor in visitors" :key="visitor.id">
            <td>{{ visitor.id }}</td>
            <td>{{ visitor.name }}</td>
            <td>{{ visitor.company || '-' }}</td>
            <td>{{ visitor.purpose }}</td>
            <td>{{ formatDateTime(visitor.visit_date, visitor.visit_time) }}</td>
            <td>{{ visitor.host }}</td>
            <td>
              <span :class="'status-badge status-' + visitor.status">
                {{ getStatusText(visitor.status) }}
              </span>
            </td>
            <td>
              <button
                v-if="visitor.status === 'pending'"
                @click="handleApprove(visitor.id)"
                class="btn-small btn-success"
              >
                核准
              </button>
              <button
                v-if="visitor.status === 'pending'"
                @click="handleReject(visitor.id)"
                class="btn-small btn-danger"
              >
                拒絕
              </button>
              <button
                @click="handleViewDetail(visitor)"
                class="btn-small btn-info"
              >
                詳情
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 詳情 Modal -->
    <div v-if="showDetailModal" class="modal">
      <div class="modal-content">
        <div class="modal-header">
          <h2>訪客詳細資訊</h2>
          <button @click="closeDetailModal" class="modal-close">×</button>
        </div>

        <div class="modal-body">
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">申請編號：</span>
              <span class="detail-value">{{ selectedVisitor.id }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">訪客姓名：</span>
              <span class="detail-value">{{ selectedVisitor.name }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">電話：</span>
              <span class="detail-value">{{ selectedVisitor.phone }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">Email：</span>
              <span class="detail-value">{{ selectedVisitor.email }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">公司：</span>
              <span class="detail-value">{{ selectedVisitor.company || '-' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">來訪目的：</span>
              <span class="detail-value">{{ selectedVisitor.purpose }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">預定時間：</span>
              <span class="detail-value">
                {{ formatDateTime(selectedVisitor.visit_date, selectedVisitor.visit_time) }}
              </span>
            </div>
            <div class="detail-item">
              <span class="detail-label">受訪人：</span>
              <span class="detail-value">{{ selectedVisitor.host }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">狀態：</span>
              <span class="detail-value">{{ getStatusText(selectedVisitor.status) }}</span>
            </div>
            <div v-if="selectedVisitor.reviewed_by" class="detail-item">
              <span class="detail-label">審核人：</span>
              <span class="detail-value">{{ selectedVisitor.reviewed_by }}</span>
            </div>
            <div v-if="selectedVisitor.reviewed_at" class="detail-item">
              <span class="detail-label">審核時間：</span>
              <span class="detail-value">{{ formatFullDateTime(selectedVisitor.reviewed_at) }}</span>
            </div>
          </div>

          <div v-if="selectedVisitor.status === 'pending'" class="modal-footer">
            <button @click="handleApprove(selectedVisitor.id)" class="btn btn-success">
              核准
            </button>
            <button @click="handleReject(selectedVisitor.id)" class="btn btn-danger">
              拒絕
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from '@/utils/axios'

export default {
  name: 'VisitorReview',

  data() {
    return {
      visitors: [],
      statusFilter: 'all',
      searchQuery: '',
      loading: false,
      showDetailModal: false,
      selectedVisitor: null
    }
  },

  mounted() {
    this.loadVisitors()
  },

  methods: {
    async loadVisitors() {
      this.loading = true
      try {
        const params = {}
        if (this.statusFilter !== 'all') {
          params.status = this.statusFilter
        }
        if (this.searchQuery) {
          params.search = this.searchQuery
        }

        const response = await axios.get('/api/visitors', { params })
        this.visitors = response.data.items || response.data
      } catch (error) {
        console.error('載入訪客失敗:', error)
      } finally {
        this.loading = false
      }
    },

    handleFilterChange() {
      this.loadVisitors()
    },

    handleSearch() {
      this.loadVisitors()
    },

    async handleApprove(visitorId) {
      if (!confirm('確定要核准此訪客申請嗎？')) return

      try {
        await axios.post(`/api/visitors/${visitorId}/approve`)
        this.loadVisitors()
        if (this.showDetailModal) {
          this.closeDetailModal()
        }
      } catch (error) {
        alert('核准失敗：' + (error.response?.data?.detail || '未知錯誤'))
      }
    },

    async handleReject(visitorId) {
      if (!confirm('確定要拒絕此訪客申請嗎？')) return

      try {
        await axios.post(`/api/visitors/${visitorId}/reject`)
        this.loadVisitors()
        if (this.showDetailModal) {
          this.closeDetailModal()
        }
      } catch (error) {
        alert('拒絕失敗：' + (error.response?.data?.detail || '未知錯誤'))
      }
    },

    handleViewDetail(visitor) {
      this.selectedVisitor = visitor
      this.showDetailModal = true
    },

    closeDetailModal() {
      this.showDetailModal = false
      this.selectedVisitor = null
    },

    formatDateTime(date, time) {
      if (!date || !time) return '-'
      return `${date} ${time}`
    },

    formatFullDateTime(dateTimeString) {
      if (!dateTimeString) return '-'
      return new Date(dateTimeString).toLocaleString('zh-TW')
    },

    getStatusText(status) {
      const statusMap = {
        'pending': '待審核',
        'approved': '已核准',
        'rejected': '已拒絕',
        'expired': '已過期'
      }
      return statusMap[status] || status
    }
  }
}
</script>

<style scoped>
.visitor-review {
  max-width: 1400px;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 32px;
  font-weight: 700;
  color: #333;
  margin: 0;
}

.filter-section {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.filter-select {
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  background: white;
}

.search-input {
  flex: 1;
  max-width: 400px;
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.table-card {
  background: white;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.status-pending {
  background: #fff3cd;
  color: #856404;
}

.status-approved {
  background: #d4edda;
  color: #155724;
}

.status-rejected {
  background: #f8d7da;
  color: #721c24;
}

.status-expired {
  background: #e2e3e5;
  color: #383d41;
}

.btn-small {
  padding: 4px 12px;
  font-size: 12px;
  margin: 0 2px;
}

.btn-success {
  background: #28a745;
  color: white;
}

.btn-success:hover {
  background: #218838;
}

.btn-danger {
  background: #dc3545;
  color: white;
}

.btn-danger:hover {
  background: #c82333;
}

.btn-info {
  background: #17a2b8;
  color: white;
}

.btn-info:hover {
  background: #138496;
}

.detail-grid {
  display: grid;
  gap: 16px;
  margin-bottom: 24px;
}

.detail-item {
  display: flex;
  flex-wrap: wrap;
}

.detail-label {
  font-weight: 600;
  color: #666;
  min-width: 120px;
}

.detail-value {
  color: #333;
  flex: 1;
}
</style>
