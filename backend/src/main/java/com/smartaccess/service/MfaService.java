package com.smartaccess.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.concurrent.TimeUnit;

/**
 * MFA（多因素認證）服務
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MfaService {

    private final RedisTemplate<String, Object> redisTemplate;
    private final JavaMailSender mailSender;

    private static final String MFA_CODE_PREFIX = "mfa:code:";
    private static final int CODE_LENGTH = 6;
    private static final int CODE_EXPIRATION_MINUTES = 5;
    private static final SecureRandom RANDOM = new SecureRandom();

    /**
     * 生成 MFA 驗證碼並存入 Redis
     */
    public String generateCode(Long userId) {
        log.info("生成 MFA 驗證碼: userId={}", userId);

        // 生成 6 位數字驗證碼
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(RANDOM.nextInt(10));
        }

        String codeStr = code.toString();

        // 存入 Redis，有效期 5 分鐘
        String key = MFA_CODE_PREFIX + userId;
        redisTemplate.opsForValue().set(key, codeStr, CODE_EXPIRATION_MINUTES, TimeUnit.MINUTES);

        log.info("MFA 驗證碼已生成: userId={}, code={}", userId, codeStr);
        return codeStr;
    }

    /**
     * 驗證 MFA 驗證碼
     */
    public boolean verifyCode(Long userId, String code) {
        log.info("驗證 MFA 驗證碼: userId={}", userId);

        String key = MFA_CODE_PREFIX + userId;
        Object storedCode = redisTemplate.opsForValue().get(key);

        if (storedCode == null) {
            log.warn("MFA 驗證碼不存在或已過期: userId={}", userId);
            return false;
        }

        boolean valid = storedCode.toString().equals(code);

        if (valid) {
            // 驗證成功後刪除驗證碼
            redisTemplate.delete(key);
            log.info("MFA 驗證成功: userId={}", userId);
        } else {
            log.warn("MFA 驗證碼錯誤: userId={}", userId);
        }

        return valid;
    }

    /**
     * 發送郵件驗證碼
     */
    public void sendEmailCode(String email, String code) {
        log.info("發送郵件驗證碼: email={}", email);

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(email);
            message.setSubject("智慧門禁系統 - 驗證碼");
            message.setText(String.format(
                    "您的驗證碼是: %s\n\n" +
                    "該驗證碼將在 %d 分鐘後過期。\n\n" +
                    "如果這不是您的操作，請忽略此郵件。\n\n" +
                    "智慧門禁系統",
                    code,
                    CODE_EXPIRATION_MINUTES
            ));

            mailSender.send(message);
            log.info("郵件驗證碼已發送: email={}", email);
        } catch (Exception e) {
            log.error("發送郵件驗證碼失敗: email={}", email, e);
            throw new RuntimeException("發送驗證碼失敗，請稍後再試");
        }
    }

    /**
     * 重新發送驗證碼
     */
    public void resendCode(Long userId, String email) {
        log.info("重新發送驗證碼: userId={}, email={}", userId, email);

        // 檢查是否還有未過期的驗證碼
        String key = MFA_CODE_PREFIX + userId;
        Object existingCode = redisTemplate.opsForValue().get(key);

        String code;
        if (existingCode != null) {
            // 如果還有未過期的驗證碼，直接使用
            code = existingCode.toString();
            log.info("使用現有驗證碼: userId={}", userId);
        } else {
            // 生成新驗證碼
            code = generateCode(userId);
        }

        // 發送郵件
        sendEmailCode(email, code);
    }
}
