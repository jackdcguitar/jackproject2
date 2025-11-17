package com.smartaccess.repository;

import com.smartaccess.model.mongodb.AccessLog;
import com.smartaccess.model.mongodb.AccessLog.AccessType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * MongoDB Repository - access_logs
 */
@Repository
public interface AccessLogRepository extends MongoRepository<AccessLog, String> {

    /**
     * 根據用戶 ID 查詢通行紀錄
     */
    Page<AccessLog> findByUserId(Long userId, Pageable pageable);

    /**
     * 根據訪客申請 ID 查詢
     */
    List<AccessLog> findByVisitorApplicationId(String visitorApplicationId);

    /**
     * 根據通行類型查詢
     */
    Page<AccessLog> findByAccessType(AccessType accessType, Pageable pageable);

    /**
     * 根據時間範圍查詢
     */
    Page<AccessLog> findByAccessTimeBetween(LocalDateTime from, LocalDateTime to, Pageable pageable);

    /**
     * 查詢失敗的通行紀錄
     */
    @Query("{ 'success': false, 'accessTime': { $gte: ?0, $lte: ?1 } }")
    List<AccessLog> findFailedAccessLogs(LocalDateTime from, LocalDateTime to);

    /**
     * 統計用戶通行次數
     */
    @Query(value = "{ 'userId': ?0, 'accessTime': { $gte: ?1, $lte: ?2 } }", count = true)
    long countByUserIdAndTimeRange(Long userId, LocalDateTime from, LocalDateTime to);
}
