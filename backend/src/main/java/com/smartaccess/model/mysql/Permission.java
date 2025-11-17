package com.smartaccess.model.mysql;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * MySQL - permissions 表
 * 系統權限實體
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Permission {

    private Long id;

    private String permissionCode;

    private String resource;

    private String action;

    private String description;

    private LocalDateTime createdAt;
}
