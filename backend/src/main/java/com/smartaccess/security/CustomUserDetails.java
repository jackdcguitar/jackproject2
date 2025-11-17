package com.smartaccess.security;

import com.smartaccess.model.mysql.Permission;
import com.smartaccess.model.mysql.Role;
import com.smartaccess.model.mysql.User;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 自定義 UserDetails 實作
 * 包裝 User 實體並提供 Spring Security 所需的認證資訊
 */
@Getter
public class CustomUserDetails implements UserDetails {

    private final User user;

    public CustomUserDetails(User user) {
        this.user = user;
    }

    /**
     * 獲取用戶權限
     * 包含：角色（ROLE_ 前綴）+ 權限（permissionCode）
     */
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        List<GrantedAuthority> authorities = new ArrayList<>();

        // 添加角色權限（加上 ROLE_ 前綴）
        if (user.getRoles() != null) {
            List<GrantedAuthority> roleAuthorities = user.getRoles().stream()
                    .map(role -> new SimpleGrantedAuthority("ROLE_" + role.getRoleName()))
                    .collect(Collectors.toList());
            authorities.addAll(roleAuthorities);

            // 從角色中獲取權限
            user.getRoles().forEach(role -> {
                if (role.getPermissions() != null) {
                    List<GrantedAuthority> rolePermissions = role.getPermissions().stream()
                            .map(permission -> new SimpleGrantedAuthority(permission.getPermissionCode()))
                            .collect(Collectors.toList());
                    authorities.addAll(rolePermissions);
                }
            });
        }

        // 添加直接賦予用戶的權限
        if (user.getPermissions() != null) {
            List<GrantedAuthority> userPermissions = user.getPermissions().stream()
                    .map(permission -> new SimpleGrantedAuthority(permission.getPermissionCode()))
                    .collect(Collectors.toList());
            authorities.addAll(userPermissions);
        }

        return authorities;
    }

    @Override
    public String getPassword() {
        return user.getPasswordHash();
    }

    @Override
    public String getUsername() {
        return user.getUsername();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true; // 不實作帳號過期邏輯
    }

    @Override
    public boolean isAccountNonLocked() {
        return user.getAccountNonLocked() != null && user.getAccountNonLocked();
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true; // 不實作密碼過期邏輯
    }

    @Override
    public boolean isEnabled() {
        return user.getEnabled() != null && user.getEnabled();
    }

    /**
     * 獲取用戶 ID
     */
    public Long getId() {
        return user.getId();
    }

    /**
     * 獲取用戶郵箱
     */
    public String getEmail() {
        return user.getEmail();
    }

    /**
     * 獲取用戶全名
     */
    public String getFullName() {
        return user.getFullName();
    }
}
