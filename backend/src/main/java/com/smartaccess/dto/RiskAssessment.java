package com.smartaccess.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * 風險評估結果 DTO
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RiskAssessment {

    private RiskLevel riskLevel; // 風險等級

    private Integer riskScore; // 風險分數 0-100

    private Boolean requireMfa; // 是否需要 MFA

    private String reason; // 風險原因

    private Map<String, Object> details; // 詳細資訊

    /**
     * 風險等級枚舉
     */
    public enum RiskLevel {
        LOW,      // 低風險
        MEDIUM,   // 中風險
        HIGH,     // 高風險
        CRITICAL  // 極高風險
    }
}
