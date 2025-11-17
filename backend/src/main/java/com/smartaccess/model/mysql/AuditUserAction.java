package com.smartaccess.model.mysql;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * MySQL - audit_user_actions 表
 * 用戶操作審計紀錄
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditUserAction {

    private Long id;

    private Long userId;

    private String actionType;

    private String resource;

    private String ipAddress;

    private String details;

    private LocalDateTime actionTime;
}
