package com.smartaccess.service;

import com.smartaccess.dto.*;
import com.smartaccess.mapper.RefreshTokenMapper;
import com.smartaccess.mapper.UserMapper;
import com.smartaccess.model.mysql.RefreshToken;
import com.smartaccess.model.mysql.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.Key;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * 認證服務
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserMapper userMapper;
    private final RefreshTokenMapper refreshTokenMapper;
    private final PasswordEncoder passwordEncoder;
    private final RedisTemplate<String, Object> redisTemplate;
    private final RiskDetectionService riskDetectionService;
    private final MfaService mfaService;

    @Value("${jwt.secret:your-secret-key-must-be-at-least-256-bits-long-for-hs256}")
    private String jwtSecret;

    @Value("${jwt.access-token-expiration:3600000}") // 1小時
    private Long accessTokenExpiration;

    @Value("${jwt.refresh-token-expiration:2592000000}") // 30天
    private Long refreshTokenExpiration;

    private static final String MFA_TOKEN_PREFIX = "mfa:token:";

    /**
     * 用戶登入
     */
    @Transactional
    public LoginResponse login(LoginRequest request) {
        log.info("用戶登入請求: {}", request.getUsername());

        // 1. 查詢用戶
        User user = userMapper.findByUsername(request.getUsername());
        if (user == null) {
            throw new RuntimeException("用戶名或密碼錯誤");
        }

        // 2. 驗證密碼
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new RuntimeException("用戶名或密碼錯誤");
        }

        // 3. 檢查帳戶狀態
        if (!user.getEnabled()) {
            throw new RuntimeException("帳戶已被停用");
        }
        if (!user.getAccountNonLocked()) {
            throw new RuntimeException("帳戶已被鎖定");
        }

        // 4. 風險偵測
        RiskAssessment riskAssessment = riskDetectionService.detectRisk(user, request);

        // 5. 判斷是否需要 MFA
        if (riskAssessment.getRequireMfa()) {
            log.info("檢測到風險登入，要求 MFA 驗證: userId={}", user.getId());

            // 生成 MFA 驗證碼並發送
            String mfaCode = mfaService.generateCode(user.getId());
            mfaService.sendEmailCode(user.getEmail(), mfaCode);

            // 生成臨時 MFA token
            String mfaToken = generateMfaToken(user.getId());

            return LoginResponse.builder()
                    .requireMfa(true)
                    .mfaToken(mfaToken)
                    .build();
        }

        // 6. 生成 Token
        return generateTokenResponse(user);
    }

    /**
     * 刷新 Token
     */
    @Transactional
    public TokenResponse refreshToken(String refreshTokenStr) {
        log.info("刷新 Token 請求");

        // 1. 查詢 Refresh Token
        RefreshToken refreshToken = refreshTokenMapper.findByToken(refreshTokenStr);
        if (refreshToken == null) {
            throw new RuntimeException("無效的 Refresh Token");
        }

        // 2. 驗證 Token 是否過期
        if (refreshToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Refresh Token 已過期");
        }

        // 3. 驗證 Token 是否被撤銷
        if (refreshToken.getRevoked()) {
            throw new RuntimeException("Refresh Token 已被撤銷");
        }

        // 4. 查詢用戶
        User user = userMapper.findById(refreshToken.getUserId());
        if (user == null || !user.getEnabled()) {
            throw new RuntimeException("用戶不存在或已被停用");
        }

        // 5. 生成新的 Access Token
        String newAccessToken = generateAccessToken(user);

        // 6. 更新 Refresh Token 使用時間
        refreshToken.setLastUsedAt(LocalDateTime.now());
        refreshTokenMapper.update(refreshToken);

        return TokenResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(refreshTokenStr)
                .tokenType("Bearer")
                .expiresIn(accessTokenExpiration / 1000)
                .build();
    }

    /**
     * 用戶登出
     */
    @Transactional
    public void logout(String token) {
        log.info("用戶登出請求");

        try {
            // 1. 解析 Token 獲取用戶 ID
            Claims claims = parseToken(token);
            Long userId = Long.parseLong(claims.getSubject());

            // 2. 將 Token 加入黑名單（Redis）
            String blacklistKey = "token:blacklist:" + token;
            redisTemplate.opsForValue().set(
                    blacklistKey,
                    "true",
                    accessTokenExpiration,
                    TimeUnit.MILLISECONDS
            );

            // 3. 撤銷所有 Refresh Token
            refreshTokenMapper.revokeAllByUserId(userId);

            log.info("用戶登出成功: userId={}", userId);
        } catch (Exception e) {
            log.error("登出失敗", e);
            throw new RuntimeException("登出失敗");
        }
    }

    /**
     * MFA 驗證
     */
    @Transactional
    public TokenResponse verifyMfa(MfaRequest request) {
        log.info("MFA 驗證請求");

        // 1. 驗證 MFA Token
        Long userId = verifyMfaToken(request.getMfaToken());
        if (userId == null) {
            throw new RuntimeException("無效的 MFA Token");
        }

        // 2. 驗證 MFA 驗證碼
        boolean valid = mfaService.verifyCode(userId, request.getCode());
        if (!valid) {
            throw new RuntimeException("驗證碼錯誤");
        }

        // 3. 查詢用戶
        User user = userMapper.findById(userId);
        if (user == null || !user.getEnabled()) {
            throw new RuntimeException("用戶不存在或已被停用");
        }

        // 4. 刪除 MFA Token
        String mfaTokenKey = MFA_TOKEN_PREFIX + request.getMfaToken();
        redisTemplate.delete(mfaTokenKey);

        // 5. 生成正式 Token
        LoginResponse loginResponse = generateTokenResponse(user);

        return TokenResponse.builder()
                .accessToken(loginResponse.getAccessToken())
                .refreshToken(loginResponse.getRefreshToken())
                .tokenType(loginResponse.getTokenType())
                .expiresIn(loginResponse.getExpiresIn())
                .build();
    }

    /**
     * 生成 Token 響應
     */
    private LoginResponse generateTokenResponse(User user) {
        // 生成 Access Token
        String accessToken = generateAccessToken(user);

        // 生成 Refresh Token
        String refreshTokenStr = UUID.randomUUID().toString();
        RefreshToken refreshToken = RefreshToken.builder()
                .token(refreshTokenStr)
                .userId(user.getId())
                .expiresAt(LocalDateTime.now().plusSeconds(refreshTokenExpiration / 1000))
                .createdAt(LocalDateTime.now())
                .revoked(false)
                .build();
        refreshTokenMapper.insert(refreshToken);

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshTokenStr)
                .tokenType("Bearer")
                .expiresIn(accessTokenExpiration / 1000)
                .requireMfa(false)
                .userInfo(LoginResponse.UserInfo.builder()
                        .id(user.getId())
                        .username(user.getUsername())
                        .email(user.getEmail())
                        .fullName(user.getFullName())
                        .build())
                .build();
    }

    /**
     * 生成 Access Token
     */
    private String generateAccessToken(User user) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + accessTokenExpiration);

        Key key = Keys.hmacShaKeyFor(jwtSecret.getBytes());

        return Jwts.builder()
                .setSubject(String.valueOf(user.getId()))
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .claim("username", user.getUsername())
                .claim("email", user.getEmail())
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    /**
     * 生成 MFA Token
     */
    private String generateMfaToken(Long userId) {
        String mfaToken = UUID.randomUUID().toString();
        String key = MFA_TOKEN_PREFIX + mfaToken;

        // 存入 Redis，有效期 5 分鐘
        redisTemplate.opsForValue().set(key, userId, 5, TimeUnit.MINUTES);

        return mfaToken;
    }

    /**
     * 驗證 MFA Token
     */
    private Long verifyMfaToken(String mfaToken) {
        String key = MFA_TOKEN_PREFIX + mfaToken;
        Object userId = redisTemplate.opsForValue().get(key);
        return userId != null ? Long.parseLong(userId.toString()) : null;
    }

    /**
     * 解析 Token
     */
    private Claims parseToken(String token) {
        Key key = Keys.hmacShaKeyFor(jwtSecret.getBytes());
        return Jwts.parserBuilder()
                .setSigningKey(key)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}
