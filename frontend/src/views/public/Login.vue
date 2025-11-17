<template>
  <div class="login-container">
    <div class="login-card">
      <h1 class="login-title">智慧門禁系統</h1>
      <p class="login-subtitle">請登入以繼續</p>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label for="username">帳號</label>
          <input
            id="username"
            v-model="username"
            type="text"
            placeholder="請輸入帳號"
            required
          />
        </div>

        <div class="form-group">
          <label for="password">密碼</label>
          <input
            id="password"
            v-model="password"
            type="password"
            placeholder="請輸入密碼"
            required
          />
        </div>

        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? '登入中...' : '登入' }}
        </button>
      </form>

      <div class="login-footer">
        <router-link to="/visitor/apply">訪客申請</router-link>
        <router-link to="/visitor/status">查詢申請狀態</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import { useAuth } from '@/composables/useAuth'

export default {
  name: 'Login',

  data() {
    return {
      username: '',
      password: '',
      errorMessage: '',
      loading: false
    }
  },

  methods: {
    async handleLogin() {
      this.errorMessage = ''
      this.loading = true

      try {
        const { login } = useAuth()
        const result = await login(this.username, this.password)

        if (result.mfaRequired) {
          this.$router.push('/mfa')
        } else {
          this.$router.push('/admin/dashboard')
        }
      } catch (error) {
        this.errorMessage = error.message || '登入失敗，請檢查帳號密碼'
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 420px;
}

.login-title {
  font-size: 28px;
  font-weight: 700;
  text-align: center;
  color: #333;
  margin-bottom: 8px;
}

.login-subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 32px;
}

.login-form {
  margin-bottom: 24px;
}

.login-footer {
  display: flex;
  justify-content: space-between;
  padding-top: 16px;
  border-top: 1px solid #eee;
}

.login-footer a {
  color: #667eea;
  text-decoration: none;
  font-size: 14px;
}

.login-footer a:hover {
  text-decoration: underline;
}
</style>
