<template>
  <div class="visitor-apply-container">
    <div class="apply-card">
      <h1 class="apply-title">訪客申請</h1>
      <p class="apply-subtitle">請填寫以下資訊</p>

      <form @submit.prevent="handleSubmit" class="apply-form">
        <div class="form-group">
          <label for="name">姓名 *</label>
          <input
            id="name"
            v-model="form.name"
            type="text"
            placeholder="請輸入姓名"
            required
          />
        </div>

        <div class="form-group">
          <label for="phone">電話 *</label>
          <input
            id="phone"
            v-model="form.phone"
            type="tel"
            placeholder="請輸入電話號碼"
            required
          />
        </div>

        <div class="form-group">
          <label for="email">Email *</label>
          <input
            id="email"
            v-model="form.email"
            type="email"
            placeholder="請輸入 Email"
            required
          />
        </div>

        <div class="form-group">
          <label for="company">公司</label>
          <input
            id="company"
            v-model="form.company"
            type="text"
            placeholder="請輸入公司名稱"
          />
        </div>

        <div class="form-group">
          <label for="purpose">來訪目的 *</label>
          <textarea
            id="purpose"
            v-model="form.purpose"
            placeholder="請說明來訪目的"
            rows="4"
            required
          ></textarea>
        </div>

        <div class="form-group">
          <label for="visit_date">預定來訪日期 *</label>
          <input
            id="visit_date"
            v-model="form.visit_date"
            type="date"
            required
          />
        </div>

        <div class="form-group">
          <label for="visit_time">預定來訪時間 *</label>
          <input
            id="visit_time"
            v-model="form.visit_time"
            type="time"
            required
          />
        </div>

        <div class="form-group">
          <label for="host">受訪人 *</label>
          <input
            id="host"
            v-model="form.host"
            type="text"
            placeholder="請輸入受訪人姓名"
            required
          />
        </div>

        <div v-if="successMessage" class="success-message">
          {{ successMessage }}
        </div>

        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? '提交中...' : '提交申請' }}
        </button>

        <router-link to="/visitor/status" class="btn btn-secondary">
          查詢申請狀態
        </router-link>
      </form>

      <div class="apply-footer">
        <router-link to="/login">管理者登入</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import axios from '@/utils/axios'

export default {
  name: 'VisitorApply',

  data() {
    return {
      form: {
        name: '',
        phone: '',
        email: '',
        company: '',
        purpose: '',
        visit_date: '',
        visit_time: '',
        host: ''
      },
      successMessage: '',
      errorMessage: '',
      loading: false
    }
  },

  mounted() {
    // 設定預設日期為今天
    const today = new Date().toISOString().split('T')[0]
    this.form.visit_date = today
  },

  methods: {
    async handleSubmit() {
      this.successMessage = ''
      this.errorMessage = ''
      this.loading = true

      try {
        const response = await axios.post('/api/visitors/apply', this.form)
        this.successMessage = `申請成功！您的申請編號為：${response.data.id}。請記住此編號以便查詢申請狀態。`
        this.resetForm()

        // 3 秒後跳轉到查詢頁面
        setTimeout(() => {
          this.$router.push('/visitor/status')
        }, 3000)
      } catch (error) {
        this.errorMessage = error.response?.data?.detail || '申請失敗，請稍後再試'
      } finally {
        this.loading = false
      }
    },

    resetForm() {
      const today = new Date().toISOString().split('T')[0]
      this.form = {
        name: '',
        phone: '',
        email: '',
        company: '',
        purpose: '',
        visit_date: today,
        visit_time: '',
        host: ''
      }
    }
  }
}
</script>

<style scoped>
.visitor-apply-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 40px 20px;
}

.apply-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 600px;
}

.apply-title {
  font-size: 28px;
  font-weight: 700;
  text-align: center;
  color: #333;
  margin-bottom: 8px;
}

.apply-subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 32px;
}

.apply-form .btn {
  margin-bottom: 12px;
}

.apply-form .btn:last-child {
  margin-bottom: 0;
}

.apply-footer {
  text-align: center;
  padding-top: 16px;
  border-top: 1px solid #eee;
  margin-top: 24px;
}

.apply-footer a {
  color: #667eea;
  text-decoration: none;
  font-size: 14px;
}

.apply-footer a:hover {
  text-decoration: underline;
}
</style>
