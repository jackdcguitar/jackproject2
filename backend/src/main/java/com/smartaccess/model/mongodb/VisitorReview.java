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
 * MongoDB - visitor_reviews 集合
 * 訪客審核紀錄文件
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "visitor_reviews")
public class VisitorReview {

    @Id
    private String id;

    @Indexed
    private String applicationId; // 關聯 visitor_applications._id

    @Indexed
    private Long reviewerUserId; // 關聯 MySQL users.id

    private ReviewAction action;

    private String comment;

    @Indexed
    private LocalDateTime reviewedAt;

    /**
     * 審核動作枚舉
     */
    public enum ReviewAction {
        APPROVED,           // 核准
        REJECTED,           // 拒絕
        REQUEST_MORE_INFO   // 要求補充資料
    }
}
