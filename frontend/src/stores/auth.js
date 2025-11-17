import { defineStore } from 'pinia'
import axios from '@/utils/axios'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: localStorage.getItem('token') || null,
    refreshToken: localStorage.getItem('refreshToken') || null,
    mfaRequired: false,
    mfaToken: null
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    isAdmin: (state) => state.user?.roles?.some(role => role.name === 'admin'),
    isSuperAdmin: (state) => state.user?.roles?.some(role => role.name === 'superadmin'),
    hasRole: (state) => (roleName) => {
      return state.user?.roles?.some(role => role.name === roleName)
    },
    hasPermission: (state) => (permissionName) => {
      if (!state.user?.roles) return false
      return state.user.roles.some(role =>
        role.permissions?.some(perm => perm.name === permissionName)
      )
    },
    userRoles: (state) => state.user?.roles?.map(r => r.name) || []
  },

  actions: {
    async login(username, password) {
      try {
        const response = await axios.post('/api/auth/login', {
          username,
          password
        })

        const { access_token, refresh_token, mfa_required, mfa_token } = response.data

        if (mfa_required) {
          this.mfaRequired = true
          this.mfaToken = mfa_token
          return { mfaRequired: true }
        }

        this.setTokens(access_token, refresh_token)
        await this.fetchUser()
        return { success: true }
      } catch (error) {
        throw new Error(error.response?.data?.detail || '登入失敗')
      }
    },

    async verifyMfa(code) {
      try {
        const response = await axios.post('/api/auth/mfa/verify', {
          mfa_token: this.mfaToken,
          code
        })

        const { access_token, refresh_token } = response.data
        this.setTokens(access_token, refresh_token)
        this.mfaRequired = false
        this.mfaToken = null
        await this.fetchUser()
        return { success: true }
      } catch (error) {
        throw new Error(error.response?.data?.detail || 'MFA 驗證失敗')
      }
    },

    async fetchUser() {
      try {
        const response = await axios.get('/api/auth/me')
        this.user = response.data
      } catch (error) {
        this.logout()
        throw error
      }
    },

    async refreshAccessToken() {
      try {
        const response = await axios.post('/api/auth/refresh', {
          refresh_token: this.refreshToken
        })
        this.setTokens(response.data.access_token, response.data.refresh_token)
        return response.data.access_token
      } catch (error) {
        this.logout()
        throw error
      }
    },

    setTokens(accessToken, refreshToken) {
      this.token = accessToken
      this.refreshToken = refreshToken
      localStorage.setItem('token', accessToken)
      localStorage.setItem('refreshToken', refreshToken)
    },

    logout() {
      this.user = null
      this.token = null
      this.refreshToken = null
      this.mfaRequired = false
      this.mfaToken = null
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
    }
  }
})
