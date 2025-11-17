package com.smartaccess.model.mysql;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * MySQL - users 表
 * 系統用戶實體（員工/管理員）
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class User {

    private Long id;

    private String username;

    private String email;

    private String passwordHash;

    private String phone;

    private String fullName;

    private Boolean enabled;

    private Boolean accountNonLocked;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private String createdBy;

    private String updatedBy;

    // 關聯資料（非資料庫欄位）
    private List<Role> roles;

    private List<Permission> permissions;
}
