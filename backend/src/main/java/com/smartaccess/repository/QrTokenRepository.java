package com.smartaccess.repository;

import com.smartaccess.model.mongodb.QrToken;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * MongoDB Repository - qr_tokens
 */
@Repository
public interface QrTokenRepository extends MongoRepository<QrToken, String> {

    /**
     * 根據 Token ID 查詢（用於 QR Code 驗證）
     */
    Optional<QrToken> findByTokenId(String tokenId);

    /**
     * 根據訪客申請 ID 查詢
     */
    Optional<QrToken> findByVisitorApplicationId(String visitorApplicationId);

    /**
     * 根據用戶 ID 查詢所有 Token
     */
    List<QrToken> findByUserId(Long userId);

    /**
     * 查詢有效的 Token
     */
    @Query("{ 'tokenId': ?0, 'used': false, 'validFrom': { $lte: ?1 }, 'validUntil': { $gte: ?1 } }")
    Optional<QrToken> findValidToken(String tokenId, LocalDateTime now);

    /**
     * 查詢已過期的 Token
     */
    @Query("{ 'validUntil': { $lt: ?0 } }")
    List<QrToken> findExpiredTokens(LocalDateTime now);
}
