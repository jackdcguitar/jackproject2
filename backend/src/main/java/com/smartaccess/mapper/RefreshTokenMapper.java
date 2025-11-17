package com.smartaccess.mapper;

import com.smartaccess.model.mysql.RefreshToken;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/**
 * MyBatis Mapper - refresh_tokens 表
 */
@Mapper
public interface RefreshTokenMapper {

    /**
     * 根據 Token 查詢
     */
    RefreshToken selectByToken(@Param("token") String token);

    /**
     * 根據用戶 ID 查詢
     */
    RefreshToken selectByUserId(@Param("userId") Long userId);

    /**
     * 插入 Refresh Token
     */
    int insert(RefreshToken refreshToken);

    /**
     * 撤銷 Token
     */
    int revokeToken(@Param("token") String token);

    /**
     * 撤銷用戶的所有 Token
     */
    int revokeAllByUserId(@Param("userId") Long userId);

    /**
     * 刪除過期的 Token
     */
    int deleteExpiredTokens();
}
