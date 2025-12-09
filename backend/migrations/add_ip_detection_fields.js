const sqlite3 = require('sqlite3').verbose();
const path = require('path');

/**
 * 数据库迁移脚本：为visits表添加IP检测相关字段
 * 用于支持专业级IP检测功能
 */

function runMigration() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database('./database.db');
    
    console.log('开始执行IP检测字段迁移...');
    
    db.serialize(() => {
      // 检查是否已经存在新字段
      db.all("PRAGMA table_info(visits)", (err, columns) => {
        if (err) {
          console.error('获取表结构失败:', err);
          reject(err);
          return;
        }
        
        const existingColumns = columns.map(col => col.name);
        const newFields = [
          { name: 'ip_confidence', type: 'INTEGER DEFAULT 0' },
          { name: 'ip_method', type: 'TEXT' },
          { name: 'ip_warnings', type: 'TEXT' },
          { name: 'ip_geolocation', type: 'TEXT' },
          { name: 'real_ip', type: 'TEXT' },
          { name: 'detected_ips', type: 'TEXT' },
          { name: 'ip_detection_timestamp', type: 'DATETIME' },
          { name: 'geo_country', type: 'TEXT' },
          { name: 'geo_city', type: 'TEXT' }
        ];
        
        // 添加缺失的字段
        const addFieldPromises = newFields
          .filter(field => !existingColumns.includes(field.name))
          .map(field => {
            return new Promise((resolveField, rejectField) => {
              const sql = `ALTER TABLE visits ADD COLUMN ${field.name} ${field.type}`;
              console.log(`添加字段: ${field.name}`);
              
              db.run(sql, (err) => {
                if (err) {
                  console.error(`添加字段 ${field.name} 失败:`, err);
                  rejectField(err);
                } else {
                  console.log(`字段 ${field.name} 添加成功`);
                  resolveField();
                }
              });
            });
          });
        
        // 等待所有字段添加完成
        Promise.all(addFieldPromises)
          .then(() => {
            console.log('所有IP检测字段添加完成');
            
            // 创建IP检测日志表
            const createLogTableSql = `
              CREATE TABLE IF NOT EXISTS ip_detection_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                visit_id INTEGER,
                original_ip TEXT,
                detected_ip TEXT,
                confidence INTEGER,
                method TEXT,
                warnings TEXT,
                geolocation TEXT,
                detection_time DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (visit_id) REFERENCES visits(id)
              )
            `;
            
            db.run(createLogTableSql, (err) => {
              if (err) {
                console.error('创建IP检测日志表失败:', err);
                reject(err);
              } else {
                console.log('IP检测日志表创建成功');
                
                // 创建IP黑名单表
                const createBlacklistTableSql = `
                  CREATE TABLE IF NOT EXISTS ip_blacklist (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    ip_address TEXT UNIQUE,
                    reason TEXT,
                    added_by TEXT,
                    added_time DATETIME DEFAULT CURRENT_TIMESTAMP,
                    is_active INTEGER DEFAULT 1
                  )
                `;
                
                db.run(createBlacklistTableSql, (err) => {
                  if (err) {
                    console.error('创建IP黑名单表失败:', err);
                    reject(err);
                  } else {
                    console.log('IP黑名单表创建成功');
                    
                    // 创建IP地理位置缓存表
                    const createGeoCacheTableSql = `
                      CREATE TABLE IF NOT EXISTS ip_geolocation_cache (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        ip_address TEXT UNIQUE,
                        country TEXT,
                        region TEXT,
                        city TEXT,
                        isp TEXT,
                        org TEXT,
                        timezone TEXT,
                        is_vpn INTEGER DEFAULT 0,
                        is_proxy INTEGER DEFAULT 0,
                        cached_time DATETIME DEFAULT CURRENT_TIMESTAMP,
                        expires_time DATETIME
                      )
                    `;
                    
                    db.run(createGeoCacheTableSql, (err) => {
                      if (err) {
                        console.error('创建IP地理位置缓存表失败:', err);
                        reject(err);
                      } else {
                        console.log('IP地理位置缓存表创建成功');
                        
                        // 创建索引以提高查询性能
                        const createIndexes = [
                          'CREATE INDEX IF NOT EXISTS idx_visits_real_ip ON visits(real_ip)',
                          'CREATE INDEX IF NOT EXISTS idx_visits_ip_confidence ON visits(ip_confidence)',
                          'CREATE INDEX IF NOT EXISTS idx_ip_logs_visit_id ON ip_detection_logs(visit_id)',
                          'CREATE INDEX IF NOT EXISTS idx_ip_logs_detected_ip ON ip_detection_logs(detected_ip)',
                          'CREATE INDEX IF NOT EXISTS idx_ip_blacklist_ip ON ip_blacklist(ip_address)',
                          'CREATE INDEX IF NOT EXISTS idx_ip_geo_cache_ip ON ip_geolocation_cache(ip_address)'
                        ];
                        
                        let indexCount = 0;
                        createIndexes.forEach(indexSql => {
                          db.run(indexSql, (err) => {
                            if (err) {
                              console.error('创建索引失败:', err);
                            } else {
                              console.log('索引创建成功');
                            }
                            
                            indexCount++;
                            if (indexCount === createIndexes.length) {
                              console.log('数据库迁移完成！');
                              db.close();
                              resolve();
                            }
                          });
                        });
                      }
                    });
                  }
                });
              }
            });
          })
          .catch(reject);
      });
    });
  });
}

// 如果直接运行此脚本
if (require.main === module) {
  runMigration()
    .then(() => {
      console.log('迁移成功完成！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('迁移失败:', error);
      process.exit(1);
    });
}

module.exports = { runMigration };