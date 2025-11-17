package com.smartaccess.dto;

import com.smartaccess.model.mongodb.VisitorApplication.ApplicationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import javax.validation.constraints.NotNull;

/**
 * 審核請求 DTO
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewDTO {

    @NotNull(message = "審核狀態不能為空")
    private ApplicationStatus status; // APPROVED 或 REJECTED

    private String reviewComment; // 審核意見

    @NotNull(message = "審核人不能為空")
    private Long reviewerId; // 審核人 ID
}
