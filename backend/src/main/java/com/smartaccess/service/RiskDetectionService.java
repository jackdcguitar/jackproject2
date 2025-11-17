package com.smartaccess.service;

import com.smartaccess.dto.LoginRequest;
import com.smartaccess.dto.RiskAssessment;
import com.smartaccess.dto.RiskAssessment.RiskLevel;
import com.smartaccess.model.mongodb.RiskRecord;
import com.smartaccess.model.mongodb.RiskRecord.RiskSeverity;
import com.smartaccess.model.mongodb.RiskRecord.RiskType;
import com.smartaccess.model.mysql.User;
import com.smartaccess.repository.RiskRecordRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * 風險偵測服務
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RiskDetectionService {

    private final RiskRecordRepository riskRecordRepository;
    private final RedisTemplate<String, Object> redisTemplate;

    private static final String LOGIN_ATTEMPT_PREFIX = "login:attempt:";
    private static final String BLACKLIST_IP_PREFIX = "blacklist:ip:";
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int FAILED_ATTEMPT_WINDOW_MINUTES = 15;

    /**
     * 偵測登入風險
     */
    public RiskAssessment detectRisk(User user, LoginRequest request) {
        log.info("開始風險偵測: userId={}, ip={}", user.getId(), request.getIpAddress());

        int riskScore = 0;
        StringBuilder reason = new StringBuilder();
        Map<String, Object> details = new HashMap<>();

        // 1. 檢查 IP 黑名單
        if (isBlacklistedIp(request.getIpAddress())) {
            riskScore += 50;
            reason.append("IP 地址在黑名單中; ");
            details.put("blacklistedIp", true);

            // 記錄風險
            recordRisk(user.getId(), RiskType.BLACKLISTED_IP, Map.of(
                    "ipAddress", request.getIpAddress()
            ));
        }

        // 2. 檢查失敗登入次數
        int failedAttempts = getFailedLoginAttempts(user.getId());
        if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
            riskScore += 40;
            reason.append(String.format("近期登入失敗 %d 次; ", failedAttempts));
            details.put("failedAttempts", failedAttempts);

            // 記錄風險
            recordRisk(user.getId(), RiskType.MULTIPLE_FAILED_ATTEMPTS, Map.of(
                    "attempts", failedAttempts,
                    "ipAddress", request.getIpAddress()
            ));
        } else if (failedAttempts >= 3) {
            riskScore += 20;
            reason.append(String.format("近期登入失敗 %d 次; ", failedAttempts));
            details.put("failedAttempts", failedAttempts);
        }

        // 3. 檢查地理位置異常（如果有位置資訊）
        if (request.getLatitude() != null && request.getLongitude() != null) {
            boolean locationMismatch = checkLocationMismatch(user.getId(), request);
            if (locationMismatch) {
                riskScore += 30;
                reason.append("登入地點異常; ");
                details.put("locationMismatch", true);

                // 記錄風險
                recordRisk(user.getId(), RiskType.LOCATION_MISMATCH, Map.of(
                        "latitude", request.getLatitude(),
                        "longitude", request.getLongitude(),
                        "ipAddress", request.getIpAddress()
                ));
            }
        }

        // 4. 檢查設備指紋異常
        if (request.getDeviceId() != null && !isKnownDevice(user.getId(), request.getDeviceId())) {
            riskScore += 15;
            reason.append("未知設備登入; ");
            details.put("unknownDevice", true);
        }

        // 5. 檢查登入時間異常（如深夜登入）
        if (isUnusualLoginTime()) {
            riskScore += 10;
            reason.append("非常規時間登入; ");
            details.put("unusualTime", true);
        }

        // 6. 判斷風險等級和是否需要 MFA
        RiskLevel riskLevel = calculateRiskLevel(riskScore);
        boolean requireMfa = riskScore >= 30; // 風險分數 >= 30 需要 MFA

        // 7. 記錄可疑登入
        if (riskScore >= 50) {
            recordRisk(user.getId(), RiskType.SUSPICIOUS_LOGIN, Map.of(
                    "riskScore", riskScore,
                    "ipAddress", request.getIpAddress(),
                    "userAgent", request.getUserAgent() != null ? request.getUserAgent() : "unknown"
            ));
        }

        log.info("風險偵測完成: userId={}, riskScore={}, riskLevel={}, requireMfa={}",
                user.getId(), riskScore, riskLevel, requireMfa);

        return RiskAssessment.builder()
                .riskLevel(riskLevel)
                .riskScore(riskScore)
                .requireMfa(requireMfa)
                .reason(reason.toString())
                .details(details)
                .build();
    }

    /**
     * 記錄風險事件
     */
    public void recordRisk(Long userId, RiskType riskType, Map<String, Object> details) {
        log.info("記錄風險事件: userId={}, type={}", userId, riskType);

        RiskSeverity severity = calculateRiskSeverity(riskType);

        RiskRecord record = RiskRecord.builder()
                .userId(userId)
                .riskType(riskType)
                .ipAddress(details.get("ipAddress") != null ? details.get("ipAddress").toString() : null)
                .severity(severity)
                .details(details)
                .detectedAt(LocalDateTime.now())
                .resolved(false)
                .build();

        riskRecordRepository.save(record);
    }

    /**
     * 記錄失敗登入嘗試
     */
    public void recordFailedLoginAttempt(Long userId) {
        String key = LOGIN_ATTEMPT_PREFIX + userId;
        redisTemplate.opsForValue().increment(key);
        redisTemplate.expire(key, FAILED_ATTEMPT_WINDOW_MINUTES, TimeUnit.MINUTES);
    }

    /**
     * 清除失敗登入記錄
     */
    public void clearFailedLoginAttempts(Long userId) {
        String key = LOGIN_ATTEMPT_PREFIX + userId;
        redisTemplate.delete(key);
    }

    /**
     * 獲取失敗登入次數
     */
    private int getFailedLoginAttempts(Long userId) {
        String key = LOGIN_ATTEMPT_PREFIX + userId;
        Object attempts = redisTemplate.opsForValue().get(key);
        return attempts != null ? Integer.parseInt(attempts.toString()) : 0;
    }

    /**
     * 檢查 IP 是否在黑名單
     */
    private boolean isBlacklistedIp(String ipAddress) {
        if (ipAddress == null) return false;
        String key = BLACKLIST_IP_PREFIX + ipAddress;
        return Boolean.TRUE.equals(redisTemplate.hasKey(key));
    }

    /**
     * 檢查地理位置異常
     */
    private boolean checkLocationMismatch(Long userId, LoginRequest request) {
        // 簡化實現：檢查與上次登入位置的距離
        // 實際應用中可以使用更複雜的地理位置分析
        String lastLocationKey = "user:last:location:" + userId;
        Object lastLocation = redisTemplate.opsForValue().get(lastLocationKey);

        if (lastLocation != null) {
            // 解析上次位置並計算距離
            // 這裡簡化處理，實際應該計算經緯度距離
            return false; // 暫時返回 false
        }

        // 保存當前位置
        String currentLocation = String.format("%f,%f", request.getLatitude(), request.getLongitude());
        redisTemplate.opsForValue().set(lastLocationKey, currentLocation, 30, TimeUnit.DAYS);

        return false;
    }

    /**
     * 檢查是否為已知設備
     */
    private boolean isKnownDevice(Long userId, String deviceId) {
        String key = "user:devices:" + userId;
        return Boolean.TRUE.equals(redisTemplate.opsForSet().isMember(key, deviceId));
    }

    /**
     * 檢查是否為異常登入時間
     */
    private boolean isUnusualLoginTime() {
        int hour = LocalDateTime.now().getHour();
        // 凌晨 0-6 點視為異常時間
        return hour >= 0 && hour < 6;
    }

    /**
     * 計算風險等級
     */
    private RiskLevel calculateRiskLevel(int riskScore) {
        if (riskScore >= 70) {
            return RiskLevel.CRITICAL;
        } else if (riskScore >= 50) {
            return RiskLevel.HIGH;
        } else if (riskScore >= 30) {
            return RiskLevel.MEDIUM;
        } else {
            return RiskLevel.LOW;
        }
    }

    /**
     * 計算風險嚴重程度
     */
    private RiskSeverity calculateRiskSeverity(RiskType riskType) {
        switch (riskType) {
            case BLACKLISTED_IP:
                return RiskSeverity.CRITICAL;
            case MULTIPLE_FAILED_ATTEMPTS:
                return RiskSeverity.HIGH;
            case SUSPICIOUS_LOGIN:
                return RiskSeverity.MEDIUM;
            case LOCATION_MISMATCH:
            case UNUSUAL_ACCESS_PATTERN:
                return RiskSeverity.LOW;
            default:
                return RiskSeverity.LOW;
        }
    }
}
