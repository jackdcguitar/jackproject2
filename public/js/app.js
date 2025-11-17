/**
 * 主應用程式邏輯
 *
 * 技術：原生 JavaScript (ES6+)
 * 用途：管理應用程式狀態和頁面導航
 * 功能：
 * - 頁面路由
 * - 狀態管理
 * - 事件處理
 */

// 全域狀態
const AppState = {
    currentUser: null,
    currentPage: 'dashboard'
};

/**
 * 初始化應用程式
 */
function initApp() {
    // 檢查是否已登入
    const token = getToken();
    if (token) {
        // 已登入，顯示控制台
        showDashboard();
        loadCurrentUser();
    } else {
        // 未登入，顯示登入頁面
        showLoginPage();
    }

    // 綁定事件監聽器
    bindEventListeners();
}

/**
 * 綁定事件監聽器
 */
function bindEventListeners() {
    // 登入表單
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // 登出按鈕
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // 導覽連結
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', handleNavigation);
    });
}

/**
 * 處理登入
 */
async function handleLogin(event) {
    event.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('loginError');

    try {
        // 清除錯誤訊息
        errorDiv.textContent = '';

        // 呼叫登入 API
        const response = await AuthAPI.login(username, password);

        // 儲存 Token
        setToken(response.data.token);

        // 儲存使用者資訊
        AppState.currentUser = response.data.user;

        // 顯示控制台
        showDashboard();
        loadDashboardData();
    } catch (error) {
        errorDiv.textContent = error.message || '登入失敗，請檢查帳號密碼';
    }
}

/**
 * 處理登出
 */
function handleLogout() {
    if (confirm('確定要登出嗎？')) {
        removeToken();
        AppState.currentUser = null;
        showLoginPage();
    }
}

/**
 * 處理導航
 */
function handleNavigation(event) {
    event.preventDefault();

    const page = event.currentTarget.dataset.page;

    // 更新導覽列狀態
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    event.currentTarget.classList.add('active');

    // 切換內容區
    switchContent(page);

    // 載入對應頁面資料
    loadPageData(page);
}

/**
 * 切換內容區
 */
function switchContent(page) {
    // 隱藏所有內容區
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });

    // 顯示對應內容區
    const contentId = page + 'Content';
    const content = document.getElementById(contentId);
    if (content) {
        content.classList.add('active');
        AppState.currentPage = page;
    }
}

/**
 * 載入頁面資料
 */
function loadPageData(page) {
    switch(page) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'personnel':
            loadPersonnelData();
            break;
        case 'accessPoints':
            loadAccessPointsData();
            break;
        case 'permissions':
            loadPermissionsData();
            break;
        case 'logs':
            loadLogsData();
            break;
    }
}

/**
 * 顯示登入頁面
 */
function showLoginPage() {
    document.getElementById('loginPage').classList.add('active');
    document.getElementById('dashboardPage').classList.remove('active');
}

/**
 * 顯示控制台
 */
function showDashboard() {
    document.getElementById('loginPage').classList.remove('active');
    document.getElementById('dashboardPage').classList.add('active');

    // 顯示使用者名稱
    if (AppState.currentUser) {
        document.getElementById('currentUser').textContent = AppState.currentUser.full_name;
    }
}

/**
 * 載入當前使用者資訊
 */
async function loadCurrentUser() {
    try {
        const response = await AuthAPI.getCurrentUser();
        AppState.currentUser = response.data;
        document.getElementById('currentUser').textContent = response.data.full_name;
    } catch (error) {
        console.error('載入使用者資訊失敗:', error);
        // Token 可能已過期，返回登入頁面
        removeToken();
        showLoginPage();
    }
}

/**
 * 格式化日期時間
 * @param {string} dateString - ISO 日期字串
 * @returns {string} 格式化後的日期時間
 */
function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('zh-TW', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * 格式化日期
 * @param {string} dateString - ISO 日期字串
 * @returns {string} 格式化後的日期
 */
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-TW');
}

/**
 * 顯示載入中
 * @param {HTMLElement} container - 容器元素
 */
function showLoading(container) {
    container.innerHTML = '<div class="loading"></div>';
}

/**
 * 顯示錯誤訊息
 * @param {string} message - 錯誤訊息
 */
function showError(message) {
    alert('❌ ' + message);
}

/**
 * 顯示成功訊息
 * @param {string} message - 成功訊息
 */
function showSuccess(message) {
    alert('✅ ' + message);
}

// 當 DOM 載入完成後初始化應用程式
document.addEventListener('DOMContentLoaded', initApp);
