<template>
  <div class="admin-layout">
    <aside class="sidebar">
      <div class="sidebar-header">
        <h1 class="sidebar-title">門禁管理系統</h1>
      </div>

      <nav class="sidebar-nav">
        <router-link to="/admin/dashboard" class="nav-item">
          <span class="nav-icon">📊</span>
          <span class="nav-label">儀表板</span>
        </router-link>

        <router-link
          v-if="hasPermission('user:manage')"
          to="/admin/users"
          class="nav-item"
        >
          <span class="nav-icon">👥</span>
          <span class="nav-label">用戶管理</span>
        </router-link>

        <router-link
          v-if="hasPermission('role:manage')"
          to="/admin/roles"
          class="nav-item"
        >
          <span class="nav-icon">🔐</span>
          <span class="nav-label">角色管理</span>
        </router-link>

        <router-link
          v-if="hasPermission('permission:manage')"
          to="/admin/permissions"
          class="nav-item"
        >
          <span class="nav-icon">🔑</span>
          <span class="nav-label">權限管理</span>
        </router-link>

        <router-link
          v-if="hasPermission('visitor:review')"
          to="/admin/visitor-review"
          class="nav-item"
        >
          <span class="nav-icon">👨‍💼</span>
          <span class="nav-label">訪客審核</span>
        </router-link>

        <router-link
          v-if="hasPermission('log:view')"
          to="/admin/access-logs"
          class="nav-item"
        >
          <span class="nav-icon">📝</span>
          <span class="nav-label">通行紀錄</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <div class="user-info">
          <span class="user-name">{{ userName }}</span>
          <span class="user-role">{{ userRole }}</span>
        </div>
        <button @click="handleLogout" class="logout-btn">登出</button>
      </div>
    </aside>

    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<script>
import { useAuth } from '@/composables/useAuth'

export default {
  name: 'AdminLayout',

  data() {
    return {
      userName: '',
      userRole: ''
    }
  },

  mounted() {
    const { user } = useAuth()
    if (user.value) {
      this.userName = user.value.username
      this.userRole = user.value.roles?.[0]?.name || 'User'
    }
  },

  methods: {
    hasPermission(permission) {
      const { hasPermission } = useAuth()
      return hasPermission(permission)
    },

    handleLogout() {
      const { logout } = useAuth()
      logout()
    }
  }
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 260px;
  background: #2c3e50;
  color: white;
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  height: 100vh;
  overflow-y: auto;
}

.sidebar-header {
  padding: 24px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-title {
  font-size: 18px;
  font-weight: 700;
  margin: 0;
}

.sidebar-nav {
  flex: 1;
  padding: 16px 0;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 12px 20px;
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  transition: all 0.3s;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.nav-item.router-link-active {
  background: rgba(255, 255, 255, 0.15);
  color: white;
  border-right: 3px solid #3498db;
}

.nav-icon {
  margin-right: 12px;
  font-size: 18px;
}

.nav-label {
  font-size: 14px;
}

.sidebar-footer {
  padding: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.user-info {
  display: flex;
  flex-direction: column;
  margin-bottom: 12px;
}

.user-name {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 4px;
}

.user-role {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.logout-btn {
  width: 100%;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
}

.logout-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.main-content {
  flex: 1;
  margin-left: 260px;
  padding: 32px;
  background: #f5f5f5;
  min-height: 100vh;
}

@media (max-width: 768px) {
  .sidebar {
    width: 200px;
  }

  .main-content {
    margin-left: 200px;
    padding: 20px;
  }
}
</style>
