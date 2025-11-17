package com.smartaccess.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 門禁驗證響應 DTO
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccessResponse {

    private Boolean granted; // 是否允許通行

    private String message; // 響應訊息

    private String visitorName; // 訪客姓名

    private String visitorCompany; // 訪客公司

    private String purpose; // 訪問目的

    private LocalDateTime validUntil; // 有效期至

    private String hostName; // 接待人姓名

    private String accessLogId; // 門禁記錄 ID
}
