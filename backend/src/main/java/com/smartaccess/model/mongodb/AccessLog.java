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
 * MongoDB - access_logs 集合
 * 通行紀錄文件
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "access_logs")
public class AccessLog {

    @Id
    private String id;

    @Indexed
    private Long userId; // 關聯 MySQL users.id

    @Indexed
    private String visitorApplicationId; // 關聯 visitor_applications._id

    @Indexed
    private String qrTokenId; // 關聯 qr_tokens._id

    @Indexed
    private AccessType accessType;

    private String location;

    private String deviceId;

    @Indexed
    private LocalDateTime accessTime;

    private Boolean success;

    private String failReason;

    private Map<String, Object> metadata;

    // 冗餘資料（來自 MySQL）
    private String userName;
    private String userEmail;

    /**
     * 通行類型枚舉
     */
    public enum AccessType {
        EMPLOYEE_ENTRY,  // 員工進入
        EMPLOYEE_EXIT,   // 員工離開
        VISITOR_ENTRY,   // 訪客進入
        VISITOR_EXIT     // 訪客離開
    }
}
