<template>
  <div class="access-logs">
    <div class="page-header">
      <h1 class="page-title">通行紀錄</h1>
    </div>

    <div class="filter-section">
      <select v-model="resultFilter" @change="handleFilterChange" class="filter-select">
        <option value="all">全部結果</option>
        <option value="granted">通過</option>
        <option value="denied">拒絕</option>
      </select>

      <input
        v-model="dateFilter"
        type="date"
        class="date-input"
        @change="handleFilterChange"
      />

      <input
        v-model="searchQuery"
        type="text"
        placeholder="搜尋用戶或訪客姓名..."
        class="search-input"
        @input="handleSearch"
      />

      <button @click="handleExport" class="btn btn-secondary">
        匯出報表
      </button>
    </div>

    <div class="table-card">
      <div v-if="loading" class="loading">載入中...</div>

      <table v-else class="data-table">
        <thead>
          <tr>
            <th>時間</th>
            <th>用戶/訪客</th>
            <th>類型</th>
            <th>門禁點</th>
            <th>結果</th>
            <th>原因</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="log in logs" :key="log.id">
            <td>{{ formatDateTime(log.access_time) }}</td>
            <td>{{ log.user_name || log.visitor_name }}</td>
            <td>
              <span :class="log.user_id ? 'badge-user' : 'badge-visitor'">
                {{ log.user_id ? '用戶' : '訪客' }}
              </span>
            </td>
            <td>{{ log.access_point }}</td>
            <td>
              <span :class="log.result === 'granted' ? 'result-granted' : 'result-denied'">
                {{ log.result === 'granted' ? '✓ 通過' : '✗ 拒絕' }}
              </span>
            </td>
            <td>{{ log.reason || '-' }}</td>
          </tr>
        </tbody>
      </table>

      <div v-if="logs.length > 0" class="pagination">
        <button
          @click="handlePrevPage"
          :disabled="currentPage === 1"
          class="btn btn-secondary"
        >
          上一頁
        </button>
        <span class="page-info">第 {{ currentPage }} 頁</span>
        <button
          @click="handleNextPage"
          :disabled="logs.length < pageSize"
          class="btn btn-secondary"
        >
          下一頁
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import axios from '@/utils/axios'

export default {
  name: 'AccessLogs',

  data() {
    return {
      logs: [],
      resultFilter: 'all',
      dateFilter: '',
      searchQuery: '',
      currentPage: 1,
      pageSize: 20,
      loading: false
    }
  },

  mounted() {
    // 設定預設日期為今天
    const today = new Date().toISOString().split('T')[0]
    this.dateFilter = today
    this.loadLogs()
  },

  methods: {
    async loadLogs() {
      this.loading = true
      try {
        const params = {
          page: this.currentPage,
          page_size: this.pageSize
        }

        if (this.resultFilter !== 'all') {
          params.result = this.resultFilter
        }
        if (this.dateFilter) {
          params.date = this.dateFilter
        }
        if (this.searchQuery) {
          params.search = this.searchQuery
        }

        const response = await axios.get('/api/access-logs', { params })
        this.logs = response.data.items || response.data
      } catch (error) {
        console.error('載入通行紀錄失敗:', error)
      } finally {
        this.loading = false
      }
    },

    handleFilterChange() {
      this.currentPage = 1
      this.loadLogs()
    },

    handleSearch() {
      this.currentPage = 1
      this.loadLogs()
    },

    handlePrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--
        this.loadLogs()
      }
    },

    handleNextPage() {
      this.currentPage++
      this.loadLogs()
    },

    async handleExport() {
      try {
        const params = {}
        if (this.resultFilter !== 'all') {
          params.result = this.resultFilter
        }
        if (this.dateFilter) {
          params.date = this.dateFilter
        }
        if (this.searchQuery) {
          params.search = this.searchQuery
        }

        const response = await axios.get('/api/access-logs/export', {
          params,
          responseType: 'blob'
        })

        // 建立下載連結
        const url = window.URL.createObjectURL(new Blob([response.data]))
        const link = document.createElement('a')
        link.href = url
        link.setAttribute('download', `access_logs_${this.dateFilter}.csv`)
        document.body.appendChild(link)
        link.click()
        link.remove()
      } catch (error) {
        alert('匯出失敗：' + (error.response?.data?.detail || '未知錯誤'))
      }
    },

    formatDateTime(dateTimeString) {
      if (!dateTimeString) return '-'
      return new Date(dateTimeString).toLocaleString('zh-TW')
    }
  }
}
</script>

<style scoped>
.access-logs {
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
  flex-wrap: wrap;
}

.filter-select,
.date-input {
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

.badge-user {
  display: inline-block;
  padding: 4px 8px;
  background: #e3f2fd;
  color: #1976d2;
  border-radius: 4px;
  font-size: 12px;
}

.badge-visitor {
  display: inline-block;
  padding: 4px 8px;
  background: #fff3e0;
  color: #e65100;
  border-radius: 4px;
  font-size: 12px;
}

.result-granted {
  color: #28a745;
  font-weight: 600;
}

.result-denied {
  color: #dc3545;
  font-weight: 600;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #eee;
}

.page-info {
  color: #666;
  font-size: 14px;
}

.pagination .btn {
  padding: 8px 16px;
}

.pagination .btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
