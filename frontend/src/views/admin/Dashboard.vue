<template>
  <div class="dashboard">
    <h1 class="page-title">儀表板</h1>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon">👥</div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.totalUsers }}</div>
          <div class="stat-label">總用戶數</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">👨‍💼</div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.pendingVisitors }}</div>
          <div class="stat-label">待審核訪客</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">✅</div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.approvedToday }}</div>
          <div class="stat-label">今日核准</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">📝</div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.accessLogsToday }}</div>
          <div class="stat-label">今日通行記錄</div>
        </div>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="dashboard-card">
        <h2 class="card-title">最新訪客申請</h2>
        <div v-if="loading" class="loading">載入中...</div>
        <div v-else-if="recentVisitors.length === 0" class="empty">
          暫無申請記錄
        </div>
        <div v-else class="visitor-list">
          <div
            v-for="visitor in recentVisitors"
            :key="visitor.id"
            class="visitor-item"
          >
            <div class="visitor-info">
              <div class="visitor-name">{{ visitor.name }}</div>
              <div class="visitor-meta">
                {{ visitor.company || '個人訪客' }} · {{ formatDate(visitor.visit_date) }}
              </div>
            </div>
            <div class="visitor-status" :class="'status-' + visitor.status">
              {{ getStatusText(visitor.status) }}
            </div>
          </div>
        </div>
      </div>

      <div class="dashboard-card">
        <h2 class="card-title">最新通行記錄</h2>
        <div v-if="loading" class="loading">載入中...</div>
        <div v-else-if="recentLogs.length === 0" class="empty">
          暫無通行記錄
        </div>
        <div v-else class="log-list">
          <div
            v-for="log in recentLogs"
            :key="log.id"
            class="log-item"
          >
            <div class="log-info">
              <div class="log-user">{{ log.user_name || log.visitor_name }}</div>
              <div class="log-meta">
                {{ log.access_point }} · {{ formatDateTime(log.access_time) }}
              </div>
            </div>
            <div class="log-result" :class="'result-' + log.result">
              {{ log.result === 'granted' ? '通過' : '拒絕' }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from '@/utils/axios'

export default {
  name: 'Dashboard',

  data() {
    return {
      stats: {
        totalUsers: 0,
        pendingVisitors: 0,
        approvedToday: 0,
        accessLogsToday: 0
      },
      recentVisitors: [],
      recentLogs: [],
      loading: true
    }
  },

  mounted() {
    this.loadDashboardData()
  },

  methods: {
    async loadDashboardData() {
      this.loading = true

      try {
        const [statsRes, visitorsRes, logsRes] = await Promise.all([
          axios.get('/api/admin/dashboard/stats'),
          axios.get('/api/visitors', { params: { limit: 5 } }),
          axios.get('/api/access-logs', { params: { limit: 5 } })
        ])

        this.stats = statsRes.data
        this.recentVisitors = visitorsRes.data.items || visitorsRes.data
        this.recentLogs = logsRes.data.items || logsRes.data
      } catch (error) {
        console.error('載入儀表板資料失敗:', error)
      } finally {
        this.loading = false
      }
    },

    formatDate(dateString) {
      if (!dateString) return '-'
      return new Date(dateString).toLocaleDateString('zh-TW')
    },

    formatDateTime(dateTimeString) {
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
.dashboard {
  max-width: 1400px;
}

.page-title {
  font-size: 32px;
  font-weight: 700;
  color: #333;
  margin-bottom: 32px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  border-radius: 8px;
  padding: 24px;
  display: flex;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.stat-icon {
  font-size: 48px;
  margin-right: 20px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #333;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #666;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
  gap: 24px;
}

.dashboard-card {
  background: white;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 20px;
}

.loading,
.empty {
  text-align: center;
  padding: 40px;
  color: #999;
}

.visitor-item,
.log-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0;
  border-bottom: 1px solid #eee;
}

.visitor-item:last-child,
.log-item:last-child {
  border-bottom: none;
}

.visitor-name,
.log-user {
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.visitor-meta,
.log-meta {
  font-size: 14px;
  color: #666;
}

.visitor-status,
.log-result {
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

.result-granted {
  background: #d4edda;
  color: #155724;
}

.result-denied {
  background: #f8d7da;
  color: #721c24;
}

@media (max-width: 768px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>
