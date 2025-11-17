package com.smartaccess;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.mongodb.config.EnableMongoAuditing;
import org.springframework.data.mongodb.repository.config.EnableMongoRepositories;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Smart Access Control System - Main Application
 *
 * 技術棧：
 * - Spring Boot 3.2.0
 * - MyBatis 3.0.3 (MySQL)
 * - Spring Data MongoDB
 * - Spring Security
 * - JWT + Refresh Token
 * - Redis (MFA + Token Blacklist)
 * - ZXing (QR Code)
 */
@SpringBootApplication
@EnableAsync
@EnableScheduling
@EnableMongoAuditing
@EnableMongoRepositories(basePackages = "com.smartaccess.repository")
@MapperScan("com.smartaccess.mapper")
public class SmartAccessApplication {

    public static void main(String[] args) {
        SpringApplication.run(SmartAccessApplication.class, args);
    }
}
