package com.smartaccess.model.mongodb;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * MongoDB - qr_tokens 集合
 * QR Code Token 文件
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "qr_tokens")
public class QrToken {

    @Id
    private String id;

    @Indexed(unique = true)
    private String tokenId; // UUID

    @Indexed
    private Long userId; // 關聯 MySQL users.id

    @Indexed
    private String visitorApplicationId; // 關聯 visitor_applications._id

    private String qrCodeData;

    @Indexed
    private LocalDateTime validFrom;

    @Indexed
    private LocalDateTime validUntil;

    @Indexed
    private Boolean used;

    private LocalDateTime usedAt;

    private Integer maxUses;

    private Integer useCount;

    private LocalDateTime createdAt;
}
