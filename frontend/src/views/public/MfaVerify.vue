<template>
  <div class="mfa-container">
    <div class="mfa-card">
      <h1 class="mfa-title">雙因素驗證</h1>
      <p class="mfa-subtitle">請輸入驗證碼</p>

      <form @submit.prevent="handleVerify" class="mfa-form">
        <div class="form-group">
          <label for="code">驗證碼</label>
          <input
            id="code"
            v-model="code"
            type="text"
            placeholder="請輸入 6 位數驗證碼"
            maxlength="6"
            pattern="[0-9]{6}"
            required
            autofocus
          />
        </div>

        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? '驗證中...' : '驗證' }}
        </button>

        <button type="button" class="btn btn-secondary" @click="handleCancel">
          取消
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import { useAuth } from '@/composables/useAuth'

export default {
  name: 'MfaVerify',

  data() {
    return {
      code: '',
      errorMessage: '',
      loading: false
    }
  },

  methods: {
    async handleVerify() {
      if (this.code.length !== 6) {
        this.errorMessage = '請輸入 6 位數驗證碼'
        return
      }

      this.errorMessage = ''
      this.loading = true

      try {
        const { verifyMfa } = useAuth()
        await verifyMfa(this.code)
        this.$router.push('/admin/dashboard')
      } catch (error) {
        this.errorMessage = error.message || 'MFA 驗證失敗'
        this.code = ''
      } finally {
        this.loading = false
      }
    },

    handleCancel() {
      this.$router.push('/login')
    }
  }
}
</script>

<style scoped>
.mfa-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.mfa-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 420px;
}

.mfa-title {
  font-size: 28px;
  font-weight: 700;
  text-align: center;
  color: #333;
  margin-bottom: 8px;
}

.mfa-subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 32px;
}

.mfa-form .btn {
  margin-bottom: 12px;
}

.mfa-form .btn:last-child {
  margin-bottom: 0;
}
</style>
