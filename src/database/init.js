/**
 * 資料庫初始化腳本
 *
 * 技術：SQLite3 + SQL DDL
 * 用途：建立資料庫表格結構和初始數據
 * 執行時機：首次部署或重置資料庫時執行
 *
 * 執行方式：npm run init-db
 */

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// 確保 database 目錄存在
const dbDir = path.join(__dirname, '../../database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const DB_PATH = process.env.DB_PATH || path.join(dbDir, 'access_control.db');

// 建立資料庫連接
const db = new sqlite3.Database(DB_PATH);

console.log('🚀 開始初始化資料庫...');

db.serialize(async () => {
  // 啟用外鍵約束
  db.run('PRAGMA foreign_keys = ON');

  // ==================== 使用者表 ====================
  // 儲存系統使用者資訊（管理員、操作員等）
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username VARCHAR(50) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      full_name VARCHAR(100) NOT NULL,
      email VARCHAR(100),
      role VARCHAR(20) NOT NULL DEFAULT 'operator',
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('❌ 使用者表建立失敗:', err);
    else console.log('✅ 使用者表建立成功');
  });

  // ==================== 人員表 ====================
  // 儲存可通行人員資訊（員工、訪客等）
  db.run(`
    CREATE TABLE IF NOT EXISTS personnel (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      card_number VARCHAR(50) UNIQUE NOT NULL,
      full_name VARCHAR(100) NOT NULL,
      department VARCHAR(100),
      position VARCHAR(100),
      phone VARCHAR(20),
      email VARCHAR(100),
      photo_url VARCHAR(255),
      is_active BOOLEAN DEFAULT 1,
      valid_from DATE,
      valid_until DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('❌ 人員表建立失敗:', err);
    else console.log('✅ 人員表建立成功');
  });

  // ==================== 門禁點表 ====================
  // 儲存各個門禁點資訊
  db.run(`
    CREATE TABLE IF NOT EXISTS access_points (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(100) NOT NULL,
      location VARCHAR(200),
      device_id VARCHAR(50) UNIQUE,
      description TEXT,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('❌ 門禁點表建立失敗:', err);
    else console.log('✅ 門禁點表建立成功');
  });

  // ==================== 權限表 ====================
  // 定義人員對門禁點的訪問權限
  db.run(`
    CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      personnel_id INTEGER NOT NULL,
      access_point_id INTEGER NOT NULL,
      valid_from DATE,
      valid_until DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (personnel_id) REFERENCES personnel(id) ON DELETE CASCADE,
      FOREIGN KEY (access_point_id) REFERENCES access_points(id) ON DELETE CASCADE,
      UNIQUE(personnel_id, access_point_id)
    )
  `, (err) => {
    if (err) console.error('❌ 權限表建立失敗:', err);
    else console.log('✅ 權限表建立成功');
  });

  // ==================== 訪問記錄表 ====================
  // 記錄所有門禁通行記錄
  db.run(`
    CREATE TABLE IF NOT EXISTS access_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      personnel_id INTEGER,
      access_point_id INTEGER NOT NULL,
      card_number VARCHAR(50),
      access_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      access_result VARCHAR(20) NOT NULL,
      reason VARCHAR(255),
      FOREIGN KEY (personnel_id) REFERENCES personnel(id) ON DELETE SET NULL,
      FOREIGN KEY (access_point_id) REFERENCES access_points(id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) console.error('❌ 訪問記錄表建立失敗:', err);
    else console.log('✅ 訪問記錄表建立成功');
  });

  // ==================== 系統日誌表 ====================
  // 記錄系統操作日誌
  db.run(`
    CREATE TABLE IF NOT EXISTS system_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action VARCHAR(100) NOT NULL,
      target_type VARCHAR(50),
      target_id INTEGER,
      details TEXT,
      ip_address VARCHAR(45),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `, async (err) => {
    if (err) {
      console.error('❌ 系統日誌表建立失敗:', err);
    } else {
      console.log('✅ 系統日誌表建立成功');

      // ==================== 插入初始數據 ====================
      console.log('📝 開始插入初始數據...');

      // 建立管理員帳號
      const adminPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123456', 10);
      db.run(
        'INSERT OR IGNORE INTO users (username, password, full_name, email, role) VALUES (?, ?, ?, ?, ?)',
        [process.env.ADMIN_USERNAME || 'admin', adminPassword, '系統管理員', 'admin@example.com', 'admin'],
        (err) => {
          if (err) console.error('❌ 管理員帳號建立失敗:', err);
          else console.log('✅ 管理員帳號建立成功');
        }
      );

      // 建立範例門禁點
      const accessPoints = [
        ['大門入口', '一樓大廳', 'DOOR-001', '主要出入口'],
        ['辦公區A', '二樓A區', 'DOOR-002', '辦公區域門禁'],
        ['會議室', '三樓', 'DOOR-003', '會議室門禁'],
        ['機房', '地下一樓', 'DOOR-004', '機房重地']
      ];

      accessPoints.forEach(([name, location, device_id, description]) => {
        db.run(
          'INSERT OR IGNORE INTO access_points (name, location, device_id, description) VALUES (?, ?, ?, ?)',
          [name, location, device_id, description],
          (err) => {
            if (err) console.error(`❌ 門禁點 ${name} 建立失敗:`, err);
            else console.log(`✅ 門禁點 ${name} 建立成功`);
          }
        );
      });

      // 建立範例人員
      db.run(
        `INSERT OR IGNORE INTO personnel
         (card_number, full_name, department, position, phone, email, valid_from, valid_until)
         VALUES (?, ?, ?, ?, ?, ?, date('now'), date('now', '+1 year'))`,
        ['CARD-001', '張三', '資訊部', '工程師', '0912345678', 'zhang@example.com'],
        (err) => {
          if (err) console.error('❌ 範例人員建立失敗:', err);
          else console.log('✅ 範例人員建立成功');
        }
      );

      console.log('🎉 資料庫初始化完成！');
      console.log('📌 預設管理員帳號:', process.env.ADMIN_USERNAME || 'admin');
      console.log('📌 預設管理員密碼:', process.env.ADMIN_PASSWORD || 'Admin@123456');
    }
  });
});

// 關閉資料庫連接
db.close((err) => {
  if (err) {
    console.error('❌ 資料庫關閉失敗:', err.message);
  }
});
