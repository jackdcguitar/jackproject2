package com.smartaccess.repository;

import com.smartaccess.model.mongodb.VisitorReview;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * MongoDB Repository - visitor_reviews
 */
@Repository
public interface VisitorReviewRepository extends MongoRepository<VisitorReview, String> {

    /**
     * 根據申請 ID 查詢所有審核紀錄
     */
    List<VisitorReview> findByApplicationIdOrderByReviewedAtDesc(String applicationId);

    /**
     * 根據審核者 ID 查詢
     */
    List<VisitorReview> findByReviewerUserId(Long reviewerUserId);
}
