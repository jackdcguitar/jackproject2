package com.smartaccess.repository;

import com.smartaccess.model.mongodb.VisitorApplication;
import com.smartaccess.model.mongodb.VisitorApplication.ApplicationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * MongoDB Repository - visitor_applications
 */
@Repository
public interface VisitorApplicationRepository extends MongoRepository<VisitorApplication, String> {

    /**
     * 根據主辦人 ID 查詢申請
     */
    Page<VisitorApplication> findByHostUserId(Long hostUserId, Pageable pageable);

    /**
     * 根據狀態查詢申請
     */
    Page<VisitorApplication> findByStatus(ApplicationStatus status, Pageable pageable);

    /**
     * 根據訪問日期範圍查詢
     */
    List<VisitorApplication> findByVisitDateBetween(LocalDateTime from, LocalDateTime to);

    /**
     * 根據訪客電話查詢
     */
    List<VisitorApplication> findByVisitorPhone(String visitorPhone);

    /**
     * 查詢待審核的申請
     */
    @Query("{ 'status': 'PENDING' }")
    Page<VisitorApplication> findPendingApplications(Pageable pageable);

    /**
     * 查詢已過期的申請
     */
    @Query("{ 'status': 'APPROVED', 'visitDate': { $lt: ?0 } }")
    List<VisitorApplication> findExpiredApplications(LocalDateTime now);
}
