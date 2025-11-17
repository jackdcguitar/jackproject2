import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// 前台頁面
import Login from '@/views/public/Login.vue'
import MfaVerify from '@/views/public/MfaVerify.vue'
import VisitorApply from '@/views/public/VisitorApply.vue'
import VisitorStatus from '@/views/public/VisitorStatus.vue'
import VisitorQRCode from '@/views/public/VisitorQRCode.vue'

// 後台頁面
import AdminLayout from '@/views/admin/AdminLayout.vue'
import Dashboard from '@/views/admin/Dashboard.vue'
import UserManage from '@/views/admin/UserManage.vue'
import RoleManage from '@/views/admin/RoleManage.vue'
import PermissionManage from '@/views/admin/PermissionManage.vue'
import VisitorReview from '@/views/admin/VisitorReview.vue'
import AccessLogs from '@/views/admin/AccessLogs.vue'

const routes = [
  {
    path: '/',
    redirect: '/visitor/apply'
  },
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { requiresAuth: false }
  },
  {
    path: '/mfa',
    name: 'MfaVerify',
    component: MfaVerify,
    meta: { requiresAuth: false }
  },
  {
    path: '/visitor/apply',
    name: 'VisitorApply',
    component: VisitorApply,
    meta: { requiresAuth: false }
  },
  {
    path: '/visitor/status',
    name: 'VisitorStatus',
    component: VisitorStatus,
    meta: { requiresAuth: false }
  },
  {
    path: '/visitor/qr/:id',
    name: 'VisitorQRCode',
    component: VisitorQRCode,
    meta: { requiresAuth: false }
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, requiresRole: ['admin', 'superadmin'] },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: Dashboard
      },
      {
        path: 'users',
        name: 'UserManage',
        component: UserManage,
        meta: { requiresPermission: 'user:manage' }
      },
      {
        path: 'roles',
        name: 'RoleManage',
        component: RoleManage,
        meta: { requiresPermission: 'role:manage' }
      },
      {
        path: 'permissions',
        name: 'PermissionManage',
        component: PermissionManage,
        meta: { requiresPermission: 'permission:manage' }
      },
      {
        path: 'visitor-review',
        name: 'VisitorReview',
        component: VisitorReview,
        meta: { requiresPermission: 'visitor:review' }
      },
      {
        path: 'access-logs',
        name: 'AccessLogs',
        component: AccessLogs,
        meta: { requiresPermission: 'log:view' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Route Guards
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // 檢查是否需要認證
  if (to.meta.requiresAuth) {
    if (!authStore.isAuthenticated) {
      return next('/login')
    }

    // 如果 user 資料不存在，先取得
    if (!authStore.user) {
      try {
        await authStore.fetchUser()
      } catch (error) {
        authStore.logout()
        return next('/login')
      }
    }

    // 檢查角色權限
    if (to.meta.requiresRole) {
      const roles = Array.isArray(to.meta.requiresRole)
        ? to.meta.requiresRole
        : [to.meta.requiresRole]

      const hasRole = roles.some(role => authStore.hasRole(role))
      if (!hasRole) {
        return next('/login')
      }
    }

    // 檢查操作權限
    if (to.meta.requiresPermission) {
      const permissions = Array.isArray(to.meta.requiresPermission)
        ? to.meta.requiresPermission
        : [to.meta.requiresPermission]

      const hasPermission = permissions.some(perm => authStore.hasPermission(perm))
      if (!hasPermission) {
        return next('/admin/dashboard')
      }
    }
  }

  // 如果已登入，不允許訪問登入頁
  if (to.path === '/login' && authStore.isAuthenticated) {
    return next('/admin/dashboard')
  }

  next()
})

export default router
