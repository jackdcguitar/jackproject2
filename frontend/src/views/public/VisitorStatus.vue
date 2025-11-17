<template>
  <div class="visitor-status-container">
    <div class="status-card">
      <h1 class="status-title">查詢申請狀態</h1>
      <p class="status-subtitle">請輸入申請編號或 Email</p>

      <form @submit.prevent="handleSearch" class="status-form">
        <div class="form-group">
          <label for="searchType">查詢方式</label>
          <select id="searchType" v-model="searchType">
            <option value="id">申請編號</option>
            <option value="email">Email</option>
          </select>
        </div>

        <div class="form-group">
          <label for="searchValue">{{ searchType === 'id' ? '申請編號' : 'Email' }}</label>
          <input
            id="searchValue"
            v-model="searchValue"
            :type="searchType === 'email' ? 'email' : 'text'"
            :placeholder="searchType === 'id' ? '請輸入申請編號' : '請輸入 Email'"
            required
          />
        </div>

        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? '查詢中...' : '查詢' }}
        </button>

        <router-link to="/visitor/apply" class="btn btn-secondary">
          返回申請
        </router-link>
      </form>

      <div v-if="visitor" class="visitor-info">
        <h2>申請資訊</h2>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">申請編號：</span>
            <span class="info-value">{{ visitor.id }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">姓名：</span>
            <span class="info-value">{{ visitor.name }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">電話：</span>
            <span class="info-value">{{ visitor.phone }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Email：</span>
            <span class="info-value">{{ visitor.email }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">公司：</span>
            <span class="info-value">{{ visitor.company || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">來訪目的：</span>
            <span class="info-value">{{ visitor.purpose }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">預定來訪時間：</span>
            <span class="info-value">{{ formatDateTime(visitor.visit_date, visitor.visit_time) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">受訪人：</span>
            <span class="info-value">{{ visitor.host }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">狀態：</span>
            <span class="info-value" :class="getStatusClass(visitor.status)">
              {{ getStatusText(visitor.status) }}
            </span>
          </div>
          <div v-if="visitor.reviewed_by" class="info-item">
            <span class="info-label">審核人：</span>
            <span class="info-value">{{ visitor.reviewed_by }}</span>
          </div>
        </div>

        <div v-if="visitor.status === 'approved'" class="qr-section">
          <router-link
            :to="`/visitor/qr/${visitor.id}`"
            class="btn btn-success"
          >
            查看通行 QR Code
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from '@/utils/axios'

export default {
  name: 'VisitorStatus',

  data() {
    return {
      searchType: 'id',
      searchValue: '',
      visitor: null,
      errorMessage: '',
      loading: false
    }
  },

  methods: {
    async handleSearch() {
      this.errorMessage = ''
      this.visitor = null
      this.loading = true

      try {
        const params = {}
        if (this.searchType === 'id') {
          params.id = this.searchValue
        } else {
          params.email = this.searchValue
        }

        const response = await axios.get('/api/visitors/status', { params })
        this.visitor = response.data
      } catch (error) {
        this.errorMessage = error.response?.data?.detail || '查無此申請記錄'
      } finally {
        this.loading = false
      }
    },

    formatDateTime(date, time) {
      if (!date || !time) return '-'
      return `${date} ${time}`
    },

    getStatusText(status) {
      const statusMap = {
        'pending': '待審核',
        'approved': '已核准',
        'rejected': '已拒絕',
        'expired': '已過期'
      }
      return statusMap[status] || status
    },

    getStatusClass(status) {
      return `status-${status}`
    }
  }
}
</script>

<style scoped>
.visitor-status-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 40px 20px;
}

.status-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 700px;
}

.status-title {
  font-size: 28px;
  font-weight: 700;
  text-align: center;
  color: #333;
  margin-bottom: 8px;
}

.status-subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 32px;
}

.status-form .btn {
  margin-bottom: 12px;
}

.status-form .btn:last-child {
  margin-bottom: 0;
}

.visitor-info {
  margin-top: 32px;
  padding-top: 32px;
  border-top: 2px solid #eee;
}

.visitor-info h2 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #333;
}

.info-grid {
  display: grid;
  gap: 16px;
}

.info-item {
  display: flex;
  flex-wrap: wrap;
}

.info-label {
  font-weight: 600;
  color: #666;
  min-width: 120px;
}

.info-value {
  color: #333;
  flex: 1;
}

.status-pending {
  color: #ff9800;
  font-weight: 600;
}

.status-approved {
  color: #4caf50;
  font-weight: 600;
}

.status-rejected {
  color: #f44336;
  font-weight: 600;
}

.status-expired {
  color: #9e9e9e;
  font-weight: 600;
}

.qr-section {
  margin-top: 24px;
  text-align: center;
}
</style>
