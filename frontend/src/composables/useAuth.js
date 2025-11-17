import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'

export function useAuth() {
  const authStore = useAuthStore()
  const router = useRouter()

  const user = computed(() => authStore.user)
  const isAuthenticated = computed(() => authStore.isAuthenticated)
  const isAdmin = computed(() => authStore.isAdmin)
  const isSuperAdmin = computed(() => authStore.isSuperAdmin)

  const hasRole = (roleName) => {
    return authStore.hasRole(roleName)
  }

  const hasPermission = (permissionName) => {
    return authStore.hasPermission(permissionName)
  }

  const login = async (username, password) => {
    return await authStore.login(username, password)
  }

  const logout = () => {
    authStore.logout()
    router.push('/login')
  }

  const verifyMfa = async (code) => {
    return await authStore.verifyMfa(code)
  }

  return {
    user,
    isAuthenticated,
    isAdmin,
    isSuperAdmin,
    hasRole,
    hasPermission,
    login,
    logout,
    verifyMfa
  }
}
