package com.smartaccess.model.mysql;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * MySQL - refresh_tokens 表
 * JWT Refresh Token 儲存
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefreshToken {

    private Long id;

    private Long userId;

    private String token;

    private LocalDateTime expiresAt;

    private LocalDateTime createdAt;

    private Boolean revoked;
}
