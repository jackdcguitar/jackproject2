package com.smartaccess.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import javax.validation.constraints.NotBlank;

/**
 * MFA 驗證請求 DTO
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MfaRequest {

    @NotBlank(message = "MFA token 不能為空")
    private String mfaToken;

    @NotBlank(message = "驗證碼不能為空")
    private String code;
}
