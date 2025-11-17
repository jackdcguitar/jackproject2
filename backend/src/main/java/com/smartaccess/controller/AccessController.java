package com.smartaccess.controller;

import com.smartaccess.dto.AccessResponse;
import com.smartaccess.model.mongodb.AccessLog;
import com.smartaccess.repository.AccessLogRepository;
import com.smartaccess.service.VisitorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.time.LocalDateTime;

/**
 * 門禁控制器
 */
@Slf4j
@RestController
@RequestMapping("/access")
@RequiredArgsConstructor
public class AccessController {

    private final VisitorService visitorService;
    private final AccessLogRepository accessLogRepository;

    /**
     * 驗證 QR Code（門禁設備調用）
     *
     * @param request 驗證請求
     * @return 門禁驗證結果
     */
    @PostMapping("/verify")
    public ResponseEntity<AccessResponse> verifyQrCode(@Valid @RequestBody VerifyRequest request) {
        log.info("驗證 QR Code: tokenId={}, deviceId={}", request.getTokenId(), request.getDeviceId());

        try {
            AccessResponse response = visitorService.validateQrToken(request.getTokenId());

            if (response.getGranted()) {
                return ResponseEntity.ok(response);
            } else {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
            }
        } catch (Exception e) {
            log.error("驗證 QR Code 失敗: tokenId={}", request.getTokenId(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(AccessResponse.builder()
                            .granted(false)
                            .message("系統錯誤: " + e.getMessage())
                            .build());
        }
    }

    /**
     * 查詢門禁記錄（分頁）
     *
     * @param userId 用戶 ID（可選）
     * @param visitorApplicationId 訪客申請 ID（可選）
     * @param accessType 通行類型（可選）
     * @param success 是否成功（可選）
     * @param startTime 開始時間（可選）
     * @param endTime 結束時間（可選）
     * @param page 頁碼（從 0 開始）
     * @param size 每頁數量
     * @return 門禁記錄列表
     */
    @GetMapping("/logs")
    public ResponseEntity<ApiResponse<Page<AccessLog>>> getAccessLogs(
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) String visitorApplicationId,
            @RequestParam(required = false) AccessLog.AccessType accessType,
            @RequestParam(required = false) Boolean success,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTime,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endTime,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        log.info("查詢門禁記錄: userId={}, visitorApplicationId={}, accessType={}, success={}, startTime={}, endTime={}, page={}, size={}",
                userId, visitorApplicationId, accessType, success, startTime, endTime, page, size);

        try {
            Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "accessTime"));
            Page<AccessLog> logs;

            // 根據不同條件查詢
            if (userId != null && accessType != null) {
                logs = accessLogRepository.findByUserIdAndAccessType(userId, accessType, pageable);
            } else if (userId != null) {
                logs = accessLogRepository.findByUserId(userId, pageable);
            } else if (visitorApplicationId != null) {
                logs = accessLogRepository.findByVisitorApplicationId(visitorApplicationId, pageable);
            } else if (success != null) {
                logs = accessLogRepository.findBySuccess(success, pageable);
            } else if (startTime != null && endTime != null) {
                logs = accessLogRepository.findByAccessTimeBetween(startTime, endTime, pageable);
            } else {
                logs = accessLogRepository.findAll(pageable);
            }

            return ResponseEntity.ok(ApiResponse.<Page<AccessLog>>builder()
                    .success(true)
                    .message("查詢成功")
                    .data(logs)
                    .build());
        } catch (Exception e) {
            log.error("查詢門禁記錄失敗", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.<Page<AccessLog>>builder()
                            .success(false)
                            .message("查詢失敗: " + e.getMessage())
                            .build());
        }
    }

    /**
     * 查詢單個門禁記錄
     *
     * @param id 記錄 ID
     * @return 門禁記錄詳情
     */
    @GetMapping("/logs/{id}")
    public ResponseEntity<ApiResponse<AccessLog>> getAccessLog(@PathVariable String id) {
        log.info("查詢門禁記錄: id={}", id);

        try {
            AccessLog log = accessLogRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("記錄不存在"));

            return ResponseEntity.ok(ApiResponse.<AccessLog>builder()
                    .success(true)
                    .message("查詢成功")
                    .data(log)
                    .build());
        } catch (RuntimeException e) {
            log.error("查詢門禁記錄失敗: id={}", id, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.<AccessLog>builder()
                            .success(false)
                            .message("查詢失敗: " + e.getMessage())
                            .build());
        }
    }

    /**
     * 統計門禁數據
     *
     * @param startTime 開始時間
     * @param endTime 結束時間
     * @return 統計數據
     */
    @GetMapping("/logs/stats")
    public ResponseEntity<ApiResponse<AccessStats>> getAccessStats(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTime,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endTime) {
        log.info("統計門禁數據: startTime={}, endTime={}", startTime, endTime);

        try {
            long totalCount = accessLogRepository.countByAccessTimeBetween(startTime, endTime);
            long successCount = accessLogRepository.countByAccessTimeBetweenAndSuccess(startTime, endTime, true);
            long failedCount = totalCount - successCount;

            long employeeCount = accessLogRepository.countByAccessTimeBetweenAndAccessType(
                    startTime, endTime, AccessLog.AccessType.EMPLOYEE_ENTRY);
            long visitorCount = accessLogRepository.countByAccessTimeBetweenAndAccessType(
                    startTime, endTime, AccessLog.AccessType.VISITOR_ENTRY);

            AccessStats stats = AccessStats.builder()
                    .totalCount(totalCount)
                    .successCount(successCount)
                    .failedCount(failedCount)
                    .employeeCount(employeeCount)
                    .visitorCount(visitorCount)
                    .startTime(startTime)
                    .endTime(endTime)
                    .build();

            return ResponseEntity.ok(ApiResponse.<AccessStats>builder()
                    .success(true)
                    .message("統計成功")
                    .data(stats)
                    .build());
        } catch (Exception e) {
            log.error("統計門禁數據失敗", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.<AccessStats>builder()
                            .success(false)
                            .message("統計失敗: " + e.getMessage())
                            .build());
        }
    }

    /**
     * 驗證請求 DTO
     */
    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class VerifyRequest {
        @javax.validation.constraints.NotBlank(message = "Token ID 不能為空")
        private String tokenId;

        private String deviceId; // 門禁設備 ID

        private String location; // 門禁位置
    }

    /**
     * 通用 API 響應 DTO
     */
    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class ApiResponse<T> {
        private Boolean success;
        private String message;
        private T data;
    }

    /**
     * 門禁統計數據 DTO
     */
    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class AccessStats {
        private Long totalCount;      // 總通行次數
        private Long successCount;    // 成功次數
        private Long failedCount;     // 失敗次數
        private Long employeeCount;   // 員工通行次數
        private Long visitorCount;    // 訪客通行次數
        private LocalDateTime startTime;
        private LocalDateTime endTime;
    }
}
