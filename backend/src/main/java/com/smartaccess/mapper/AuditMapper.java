package com.smartaccess.mapper;

import com.smartaccess.model.mysql.AuditUserAction;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDateTime;
import java.util.List;

/**
 * MyBatis Mapper - audit_user_actions 表
 */
@Mapper
public interface AuditMapper {

    /**
     * 根據 ID 查詢審計紀錄
     */
    AuditUserAction selectById(@Param("id") Long id);

    /**
     * 根據用戶 ID 查詢審計紀錄
     */
    List<AuditUserAction> selectByUserId(
        @Param("userId") Long userId,
        @Param("offset") int offset,
        @Param("limit") int limit
    );

    /**
     * 根據時間範圍查詢審計紀錄
     */
    List<AuditUserAction> selectByTimeRange(
        @Param("from") LocalDateTime from,
        @Param("to") LocalDateTime to,
        @Param("offset") int offset,
        @Param("limit") int limit
    );

    /**
     * 插入審計紀錄
     */
    int insert(AuditUserAction audit);

    /**
     * 計算總數
     */
    long countAll();
}
