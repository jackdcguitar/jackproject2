package com.smartaccess.model.mongodb;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * MongoDB - risk_records 集合
 * 風險紀錄文件
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "risk_records")
public class RiskRecord {

    @Id
    private String id;

    @Indexed
    private Long userId; // 關聯 MySQL users.id

    @Indexed
    private RiskType riskType;

    private String ipAddress;

    private String location;

    private String deviceFingerprint;

    @Indexed
    private RiskSeverity severity;

    private Map<String, Object> details;

    @Indexed
    private LocalDateTime detectedAt;

    @Indexed
    private Boolean resolved;

    private String resolvedBy;

    private LocalDateTime resolvedAt;

    /**
     * 風險類型枚舉
     */
    public enum RiskType {
        SUSPICIOUS_LOGIN,           // 可疑登入
        MULTIPLE_FAILED_ATTEMPTS,   // 多次失敗登入
        UNUSUAL_ACCESS_PATTERN,     // 異常通行模式
        BLACKLISTED_IP,             // 黑名單IP
        LOCATION_MISMATCH           // 地點不符
    }

    /**
     * 嚴重程度枚舉
     */
    public enum RiskSeverity {
        LOW,        // 低
        MEDIUM,     // 中
        HIGH,       // 高
        CRITICAL    // 嚴重
    }
}
