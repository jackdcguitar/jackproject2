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
 * MongoDB - visitor_applications 集合
 * 訪客申請文件
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "visitor_applications")
public class VisitorApplication {

    @Id
    private String id;

    private String visitorName;

    private String visitorPhone;

    private String visitorEmail;

    private String visitorCompany;

    private String visitorIdNumber;

    private String purpose;

    @Indexed
    private LocalDateTime visitDate;

    private Integer visitDuration; // 小時

    @Indexed
    private Long hostUserId; // 關聯 MySQL users.id

    @Indexed
    private ApplicationStatus status;

    @Indexed
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /**
     * 申請狀態枚舉
     */
    public enum ApplicationStatus {
        PENDING,    // 待審核
        APPROVED,   // 已核准
        REJECTED,   // 已拒絕
        CANCELLED,  // 已取消
        EXPIRED     // 已過期
    }
}
