package com.smartaccess.config;

import com.mongodb.client.MongoClient;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.MongoDatabaseFactory;
import org.springframework.data.mongodb.MongoTransactionManager;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.convert.MappingMongoConverter;

/**
 * MongoDB 配置類別
 * - 支援 Multi-Document Transactions
 * - 配置 MongoTemplate
 * - 配置索引
 */
@Configuration
public class MongoConfig {

    /**
     * MongoDB 事務管理器
     * 需要 MongoDB 4.0+ 且配置為 Replica Set
     */
    @Bean
    public MongoTransactionManager transactionManager(MongoDatabaseFactory dbFactory) {
        return new MongoTransactionManager(dbFactory);
    }

    /**
     * MongoTemplate Bean
     * 用於複雜的 MongoDB 操作
     */
    @Bean
    public MongoTemplate mongoTemplate(MongoClient mongoClient,
                                       MongoDatabaseFactory mongoDbFactory,
                                       MappingMongoConverter converter) {
        return new MongoTemplate(mongoDbFactory, converter);
    }
}
