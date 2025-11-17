-- ===================================
-- Smart Access Control System
-- MySQL 初始化腳本
-- ===================================

CREATE DATABASE IF NOT EXISTS smart_access
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

USE smart_access;

-- ===================================
-- 1. users 表（用戶）
-- ===================================
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    full_name VARCHAR(100) NOT NULL,
    enabled BOOLEAN DEFAULT TRUE,
    account_non_locked BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by VARCHAR(50),
    updated_by VARCHAR(50),
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_enabled (enabled)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===================================
-- 2. roles 表（角色）
-- ===================================
CREATE TABLE IF NOT EXISTS roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_role_name (role_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===================================
-- 3. permissions 表（權限）
-- ===================================
CREATE TABLE IF NOT EXISTS permissions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    permission_code VARCHAR(100) NOT NULL UNIQUE,
    resource VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    description VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_permission_code (permission_code),
    INDEX idx_resource_action (resource, action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===================================
-- 4. user_roles 表（用戶角色關聯）
-- ===================================
CREATE TABLE IF NOT EXISTS user_roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    UNIQUE KEY uk_user_role (user_id, role_id),
    INDEX idx_user_id (user_id),
    INDEX idx_role_id (role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===================================
-- 5. role_permissions 表（角色權限關聯）
-- ===================================
CREATE TABLE IF NOT EXISTS role_permissions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_id BIGINT NOT NULL,
    permission_id BIGINT NOT NULL,
    assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
    UNIQUE KEY uk_role_permission (role_id, permission_id),
    INDEX idx_role_id (role_id),
    INDEX idx_permission_id (permission_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===================================
-- 6. audit_user_actions 表（審計日誌）
-- ===================================
CREATE TABLE IF NOT EXISTS audit_user_actions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    action_type VARCHAR(50) NOT NULL,
    resource VARCHAR(100),
    ip_address VARCHAR(45),
    details TEXT,
    action_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_action_time (action_time),
    INDEX idx_action_type (action_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===================================
-- 7. refresh_tokens 表（Refresh Token）
-- ===================================
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    revoked BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_user_id (user_id),
    INDEX idx_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===================================
-- 初始化角色資料
-- ===================================
INSERT INTO roles (role_name, description) VALUES
('ADMIN', '系統管理員，擁有所有權限'),
('SECURITY', '保全人員，可查看門禁記錄'),
('VISITOR_MANAGER', '訪客管理員，可審核訪客申請'),
('EMPLOYEE', '一般員工，可發起訪客申請')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- ===================================
-- 初始化權限資料
-- ===================================
INSERT INTO permissions (permission_code, resource, action, description) VALUES
-- 用戶管理權限
('user:read', 'user', 'read', '查看用戶'),
('user:create', 'user', 'create', '建立用戶'),
('user:update', 'user', 'update', '更新用戶'),
('user:delete', 'user', 'delete', '刪除用戶'),

-- 角色管理權限
('role:read', 'role', 'read', '查看角色'),
('role:create', 'role', 'create', '建立角色'),
('role:update', 'role', 'update', '更新角色'),
('role:delete', 'role', 'delete', '刪除角色'),

-- 訪客管理權限
('visitor:apply', 'visitor', 'apply', '發起訪客申請'),
('visitor:read', 'visitor', 'read', '查看訪客申請'),
('visitor:approve', 'visitor', 'approve', '審核訪客申請'),
('visitor:qr', 'visitor', 'qr', '生成訪客 QR Code'),

-- 門禁權限
('access:read', 'access', 'read', '查看門禁記錄'),
('access:verify', 'access', 'verify', '驗證門禁'),

-- 審計權限
('audit:read', 'audit', 'read', '查看審計日誌')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- ===================================
-- 角色權限關聯
-- ===================================

-- ADMIN：所有權限
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name = 'ADMIN'
ON DUPLICATE KEY UPDATE role_id = role_id;

-- SECURITY：門禁記錄、審計日誌
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name = 'SECURITY'
  AND p.permission_code IN ('access:read', 'audit:read')
ON DUPLICATE KEY UPDATE role_id = role_id;

-- VISITOR_MANAGER：訪客管理、門禁記錄
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name = 'VISITOR_MANAGER'
  AND p.permission_code IN ('visitor:read', 'visitor:approve', 'visitor:qr', 'access:read')
ON DUPLICATE KEY UPDATE role_id = role_id;

-- EMPLOYEE：發起訪客申請、查看自己的申請
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name = 'EMPLOYEE'
  AND p.permission_code IN ('visitor:apply', 'visitor:read')
ON DUPLICATE KEY UPDATE role_id = role_id;

-- ===================================
-- 建立預設管理員帳號
-- 密碼：admin123（已用 BCrypt 加密）
-- ===================================
INSERT INTO users (username, email, password_hash, phone, full_name, enabled, account_non_locked, created_by)
VALUES (
    'admin',
    'admin@smartaccess.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', -- admin123
    '0912345678',
    '系統管理員',
    TRUE,
    TRUE,
    'SYSTEM'
)
ON DUPLICATE KEY UPDATE username = username;

-- 賦予管理員角色
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.username = 'admin' AND r.role_name = 'ADMIN'
ON DUPLICATE KEY UPDATE user_id = user_id;

-- ===================================
-- 建立測試用戶
-- ===================================

-- 保全人員（密碼：security123）
INSERT INTO users (username, email, password_hash, phone, full_name, enabled, account_non_locked, created_by)
VALUES (
    'security',
    'security@smartaccess.com',
    '$2a$10$7Z0TymCvqKnqBqBNUJ3j0eQDsEgPZbvwQcH2l3PQlRqVd8oT6F5mW',
    '0923456789',
    '保全人員',
    TRUE,
    TRUE,
    'SYSTEM'
)
ON DUPLICATE KEY UPDATE username = username;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.username = 'security' AND r.role_name = 'SECURITY'
ON DUPLICATE KEY UPDATE user_id = user_id;

-- 訪客管理員（密碼：manager123）
INSERT INTO users (username, email, password_hash, phone, full_name, enabled, account_non_locked, created_by)
VALUES (
    'manager',
    'manager@smartaccess.com',
    '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36kNLsJXbN1hbA8iUSyMPzy',
    '0934567890',
    '訪客管理員',
    TRUE,
    TRUE,
    'SYSTEM'
)
ON DUPLICATE KEY UPDATE username = username;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.username = 'manager' AND r.role_name = 'VISITOR_MANAGER'
ON DUPLICATE KEY UPDATE user_id = user_id;

-- 一般員工（密碼：employee123）
INSERT INTO users (username, email, password_hash, phone, full_name, enabled, account_non_locked, created_by)
VALUES (
    'employee',
    'employee@smartaccess.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi',
    '0945678901',
    '一般員工',
    TRUE,
    TRUE,
    'SYSTEM'
)
ON DUPLICATE KEY UPDATE username = username;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.username = 'employee' AND r.role_name = 'EMPLOYEE'
ON DUPLICATE KEY UPDATE user_id = user_id;

-- ===================================
-- 完成
-- ===================================
SELECT 'MySQL 資料庫初始化完成！' AS Status;
SELECT CONCAT('預設帳號：admin / 密碼：admin123') AS AdminAccount;
