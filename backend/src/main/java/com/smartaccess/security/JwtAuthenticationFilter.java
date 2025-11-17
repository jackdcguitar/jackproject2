package com.smartaccess.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * JWT 認證過濾器
 * 從 HTTP Request Header 中提取 Bearer Token，驗證並設定 Spring Security Context
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String AUTHORIZATION_HEADER = "Authorization";
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtProvider jwtProvider;
    private final CustomUserDetailsService userDetailsService;

    /**
     * 過濾器核心邏輯
     * 1. 從 request header 提取 Bearer token
     * 2. 驗證 token 有效性
     * 3. 載入用戶資訊並設定 SecurityContext
     */
    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {

        try {
            // 從 request header 提取 JWT token
            String jwt = extractJwtFromRequest(request);

            if (StringUtils.hasText(jwt)) {
                // 驗證 token
                if (jwtProvider.validateToken(jwt)) {
                    // 從 token 中提取用戶 ID
                    Long userId = jwtProvider.getUserIdFromToken(jwt);

                    // 載入用戶詳細資訊（包含 roles 和 permissions）
                    UserDetails userDetails = userDetailsService.loadUserById(userId);

                    // 創建 Authentication 物件
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities()
                            );

                    // 設定額外的認證詳情（如 IP 地址等）
                    authentication.setDetails(
                            new WebAuthenticationDetailsSource().buildDetails(request)
                    );

                    // 設定 Spring Security Context
                    SecurityContextHolder.getContext().setAuthentication(authentication);

                    log.debug("JWT authentication successful for user ID: {} (username: {})",
                            userId, userDetails.getUsername());
                } else {
                    log.warn("Invalid JWT token received from: {}", request.getRemoteAddr());
                }
            }
        } catch (Exception ex) {
            log.error("Could not set user authentication in security context", ex);
            // 不拋出異常，讓請求繼續，由後續的安全配置處理未認證的請求
        }

        // 繼續過濾鏈
        filterChain.doFilter(request, response);
    }

    /**
     * 從 HTTP Request Header 中提取 JWT Token
     *
     * @param request HTTP Request
     * @return JWT Token，如果不存在則返回 null
     */
    private String extractJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader(AUTHORIZATION_HEADER);

        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith(BEARER_PREFIX)) {
            String token = bearerToken.substring(BEARER_PREFIX.length());
            log.debug("Extracted JWT token from Authorization header");
            return token;
        }

        log.trace("No JWT token found in request headers");
        return null;
    }

    /**
     * 可選：跳過某些路徑的 JWT 驗證
     * 例如：公開的 API 端點（登入、註冊等）
     *
     * @param request HTTP Request
     * @return true 表示跳過此過濾器，false 表示執行過濾器
     */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();

        // 跳過認證相關的端點
        return path.startsWith("/api/auth/login") ||
               path.startsWith("/api/auth/register") ||
               path.startsWith("/api/auth/refresh") ||
               path.startsWith("/api/public/") ||
               path.startsWith("/actuator/health") ||
               path.startsWith("/actuator/info");
    }
}
