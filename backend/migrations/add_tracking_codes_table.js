const sqlite3 = require('sqlite3').verbose();
const path = require('path');

/**
 * 数据库迁移脚本：创建广告追踪代码配置表
 * 支持插件化的广告追踪管理系统
 */

function runMigration() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database('./database.db');
    
    console.log('开始执行广告追踪代码表迁移...');
    
    db.serialize(() => {
      // 创建tracking_codes表
      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS tracking_codes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL CHECK (type IN ('meta_pixel', 'google_analytics', 'google_tag_manager', 'tiktok_pixel', 'twitter_ads', 'linkedin_ads', 'custom')),
          code_id TEXT,
          custom_code TEXT,
          enabled BOOLEAN DEFAULT 1,
          events TEXT DEFAULT '{}',
          config TEXT DEFAULT '{}',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `;
      
      db.run(createTableSQL, (err) => {
        if (err) {
          console.error('创建tracking_codes表失败:', err);
          reject(err);
          return;
        }
        
        console.log('✅ tracking_codes表创建成功');
        
        // 创建索引以提高查询性能
        const createIndexSQL = `
          CREATE INDEX IF NOT EXISTS idx_tracking_codes_type_enabled 
          ON tracking_codes(type, enabled)
        `;
        
        db.run(createIndexSQL, (err) => {
          if (err) {
            console.error('创建索引失败:', err);
            reject(err);
            return;
          }
          
          console.log('✅ 索引创建成功');
          
          // 插入默认配置数据
          insertDefaultData(db)
            .then(() => {
              console.log('✅ 默认数据插入成功');
              db.close();
              resolve();
            })
            .catch((err) => {
              console.error('插入默认数据失败:', err);
              db.close();
              reject(err);
            });
        });
      });
    });
  });
}

/**
 * 插入默认的追踪配置数据
 */
function insertDefaultData(db) {
  return new Promise((resolve, reject) => {
    // 检查是否已有数据
    db.get("SELECT COUNT(*) as count FROM tracking_codes", (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      
      if (row && row.count > 0) {
        console.log('tracking_codes表已有数据，跳过默认数据插入');
        resolve();
        return;
      }
      
      // 默认配置数据
      const defaultConfigs = [
        {
          type: 'meta_pixel',
          code_id: '1939740900139172',
          enabled: 0,
          events: JSON.stringify({
            pageview: true,
            contact: true,
            lead: true,
            purchase: false
          }),
          config: JSON.stringify({
            autoConfig: true,
            dataProcessingOptions: []
          })
        },
        {
          type: 'google_analytics',
          code_id: 'GA-XXXXXXXXX-X',
          enabled: 0,
          events: JSON.stringify({
            pageview: true,
            contact: true,
            engagement: true,
            conversion: false
          }),
          config: JSON.stringify({
            anonymizeIp: true,
            cookieExpires: 63072000
          })
        },
        {
          type: 'custom',
          code_id: null,
          custom_code: '<!-- 在此处添加您的自定义追踪代码 -->',
          enabled: 0,
          events: JSON.stringify({}),
          config: JSON.stringify({})
        }
      ];
      
      const stmt = db.prepare(`
        INSERT INTO tracking_codes (type, code_id, custom_code, enabled, events, config) 
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      let completed = 0;
      const total = defaultConfigs.length;
      
      defaultConfigs.forEach((config) => {
        stmt.run([
          config.type,
          config.code_id,
          config.custom_code,
          config.enabled,
          config.events,
          config.config
        ], (err) => {
          if (err) {
            reject(err);
            return;
          }
          
          completed++;
          if (completed === total) {
            stmt.finalize();
            resolve();
          }
        });
      });
    });
  });
}

/**
 * 验证表结构
 */
function verifyTableStructure() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database('./database.db');
    
    db.all("PRAGMA table_info(tracking_codes)", (err, columns) => {
      if (err) {
        reject(err);
        return;
      }
      
      const expectedColumns = [
        'id', 'type', 'code_id', 'custom_code', 'enabled', 
        'events', 'config', 'created_at', 'updated_at'
      ];
      
      const actualColumns = columns.map(col => col.name);
      const missingColumns = expectedColumns.filter(col => !actualColumns.includes(col));
      
      if (missingColumns.length > 0) {
        reject(new Error(`缺少字段: ${missingColumns.join(', ')}`));
        return;
      }
      
      console.log('✅ 表结构验证通过');
      db.close();
      resolve();
    });
  });
}

// 如果直接运行此脚本
if (require.main === module) {
  runMigration()
    .then(() => verifyTableStructure())
    .then(() => {
      console.log('🎉 广告追踪代码表迁移完成！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 迁移失败:', error);
      process.exit(1);
    });
}

module.exports = { 
  runMigration, 
  verifyTableStructure,
  insertDefaultData 
};