/**
 * API 通訊模組
 *
 * 技術：Fetch API
 * 用途：處理所有 HTTP 請求
 * 功能：
 * - 統一的 API 呼叫介面
 * - 自動添加認證標頭
 * - 錯誤處理
 */

const API_BASE_URL = '/api';

/**
 * 取得儲存的 Token
 * @returns {string|null} JWT Token
 */
function getToken() {
    return localStorage.getItem('access_token');
}

/**
 * 儲存 Token
 * @param {string} token - JWT Token
 */
function setToken(token) {
    localStorage.setItem('access_token', token);
}

/**
 * 移除 Token
 */
function removeToken() {
    localStorage.removeItem('access_token');
}

/**
 * 通用 API 請求函數
 *
 * @param {string} endpoint - API 端點
 * @param {object} options - 請求選項
 * @returns {Promise} API 回應
 */
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = getToken();

    // 設定預設標頭
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    // 如果有 Token，添加到標頭
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(url, {
            ...options,
            headers
        });

        const data = await response.json();

        // 如果回應失敗，拋出錯誤
        if (!response.ok) {
            throw new Error(data.message || '請求失敗');
        }

        return data;
    } catch (error) {
        console.error('API 請求錯誤:', error);
        throw error;
    }
}

/**
 * GET 請求
 * @param {string} endpoint - API 端點
 * @returns {Promise} API 回應
 */
async function apiGet(endpoint) {
    return apiRequest(endpoint, { method: 'GET' });
}

/**
 * POST 請求
 * @param {string} endpoint - API 端點
 * @param {object} data - 請求資料
 * @returns {Promise} API 回應
 */
async function apiPost(endpoint, data) {
    return apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(data)
    });
}

/**
 * PUT 請求
 * @param {string} endpoint - API 端點
 * @param {object} data - 請求資料
 * @returns {Promise} API 回應
 */
async function apiPut(endpoint, data) {
    return apiRequest(endpoint, {
        method: 'PUT',
        body: JSON.stringify(data)
    });
}

/**
 * DELETE 請求
 * @param {string} endpoint - API 端點
 * @returns {Promise} API 回應
 */
async function apiDelete(endpoint) {
    return apiRequest(endpoint, { method: 'DELETE' });
}

// ==================== 身份驗證 API ====================

const AuthAPI = {
    /**
     * 登入
     * @param {string} username - 使用者名稱
     * @param {string} password - 密碼
     * @returns {Promise} 包含 token 和使用者資訊
     */
    login: (username, password) => apiPost('/auth/login', { username, password }),

    /**
     * 取得當前使用者資訊
     * @returns {Promise} 使用者資訊
     */
    getCurrentUser: () => apiGet('/auth/me'),

    /**
     * 修改密碼
     * @param {string} oldPassword - 舊密碼
     * @param {string} newPassword - 新密碼
     * @returns {Promise} 回應訊息
     */
    changePassword: (oldPassword, newPassword) =>
        apiPut('/auth/change-password', { old_password: oldPassword, new_password: newPassword })
};

// ==================== 人員管理 API ====================

const PersonnelAPI = {
    /**
     * 取得人員列表
     * @param {object} params - 查詢參數
     * @returns {Promise} 人員列表
     */
    getAll: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiGet(`/personnel?${query}`);
    },

    /**
     * 取得單一人員
     * @param {number} id - 人員 ID
     * @returns {Promise} 人員詳細資訊
     */
    getById: (id) => apiGet(`/personnel/${id}`),

    /**
     * 新增人員
     * @param {object} data - 人員資料
     * @returns {Promise} 回應訊息
     */
    create: (data) => apiPost('/personnel', data),

    /**
     * 更新人員
     * @param {number} id - 人員 ID
     * @param {object} data - 人員資料
     * @returns {Promise} 回應訊息
     */
    update: (id, data) => apiPut(`/personnel/${id}`, data),

    /**
     * 刪除人員
     * @param {number} id - 人員 ID
     * @returns {Promise} 回應訊息
     */
    delete: (id) => apiDelete(`/personnel/${id}`)
};

// ==================== 門禁點管理 API ====================

const AccessPointAPI = {
    /**
     * 取得門禁點列表
     * @param {object} params - 查詢參數
     * @returns {Promise} 門禁點列表
     */
    getAll: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiGet(`/access-points?${query}`);
    },

    /**
     * 取得單一門禁點
     * @param {number} id - 門禁點 ID
     * @returns {Promise} 門禁點詳細資訊
     */
    getById: (id) => apiGet(`/access-points/${id}`),

    /**
     * 新增門禁點
     * @param {object} data - 門禁點資料
     * @returns {Promise} 回應訊息
     */
    create: (data) => apiPost('/access-points', data),

    /**
     * 更新門禁點
     * @param {number} id - 門禁點 ID
     * @param {object} data - 門禁點資料
     * @returns {Promise} 回應訊息
     */
    update: (id, data) => apiPut(`/access-points/${id}`, data),

    /**
     * 刪除門禁點
     * @param {number} id - 門禁點 ID
     * @returns {Promise} 回應訊息
     */
    delete: (id) => apiDelete(`/access-points/${id}`)
};

// ==================== 權限管理 API ====================

const PermissionAPI = {
    /**
     * 取得權限列表
     * @param {object} params - 查詢參數
     * @returns {Promise} 權限列表
     */
    getAll: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiGet(`/permissions?${query}`);
    },

    /**
     * 授予權限
     * @param {object} data - 權限資料
     * @returns {Promise} 回應訊息
     */
    grant: (data) => apiPost('/permissions', data),

    /**
     * 批次授予權限
     * @param {object} data - 權限資料
     * @returns {Promise} 回應訊息
     */
    batchGrant: (data) => apiPost('/permissions/batch', data),

    /**
     * 撤銷權限
     * @param {number} id - 權限 ID
     * @returns {Promise} 回應訊息
     */
    revoke: (id) => apiDelete(`/permissions/${id}`)
};

// ==================== 門禁訪問 API ====================

const AccessAPI = {
    /**
     * 驗證門禁權限
     * @param {string} cardNumber - 卡號
     * @param {number} accessPointId - 門禁點 ID
     * @returns {Promise} 驗證結果
     */
    verify: (cardNumber, accessPointId) =>
        apiPost('/access/verify', { card_number: cardNumber, access_point_id: accessPointId }),

    /**
     * 取得訪問記錄
     * @param {object} params - 查詢參數
     * @returns {Promise} 訪問記錄列表
     */
    getLogs: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiGet(`/access/logs?${query}`);
    },

    /**
     * 取得統計資訊
     * @returns {Promise} 統計資訊
     */
    getStatistics: () => apiGet('/access/statistics')
};
