package com.smartaccess.security;

import com.smartaccess.model.mysql.User;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

/**
 * JWT Provider - JWT Token 生成與驗證
 * 使用 jjwt 0.12.x 版本
 */
@Slf4j
@Component
public class JwtProvider {

    private final SecretKey secretKey;
    private final long accessTokenExpiration;
    private final long refreshTokenExpiration;
    private final String issuer;

    public JwtProvider(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-token-expiration}") long accessTokenExpiration,
            @Value("${app.jwt.refresh-token-expiration}") long refreshTokenExpiration,
            @Value("${app.jwt.issuer}") String issuer) {

        // 使用 HMAC-SHA 算法生成密鑰
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessTokenExpiration = accessTokenExpiration;
        this.refreshTokenExpiration = refreshTokenExpiration;
        this.issuer = issuer;

        log.info("JWT Provider initialized with issuer: {}, access token expiration: {}ms, refresh token expiration: {}ms",
                issuer, accessTokenExpiration, refreshTokenExpiration);
    }

    /**
     * 生成 Access Token
     *
     * @param user 用戶實體
     * @return JWT Access Token
     */
    public String generateAccessToken(User user) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + accessTokenExpiration);

        Map<String, Object> claims = new HashMap<>();
        claims.put("userId", user.getId());
        claims.put("username", user.getUsername());
        claims.put("email", user.getEmail());
        claims.put("type", "access");

        String token = Jwts.builder()
                .claims(claims)
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiration(expiryDate)
                .issuer(issuer)
                .signWith(secretKey, Jwts.SIG.HS256)
                .compact();

        log.debug("Generated access token for user: {} (ID: {})", user.getUsername(), user.getId());
        return token;
    }

    /**
     * 生成 Refresh Token
     *
     * @param user 用戶實體
     * @return JWT Refresh Token
     */
    public String generateRefreshToken(User user) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + refreshTokenExpiration);

        Map<String, Object> claims = new HashMap<>();
        claims.put("userId", user.getId());
        claims.put("username", user.getUsername());
        claims.put("type", "refresh");

        String token = Jwts.builder()
                .claims(claims)
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiration(expiryDate)
                .issuer(issuer)
                .signWith(secretKey, Jwts.SIG.HS256)
                .compact();

        log.debug("Generated refresh token for user: {} (ID: {})", user.getUsername(), user.getId());
        return token;
    }

    /**
     * 驗證 Token 是否有效
     *
     * @param token JWT Token
     * @return true 如果 token 有效，否則 false
     */
    public boolean validateToken(String token) {
        try {
            Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token);
            return true;
        } catch (SignatureException ex) {
            log.error("Invalid JWT signature: {}", ex.getMessage());
        } catch (MalformedJwtException ex) {
            log.error("Invalid JWT token: {}", ex.getMessage());
        } catch (ExpiredJwtException ex) {
            log.error("Expired JWT token: {}", ex.getMessage());
        } catch (UnsupportedJwtException ex) {
            log.error("Unsupported JWT token: {}", ex.getMessage());
        } catch (IllegalArgumentException ex) {
            log.error("JWT claims string is empty: {}", ex.getMessage());
        }
        return false;
    }

    /**
     * 從 Token 中獲取用戶 ID
     *
     * @param token JWT Token
     * @return 用戶 ID
     */
    public Long getUserIdFromToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            Object userId = claims.get("userId");

            if (userId instanceof Integer) {
                return ((Integer) userId).longValue();
            } else if (userId instanceof Long) {
                return (Long) userId;
            } else if (userId != null) {
                return Long.parseLong(userId.toString());
            }

            // 如果 userId 不存在，嘗試從 subject 獲取
            String subject = claims.getSubject();
            return Long.parseLong(subject);
        } catch (Exception ex) {
            log.error("Error extracting user ID from token: {}", ex.getMessage());
            throw new IllegalArgumentException("Invalid token", ex);
        }
    }

    /**
     * 從 Token 中獲取用戶名
     *
     * @param token JWT Token
     * @return 用戶名
     */
    public String getUsernameFromToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            return claims.get("username", String.class);
        } catch (Exception ex) {
            log.error("Error extracting username from token: {}", ex.getMessage());
            throw new IllegalArgumentException("Invalid token", ex);
        }
    }

    /**
     * 從 Token 中獲取過期時間
     *
     * @param token JWT Token
     * @return 過期時間
     */
    public Date getExpirationFromToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            return claims.getExpiration();
        } catch (Exception ex) {
            log.error("Error extracting expiration from token: {}", ex.getMessage());
            throw new IllegalArgumentException("Invalid token", ex);
        }
    }

    /**
     * 從 Token 中獲取簽發時間
     *
     * @param token JWT Token
     * @return 簽發時間
     */
    public Date getIssuedAtFromToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            return claims.getIssuedAt();
        } catch (Exception ex) {
            log.error("Error extracting issued at from token: {}", ex.getMessage());
            throw new IllegalArgumentException("Invalid token", ex);
        }
    }

    /**
     * 檢查 Token 是否過期
     *
     * @param token JWT Token
     * @return true 如果 token 已過期，否則 false
     */
    public boolean isTokenExpired(String token) {
        try {
            Date expiration = getExpirationFromToken(token);
            return expiration.before(new Date());
        } catch (Exception ex) {
            log.error("Error checking token expiration: {}", ex.getMessage());
            return true;
        }
    }

    /**
     * 獲取 Token 類型（access 或 refresh）
     *
     * @param token JWT Token
     * @return Token 類型
     */
    public String getTokenType(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            return claims.get("type", String.class);
        } catch (Exception ex) {
            log.error("Error extracting token type: {}", ex.getMessage());
            throw new IllegalArgumentException("Invalid token", ex);
        }
    }
}
