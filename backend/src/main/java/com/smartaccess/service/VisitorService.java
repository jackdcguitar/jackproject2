package com.smartaccess.service;

import com.smartaccess.dto.AccessResponse;
import com.smartaccess.dto.ReviewDTO;
import com.smartaccess.dto.VisitorApplicationDTO;
import com.smartaccess.mapper.UserMapper;
import com.smartaccess.model.mongodb.*;
import com.smartaccess.model.mongodb.VisitorApplication.ApplicationStatus;
import com.smartaccess.model.mysql.User;
import com.smartaccess.repository.AccessLogRepository;
import com.smartaccess.repository.QrTokenRepository;
import com.smartaccess.repository.VisitorApplicationRepository;
import com.smartaccess.repository.VisitorReviewRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * 訪客服務
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class VisitorService {

    private final VisitorApplicationRepository applicationRepository;
    private final VisitorReviewRepository reviewRepository;
    private final QrTokenRepository qrTokenRepository;
    private final AccessLogRepository accessLogRepository;
    private final UserMapper userMapper;

    /**
     * 創建訪客申請
     */
    @Transactional
    public VisitorApplication createApplication(VisitorApplicationDTO dto) {
        log.info("創建訪客申請: visitorName={}, hostUserId={}", dto.getVisitorName(), dto.getHostUserId());

        // 1. 驗證接待人是否存在
        User hostUser = userMapper.findById(dto.getHostUserId());
        if (hostUser == null || !hostUser.getEnabled()) {
            throw new RuntimeException("接待人不存在或已被停用");
        }

        // 2. 創建申請
        VisitorApplication application = VisitorApplication.builder()
                .visitorName(dto.getVisitorName())
                .visitorPhone(dto.getVisitorPhone())
                .visitorEmail(dto.getVisitorEmail())
                .visitorCompany(dto.getVisitorCompany())
                .visitorIdNumber(dto.getVisitorIdNumber())
                .purpose(dto.getPurpose())
                .visitDate(dto.getVisitDate())
                .visitDuration(dto.getVisitDuration())
                .hostUserId(dto.getHostUserId())
                .status(ApplicationStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        VisitorApplication saved = applicationRepository.save(application);
        log.info("訪客申請創建成功: id={}", saved.getId());

        return saved;
    }

    /**
     * 審核訪客申請
     */
    @Transactional
    public VisitorReview reviewApplication(String appId, ReviewDTO reviewDTO) {
        log.info("審核訪客申請: appId={}, status={}", appId, reviewDTO.getStatus());

        // 1. 查詢申請
        VisitorApplication application = applicationRepository.findById(appId)
                .orElseThrow(() -> new RuntimeException("訪客申請不存在"));

        // 2. 檢查申請狀態
        if (application.getStatus() != ApplicationStatus.PENDING) {
            throw new RuntimeException("申請已被審核，無法重複審核");
        }

        // 3. 驗證審核人
        User reviewer = userMapper.findById(reviewDTO.getReviewerId());
        if (reviewer == null || !reviewer.getEnabled()) {
            throw new RuntimeException("審核人不存在或已被停用");
        }

        // 4. 更新申請狀態
        application.setStatus(reviewDTO.getStatus());
        application.setUpdatedAt(LocalDateTime.now());
        applicationRepository.save(application);

        // 5. 創建審核記錄
        VisitorReview.ReviewAction action = reviewDTO.getStatus() == ApplicationStatus.APPROVED
                ? VisitorReview.ReviewAction.APPROVED
                : VisitorReview.ReviewAction.REJECTED;

        VisitorReview review = VisitorReview.builder()
                .applicationId(appId)
                .reviewerUserId(reviewDTO.getReviewerId())
                .action(action)
                .comment(reviewDTO.getReviewComment())
                .reviewedAt(LocalDateTime.now())
                .build();

        VisitorReview saved = reviewRepository.save(review);
        log.info("訪客申請審核完成: appId={}, action={}", appId, action);

        return saved;
    }

    /**
     * 生成訪客 QR Code Token
     */
    @Transactional
    public QrToken generateQrToken(String appId) {
        log.info("生成訪客 QR Token: appId={}", appId);

        // 1. 查詢申請
        VisitorApplication application = applicationRepository.findById(appId)
                .orElseThrow(() -> new RuntimeException("訪客申請不存在"));

        // 2. 檢查申請狀態
        if (application.getStatus() != ApplicationStatus.APPROVED) {
            throw new RuntimeException("申請未獲核准，無法生成 QR Code");
        }

        // 3. 檢查訪問日期
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime visitEnd = application.getVisitDate().plusHours(application.getVisitDuration());

        if (now.isAfter(visitEnd)) {
            throw new RuntimeException("訪問時間已過期");
        }

        // 4. 生成 QR Token
        String tokenId = UUID.randomUUID().toString();
        String qrCodeData = String.format(
                "{\"tokenId\":\"%s\",\"appId\":\"%s\",\"visitorName\":\"%s\"}",
                tokenId,
                appId,
                application.getVisitorName()
        );

        QrToken qrToken = QrToken.builder()
                .tokenId(tokenId)
                .userId(null) // 訪客沒有系統用戶 ID
                .visitorApplicationId(appId)
                .qrCodeData(qrCodeData)
                .validFrom(application.getVisitDate())
                .validUntil(visitEnd)
                .used(false)
                .useCount(0)
                .maxUses(10) // 訪客可多次進出
                .createdAt(LocalDateTime.now())
                .build();

        QrToken saved = qrTokenRepository.save(qrToken);
        log.info("QR Token 生成成功: tokenId={}", tokenId);

        return saved;
    }

    /**
     * 驗證訪客 QR Token
     */
    @Transactional
    public AccessResponse validateQrToken(String tokenId) {
        log.info("驗證訪客 QR Token: tokenId={}", tokenId);

        // 1. 查詢 Token
        QrToken qrToken = qrTokenRepository.findByTokenId(tokenId);
        if (qrToken == null) {
            return buildAccessDeniedResponse("無效的 QR Code");
        }

        // 2. 檢查有效期
        LocalDateTime now = LocalDateTime.now();
        if (now.isBefore(qrToken.getValidFrom())) {
            return buildAccessDeniedResponse("QR Code 尚未生效");
        }
        if (now.isAfter(qrToken.getValidUntil())) {
            return buildAccessDeniedResponse("QR Code 已過期");
        }

        // 3. 檢查使用次數
        if (qrToken.getUseCount() >= qrToken.getMaxUses()) {
            return buildAccessDeniedResponse("QR Code 使用次數已達上限");
        }

        // 4. 查詢訪客申請
        VisitorApplication application = applicationRepository.findById(qrToken.getVisitorApplicationId())
                .orElseThrow(() -> new RuntimeException("訪客申請不存在"));

        // 5. 查詢接待人
        User hostUser = userMapper.findById(application.getHostUserId());

        // 6. 更新 Token 使用記錄
        qrToken.setUseCount(qrToken.getUseCount() + 1);
        qrToken.setUsedAt(LocalDateTime.now());
        if (qrToken.getUseCount() >= qrToken.getMaxUses()) {
            qrToken.setUsed(true);
        }
        qrTokenRepository.save(qrToken);

        // 7. 記錄門禁日誌
        AccessLog accessLog = createAccessLog(qrToken, application, true, null);

        // 8. 返回成功響應
        return AccessResponse.builder()
                .granted(true)
                .message("通行許可")
                .visitorName(application.getVisitorName())
                .visitorCompany(application.getVisitorCompany())
                .purpose(application.getPurpose())
                .validUntil(qrToken.getValidUntil())
                .hostName(hostUser != null ? hostUser.getFullName() : "未知")
                .accessLogId(accessLog.getId())
                .build();
    }

    /**
     * 創建門禁日誌
     */
    private AccessLog createAccessLog(QrToken qrToken, VisitorApplication application,
                                      Boolean success, String failReason) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("visitorName", application.getVisitorName());
        metadata.put("visitorCompany", application.getVisitorCompany());
        metadata.put("purpose", application.getPurpose());

        AccessLog log = AccessLog.builder()
                .userId(null)
                .visitorApplicationId(application.getId())
                .qrTokenId(qrToken.getId())
                .accessType(AccessLog.AccessType.VISITOR_ENTRY)
                .location("Main Gate") // 可以從設備端傳入
                .deviceId("DEVICE-001") // 可以從設備端傳入
                .accessTime(LocalDateTime.now())
                .success(success)
                .failReason(failReason)
                .metadata(metadata)
                .build();

        return accessLogRepository.save(log);
    }

    /**
     * 構建拒絕通行響應
     */
    private AccessResponse buildAccessDeniedResponse(String message) {
        return AccessResponse.builder()
                .granted(false)
                .message(message)
                .build();
    }
}
