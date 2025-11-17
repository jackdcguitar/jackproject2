package com.smartaccess.repository;

import com.smartaccess.model.mongodb.RiskRecord;
import com.smartaccess.model.mongodb.RiskRecord.RiskSeverity;
import com.smartaccess.model.mongodb.RiskRecord.RiskType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * MongoDB Repository - risk_records
 */
@Repository
public interface RiskRecordRepository extends MongoRepository<RiskRecord, String> {

    /**
     * 根據用戶 ID 查詢風險紀錄
     */
    Page<RiskRecord> findByUserId(Long userId, Pageable pageable);

    /**
     * 根據風險類型查詢
     */
    Page<RiskRecord> findByRiskType(RiskType riskType, Pageable pageable);

    /**
     * 根據嚴重程度查詢
     */
    Page<RiskRecord> findBySeverity(RiskSeverity severity, Pageable pageable);

    /**
     * 查詢未解決的風險紀錄
     */
    @Query("{ 'resolved': false }")
    Page<RiskRecord> findUnresolvedRecords(Pageable pageable);

    /**
     * 查詢高嚴重度且未解決的風險
     */
    @Query("{ 'severity': { $in: ['HIGH', 'CRITICAL'] }, 'resolved': false }")
    List<RiskRecord> findCriticalUnresolvedRecords();

    /**
     * 根據時間範圍和用戶查詢
     */
    List<RiskRecord> findByUserIdAndDetectedAtBetween(Long userId, LocalDateTime from, LocalDateTime to);

    /**
     * 統計用戶風險次數
     */
    @Query(value = "{ 'userId': ?0, 'detectedAt': { $gte: ?1 } }", count = true)
    long countByUserIdSince(Long userId, LocalDateTime since);
}
