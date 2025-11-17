package com.smartaccess.controller;

import com.smartaccess.dto.ReviewDTO;
import com.smartaccess.dto.VisitorApplicationDTO;
import com.smartaccess.model.mongodb.QrToken;
import com.smartaccess.model.mongodb.VisitorApplication;
import com.smartaccess.model.mongodb.VisitorApplication.ApplicationStatus;
import com.smartaccess.model.mongodb.VisitorReview;
import com.smartaccess.repository.VisitorApplicationRepository;
import com.smartaccess.service.QrCodeService;
import com.smartaccess.service.VisitorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;

/**
 * 訪客管理控制器
 */
@Slf4j
@RestController
@RequestMapping("/visitors")
@RequiredArgsConstructor
public class VisitorController {

    private final VisitorService visitorService;
    private final VisitorApplicationRepository applicationRepository;
    private final QrCodeService qrCodeService;

    /**
     * 創建訪客申請
     *
     * @param dto 訪客申請資料
     * @return 創建的申請
     */
    @PostMapping("/apply")
    public ResponseEntity<ApiResponse<VisitorApplication>> createApplication(
            @Valid @RequestBody VisitorApplicationDTO dto) {
        log.info("創建訪客申請: visitorName={}", dto.getVisitorName());

        try {
            VisitorApplication application = visitorService.createApplication(dto);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.<VisitorApplication>builder()
                            .success(true)
                            .message("訪客申請創建成功")
                            .data(application)
                            .build());
        } catch (RuntimeException e) {
            log.error("創建訪客申請失敗", e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.<VisitorApplication>builder()
                            .success(false)
                            .message("創建失敗: " + e.getMessage())
                            .build());
        }
    }

    /**
     * 查詢訪客申請列表（分頁）
     *
     * @param status 申請狀態（可選）
     * @param hostUserId 接待人 ID（可選）
     * @param page 頁碼（從 0 開始）
     * @param size 每頁數量
     * @return 申請列表
     */
    @GetMapping("/applications")
    public ResponseEntity<ApiResponse<Page<VisitorApplication>>> getApplications(
            @RequestParam(required = false) ApplicationStatus status,
            @RequestParam(required = false) Long hostUserId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        log.info("查詢訪客申請列表: status={}, hostUserId={}, page={}, size={}",
                status, hostUserId, page, size);

        try {
            Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
            Page<VisitorApplication> applications;

            if (status != null && hostUserId != null) {
                applications = applicationRepository.findByStatusAndHostUserId(status, hostUserId, pageable);
            } else if (status != null) {
                applications = applicationRepository.findByStatus(status, pageable);
            } else if (hostUserId != null) {
                applications = applicationRepository.findByHostUserId(hostUserId, pageable);
            } else {
                applications = applicationRepository.findAll(pageable);
            }

            return ResponseEntity.ok(ApiResponse.<Page<VisitorApplication>>builder()
                    .success(true)
                    .message("查詢成功")
                    .data(applications)
                    .build());
        } catch (Exception e) {
            log.error("查詢訪客申請列表失敗", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.<Page<VisitorApplication>>builder()
                            .success(false)
                            .message("查詢失敗: " + e.getMessage())
                            .build());
        }
    }

    /**
     * 查詢單個訪客申請
     *
     * @param id 申請 ID
     * @return 申請詳情
     */
    @GetMapping("/applications/{id}")
    public ResponseEntity<ApiResponse<VisitorApplication>> getApplication(@PathVariable String id) {
        log.info("查詢訪客申請: id={}", id);

        try {
            VisitorApplication application = applicationRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("申請不存在"));

            return ResponseEntity.ok(ApiResponse.<VisitorApplication>builder()
                    .success(true)
                    .message("查詢成功")
                    .data(application)
                    .build());
        } catch (RuntimeException e) {
            log.error("查詢訪客申請失敗: id={}", id, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.<VisitorApplication>builder()
                            .success(false)
                            .message("查詢失敗: " + e.getMessage())
                            .build());
        }
    }

    /**
     * 審核訪客申請
     *
     * @param id 申請 ID
     * @param reviewDTO 審核資料
     * @return 審核結果
     */
    @PostMapping("/review/{id}")
    public ResponseEntity<ApiResponse<VisitorReview>> reviewApplication(
            @PathVariable String id,
            @Valid @RequestBody ReviewDTO reviewDTO) {
        log.info("審核訪客申請: id={}, status={}", id, reviewDTO.getStatus());

        try {
            VisitorReview review = visitorService.reviewApplication(id, reviewDTO);
            return ResponseEntity.ok(ApiResponse.<VisitorReview>builder()
                    .success(true)
                    .message("審核成功")
                    .data(review)
                    .build());
        } catch (RuntimeException e) {
            log.error("審核訪客申請失敗: id={}", id, e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.<VisitorReview>builder()
                            .success(false)
                            .message("審核失敗: " + e.getMessage())
                            .build());
        }
    }

    /**
     * 生成訪客 QR Code
     *
     * @param appId 申請 ID
     * @return QR Code 圖片（PNG 格式）
     */
    @GetMapping("/qr/{appId}")
    public ResponseEntity<byte[]> generateQrCode(@PathVariable String appId) {
        log.info("生成訪客 QR Code: appId={}", appId);

        try {
            // 1. 生成 QR Token
            QrToken qrToken = visitorService.generateQrToken(appId);

            // 2. 生成 QR Code 圖片
            byte[] qrCodeImage = qrCodeService.generateQRCodeImage(qrToken.getQrCodeData());

            // 3. 返回圖片
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.IMAGE_PNG);
            headers.setContentLength(qrCodeImage.length);
            headers.set(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=qrcode.png");

            return new ResponseEntity<>(qrCodeImage, headers, HttpStatus.OK);

        } catch (RuntimeException e) {
            log.error("生成 QR Code 失敗: appId={}", appId, e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    /**
     * 獲取 QR Token 資訊（JSON 格式）
     *
     * @param appId 申請 ID
     * @return QR Token 資訊
     */
    @GetMapping("/qr/{appId}/info")
    public ResponseEntity<ApiResponse<QrToken>> getQrTokenInfo(@PathVariable String appId) {
        log.info("獲取 QR Token 資訊: appId={}", appId);

        try {
            QrToken qrToken = visitorService.generateQrToken(appId);
            return ResponseEntity.ok(ApiResponse.<QrToken>builder()
                    .success(true)
                    .message("獲取成功")
                    .data(qrToken)
                    .build());
        } catch (RuntimeException e) {
            log.error("獲取 QR Token 資訊失敗: appId={}", appId, e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.<QrToken>builder()
                            .success(false)
                            .message("獲取失敗: " + e.getMessage())
                            .build());
        }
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
}
