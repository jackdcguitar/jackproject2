package com.smartaccess.security;

import com.smartaccess.mapper.UserMapper;
import com.smartaccess.model.mysql.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * 自定義 UserDetailsService 實作
 * 從 MySQL 資料庫載入用戶資訊（使用 MyBatis UserMapper）
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserMapper userMapper;

    /**
     * 根據用戶名載入用戶資訊
     * 包含用戶的角色和權限
     *
     * @param username 用戶名
     * @return UserDetails 包含用戶資訊和權限
     * @throws UsernameNotFoundException 用戶不存在時拋出
     */
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        log.debug("Loading user by username: {}", username);

        // 從資料庫查詢用戶（包含 roles 和 permissions）
        User user = userMapper.selectByUsername(username);

        if (user == null) {
            log.warn("User not found: {}", username);
            throw new UsernameNotFoundException("用戶不存在: " + username);
        }

        // 檢查帳號是否啟用
        if (user.getEnabled() == null || !user.getEnabled()) {
            log.warn("User account is disabled: {}", username);
            throw new UsernameNotFoundException("用戶帳號已停用: " + username);
        }

        // 檢查帳號是否被鎖定
        if (user.getAccountNonLocked() == null || !user.getAccountNonLocked()) {
            log.warn("User account is locked: {}", username);
            // 注意：這裡仍使用 UsernameNotFoundException 來避免洩露帳號狀態
            // 實際的鎖定狀態檢查應在 CustomUserDetails 中處理
        }

        log.debug("User loaded successfully: {} with {} roles and {} permissions",
                username,
                user.getRoles() != null ? user.getRoles().size() : 0,
                user.getPermissions() != null ? user.getPermissions().size() : 0);

        return new CustomUserDetails(user);
    }

    /**
     * 根據用戶 ID 載入用戶資訊
     * 用於 JWT token 驗證後重新載入用戶資訊
     *
     * @param userId 用戶 ID
     * @return UserDetails 包含用戶資訊和權限
     * @throws UsernameNotFoundException 用戶不存在時拋出
     */
    public UserDetails loadUserById(Long userId) throws UsernameNotFoundException {
        log.debug("Loading user by ID: {}", userId);

        User user = userMapper.selectById(userId);

        if (user == null) {
            log.warn("User not found with ID: {}", userId);
            throw new UsernameNotFoundException("用戶不存在: " + userId);
        }

        // 檢查帳號是否啟用
        if (user.getEnabled() == null || !user.getEnabled()) {
            log.warn("User account is disabled (ID: {})", userId);
            throw new UsernameNotFoundException("用戶帳號已停用: " + userId);
        }

        log.debug("User loaded successfully by ID: {} (username: {})", userId, user.getUsername());

        return new CustomUserDetails(user);
    }
}
