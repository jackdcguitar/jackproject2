// ===================================
// Smart Access Control System
// MongoDB 初始化腳本
// ===================================

// 切換到 smart_access 資料庫
db = db.getSiblingDB('smart_access');

print('開始初始化 MongoDB 資料庫...');

// ===================================
// 建立 Collections
// ===================================

// 1. visitor_applications
db.createCollection('visitor_applications', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['visitorName', 'visitorPhone', 'visitDate', 'hostUserId', 'status', 'createdAt'],
            properties: {
                visitorName: { bsonType: 'string' },
                visitorPhone: { bsonType: 'string' },
                visitorEmail: { bsonType: 'string' },
                visitorCompany: { bsonType: 'string' },
                visitorIdNumber: { bsonType: 'string' },
                purpose: { bsonType: 'string' },
                visitDate: { bsonType: 'date' },
                visitDuration: { bsonType: 'int' },
                hostUserId: { bsonType: 'long' },
                status: { enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED'] },
                createdAt: { bsonType: 'date' },
                updatedAt: { bsonType: 'date' }
            }
        }
    }
});

// 2. visitor_reviews
db.createCollection('visitor_reviews', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['applicationId', 'reviewerUserId', 'action', 'reviewedAt'],
            properties: {
                applicationId: { bsonType: 'string' },
                reviewerUserId: { bsonType: 'long' },
                action: { enum: ['APPROVED', 'REJECTED', 'REQUEST_MORE_INFO'] },
                comment: { bsonType: 'string' },
                reviewedAt: { bsonType: 'date' }
            }
        }
    }
});

// 3. qr_tokens
db.createCollection('qr_tokens', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['tokenId', 'userId', 'visitorApplicationId', 'validFrom', 'validUntil', 'used', 'createdAt'],
            properties: {
                tokenId: { bsonType: 'string' },
                userId: { bsonType: 'long' },
                visitorApplicationId: { bsonType: 'string' },
                qrCodeData: { bsonType: 'string' },
                validFrom: { bsonType: 'date' },
                validUntil: { bsonType: 'date' },
                used: { bsonType: 'bool' },
                usedAt: { bsonType: 'date' },
                maxUses: { bsonType: 'int' },
                useCount: { bsonType: 'int' },
                createdAt: { bsonType: 'date' }
            }
        }
    }
});

// 4. access_logs
db.createCollection('access_logs', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['userId', 'accessType', 'accessTime', 'success'],
            properties: {
                userId: { bsonType: 'long' },
                visitorApplicationId: { bsonType: 'string' },
                qrTokenId: { bsonType: 'string' },
                accessType: { enum: ['EMPLOYEE_ENTRY', 'EMPLOYEE_EXIT', 'VISITOR_ENTRY', 'VISITOR_EXIT'] },
                location: { bsonType: 'string' },
                deviceId: { bsonType: 'string' },
                accessTime: { bsonType: 'date' },
                success: { bsonType: 'bool' },
                failReason: { bsonType: 'string' },
                userName: { bsonType: 'string' },
                userEmail: { bsonType: 'string' },
                metadata: { bsonType: 'object' }
            }
        }
    }
});

// 5. risk_records
db.createCollection('risk_records', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['userId', 'riskType', 'severity', 'detectedAt'],
            properties: {
                userId: { bsonType: 'long' },
                riskType: { enum: ['SUSPICIOUS_LOGIN', 'MULTIPLE_FAILED_ATTEMPTS', 'UNUSUAL_ACCESS_PATTERN', 'BLACKLISTED_IP', 'LOCATION_MISMATCH'] },
                ipAddress: { bsonType: 'string' },
                location: { bsonType: 'string' },
                deviceFingerprint: { bsonType: 'string' },
                severity: { enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
                details: { bsonType: 'object' },
                detectedAt: { bsonType: 'date' },
                resolved: { bsonType: 'bool' },
                resolvedBy: { bsonType: 'string' },
                resolvedAt: { bsonType: 'date' }
            }
        }
    }
});

print('Collections 建立完成');

// ===================================
// 建立索引
// ===================================

print('開始建立索引...');

// visitor_applications 索引
db.visitor_applications.createIndex({ 'hostUserId': 1 });
db.visitor_applications.createIndex({ 'status': 1 });
db.visitor_applications.createIndex({ 'visitDate': 1 });
db.visitor_applications.createIndex({ 'createdAt': -1 });
db.visitor_applications.createIndex({ 'hostUserId': 1, 'status': 1 });

// visitor_reviews 索引
db.visitor_reviews.createIndex({ 'applicationId': 1 });
db.visitor_reviews.createIndex({ 'reviewerUserId': 1 });
db.visitor_reviews.createIndex({ 'reviewedAt': -1 });

// qr_tokens 索引
db.qr_tokens.createIndex({ 'tokenId': 1 }, { unique: true });
db.qr_tokens.createIndex({ 'userId': 1 });
db.qr_tokens.createIndex({ 'visitorApplicationId': 1 });
db.qr_tokens.createIndex({ 'validFrom': 1, 'validUntil': 1 });
db.qr_tokens.createIndex({ 'used': 1 });
db.qr_tokens.createIndex({ 'validUntil': 1 }); // 用於清理過期 token

// access_logs 索引
db.access_logs.createIndex({ 'userId': 1 });
db.access_logs.createIndex({ 'visitorApplicationId': 1 });
db.access_logs.createIndex({ 'qrTokenId': 1 });
db.access_logs.createIndex({ 'accessTime': -1 });
db.access_logs.createIndex({ 'accessType': 1, 'accessTime': -1 });
db.access_logs.createIndex({ 'success': 1, 'accessTime': -1 });
db.access_logs.createIndex({ 'deviceId': 1, 'accessTime': -1 });

// risk_records 索引
db.risk_records.createIndex({ 'userId': 1 });
db.risk_records.createIndex({ 'riskType': 1 });
db.risk_records.createIndex({ 'severity': 1 });
db.risk_records.createIndex({ 'detectedAt': -1 });
db.risk_records.createIndex({ 'resolved': 1 });
db.risk_records.createIndex({ 'severity': 1, 'resolved': 1 });

print('索引建立完成');

// ===================================
// 插入測試資料
// ===================================

print('插入測試資料...');

// 測試訪客申請（假設 MySQL 中已有用戶 ID）
const testApplicationId = db.visitor_applications.insertOne({
    visitorName: '張三',
    visitorPhone: '0912345678',
    visitorEmail: 'zhang@example.com',
    visitorCompany: 'ABC 科技公司',
    visitorIdNumber: 'A123456789',
    purpose: '商務洽談',
    visitDate: new Date('2025-11-20T09:00:00Z'),
    visitDuration: 2,
    hostUserId: NumberLong(1), // 假設 admin 用戶 ID 為 1
    status: 'PENDING',
    createdAt: new Date(),
    updatedAt: new Date()
}).insertedId;

print('測試訪客申請建立完成，ID: ' + testApplicationId);

// ===================================
// 完成
// ===================================

print('');
print('===================================');
print('MongoDB 初始化完成！');
print('===================================');
print('已建立的 Collections:');
print('  - visitor_applications');
print('  - visitor_reviews');
print('  - qr_tokens');
print('  - access_logs');
print('  - risk_records');
print('');
print('已建立所有必要的索引');
print('已插入測試資料');
print('===================================');
