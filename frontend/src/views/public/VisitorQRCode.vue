<template>
  <div class="qr-container">
    <div class="qr-card">
      <h1 class="qr-title">訪客通行證</h1>

      <div v-if="loading" class="loading">
        載入中...
      </div>

      <div v-else-if="errorMessage" class="error-message">
        {{ errorMessage }}
      </div>

      <div v-else-if="visitor" class="qr-content">
        <div class="visitor-info-summary">
          <h2>{{ visitor.name }}</h2>
          <p>{{ visitor.company || '個人訪客' }}</p>
          <p class="visit-time">{{ formatDateTime(visitor.visit_date, visitor.visit_time) }}</p>
        </div>

        <div class="qr-code-wrapper">
          <qrcode-vue
            :value="qrCodeValue"
            :size="280"
            level="H"
          />
        </div>

        <div class="qr-info">
          <p class="qr-notice">請於門禁處掃描此 QR Code 進入</p>
          <p class="qr-id">通行證編號：{{ visitor.id }}</p>
        </div>

        <div class="qr-actions">
          <button @click="handlePrint" class="btn btn-primary">
            列印通行證
          </button>
          <router-link to="/visitor/status" class="btn btn-secondary">
            返回查詢
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import QrcodeVue from 'qrcode.vue'
import axios from '@/utils/axios'

export default {
  name: 'VisitorQRCode',

  components: {
    QrcodeVue
  },

  data() {
    return {
      visitor: null,
      errorMessage: '',
      loading: true
    }
  },

  computed: {
    qrCodeValue() {
      if (!this.visitor) return ''
      // QR Code 內容包含訪客 ID 和驗證資訊
      return JSON.stringify({
        type: 'visitor_pass',
        id: this.visitor.id,
        name: this.visitor.name,
        visit_date: this.visitor.visit_date,
        timestamp: Date.now()
      })
    }
  },

  mounted() {
    this.loadVisitor()
  },

  methods: {
    async loadVisitor() {
      this.loading = true
      this.errorMessage = ''

      try {
        const visitorId = this.$route.params.id
        const response = await axios.get(`/api/visitors/${visitorId}`)
        this.visitor = response.data

        // 檢查狀態是否為已核准
        if (this.visitor.status !== 'approved') {
          this.errorMessage = '此申請尚未核准，無法顯示 QR Code'
          this.visitor = null
        }
      } catch (error) {
        this.errorMessage = error.response?.data?.detail || '無法載入訪客資訊'
      } finally {
        this.loading = false
      }
    },

    formatDateTime(date, time) {
      if (!date || !time) return '-'
      return `${date} ${time}`
    },

    handlePrint() {
      window.print()
    }
  }
}
</script>

<style scoped>
.qr-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 40px 20px;
}

.qr-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 500px;
}

.qr-title {
  font-size: 28px;
  font-weight: 700;
  text-align: center;
  color: #333;
  margin-bottom: 32px;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #666;
}

.qr-content {
  text-align: center;
}

.visitor-info-summary {
  margin-bottom: 32px;
}

.visitor-info-summary h2 {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.visitor-info-summary p {
  color: #666;
  margin-bottom: 4px;
}

.visit-time {
  font-weight: 600;
  color: #667eea;
}

.qr-code-wrapper {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
  padding: 20px;
  background: #f9f9f9;
  border-radius: 8px;
}

.qr-info {
  margin-bottom: 32px;
}

.qr-notice {
  font-size: 16px;
  color: #333;
  margin-bottom: 8px;
}

.qr-id {
  font-size: 14px;
  color: #666;
}

.qr-actions .btn {
  margin-bottom: 12px;
}

.qr-actions .btn:last-child {
  margin-bottom: 0;
}

@media print {
  .qr-container {
    background: white;
  }

  .qr-actions {
    display: none;
  }
}
</style>
