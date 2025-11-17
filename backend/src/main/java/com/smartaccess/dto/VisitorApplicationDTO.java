package com.smartaccess.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import javax.validation.constraints.Email;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import java.time.LocalDateTime;

/**
 * 訪客申請 DTO
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VisitorApplicationDTO {

    @NotBlank(message = "訪客姓名不能為空")
    private String visitorName;

    @NotBlank(message = "訪客電話不能為空")
    private String visitorPhone;

    @Email(message = "訪客郵箱格式不正確")
    private String visitorEmail;

    private String visitorCompany;

    @NotBlank(message = "訪客身份證號不能為空")
    private String visitorIdNumber;

    @NotBlank(message = "訪問目的不能為空")
    private String purpose;

    @NotNull(message = "訪問日期不能為空")
    private LocalDateTime visitDate;

    @NotNull(message = "訪問時長不能為空")
    private Integer visitDuration; // 小時

    @NotNull(message = "接待人不能為空")
    private Long hostUserId; // 接待人（員工）ID
}
