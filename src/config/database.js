/**
 * 資料庫配置模組
 *
 * 技術：SQLite3
 * 用途：提供資料庫連接和查詢功能
 * 位置：所有需要資料庫操作的模組都會引用此配置
 *
 * SQLite 優點：
 * - 輕量級，無需獨立伺服器
 * - 適合中小型應用
 * - 易於部署和備份
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

// 資料庫檔案路徑
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../database/access_control.db');

/**
 * 建立資料庫連接
 * @returns {Promise<sqlite3.Database>} 資料庫連接實例
 */
function getDatabase() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('❌ 資料庫連接失敗:', err.message);
        reject(err);
      } else {
        console.log('✅ 資料庫連接成功');
        // 啟用外鍵約束
        db.run('PRAGMA foreign_keys = ON');
        resolve(db);
      }
    });
  });
}

/**
 * 執行 SQL 查詢（返回所有結果）
 * @param {string} sql - SQL 查詢語句
 * @param {Array} params - 查詢參數
 * @returns {Promise<Array>} 查詢結果陣列
 */
function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().then(db => {
      db.all(sql, params, (err, rows) => {
        if (err) {
          console.error('❌ 查詢錯誤:', err.message);
          reject(err);
        } else {
          resolve(rows);
        }
        db.close();
      });
    }).catch(reject);
  });
}

/**
 * 執行 SQL 查詢（返回單一結果）
 * @param {string} sql - SQL 查詢語句
 * @param {Array} params - 查詢參數
 * @returns {Promise<Object>} 查詢結果物件
 */
function queryOne(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().then(db => {
      db.get(sql, params, (err, row) => {
        if (err) {
          console.error('❌ 查詢錯誤:', err.message);
          reject(err);
        } else {
          resolve(row);
        }
        db.close();
      });
    }).catch(reject);
  });
}

/**
 * 執行 SQL 語句（INSERT, UPDATE, DELETE）
 * @param {string} sql - SQL 語句
 * @param {Array} params - 參數
 * @returns {Promise<Object>} 包含 lastID 和 changes 的物件
 */
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().then(db => {
      db.run(sql, params, function(err) {
        if (err) {
          console.error('❌ 執行錯誤:', err.message);
          reject(err);
        } else {
          resolve({
            lastID: this.lastID,
            changes: this.changes
          });
        }
        db.close();
      });
    }).catch(reject);
  });
}

module.exports = {
  getDatabase,
  query,
  queryOne,
  run
};
