package com.smartaccess.controller;

import com.smartaccess.dto.*;
import com.smartaccess.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;

/**
 * 認證控制器
 */
@Slf4j
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    /**
     * 用戶登入
     *
     * @param request 登入請求
     * @return 登入響應（包含 Token 或 MFA 要求）
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        log.info("登入請求: username={}", request.getUsername());

        try {
            LoginResponse response = authService.login(request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("登入失敗: username={}, error={}", request.getUsername(), e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(LoginResponse.builder()
                            .requireMfa(false)
                            .build());
        }
    }

    /**
     * 刷新 Access Token
     *
     * @param request 包含 refresh token 的請求
     * @return 新的 Token
     */
    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refreshToken(@RequestBody RefreshTokenRequest request) {
        log.info("刷新 Token 請求");

        try {
            TokenResponse response = authService.refreshToken(request.getRefreshToken());
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("刷新 Token 失敗: error={}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    /**
     * 用戶登出
     *
     * @param token Bearer Token
     * @return 登出結果
     */
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse> logout(@RequestHeader("Authorization") String token) {
        log.info("登出請求");

        try {
            // 移除 "Bearer " 前綴
            String actualToken = token.substring(7);
            authService.logout(actualToken);

            return ResponseEntity.ok(ApiResponse.builder()
                    .success(true)
                    .message("登出成功")
                    .build());
        } catch (Exception e) {
            log.error("登出失敗: error={}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.builder()
                            .success(false)
                            .message("登出失敗: " + e.getMessage())
                            .build());
        }
    }

    /**
     * MFA 驗證
     *
     * @param request MFA 驗證請求
     * @return Token 響應
     */
    @PostMapping("/mfa/verify")
    public ResponseEntity<TokenResponse> verifyMfa(@Valid @RequestBody MfaRequest request) {
        log.info("MFA 驗證請求");

        try {
            TokenResponse response = authService.verifyMfa(request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("MFA 驗證失敗: error={}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    /**
     * Refresh Token 請求 DTO
     */
    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class RefreshTokenRequest {
        private String refreshToken;
    }

    /**
     * 通用 API 響應 DTO
     */
    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class ApiResponse {
        private Boolean success;
        private String message;
        private Object data;
    }
}
