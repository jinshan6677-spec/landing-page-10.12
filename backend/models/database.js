const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

// 数据库连接
const db = new sqlite3.Database('./database.db');

// 初始化数据库表结构
function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      try {
        // 管理员表
        db.run(`CREATE TABLE IF NOT EXISTS admin (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE,
          password TEXT,
          last_login DATETIME
        )`);

        // 页面内容表
        db.run(`CREATE TABLE IF NOT EXISTS content (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT,
          subtitle TEXT,
          social_proof_text TEXT,
          story TEXT,
          main_image TEXT,
          secondary_image TEXT,
          whatsapp_link TEXT,
          facebook_link TEXT,
          linkedin_link TEXT,
          twitter_link TEXT
        )`);

        // 评论表
        db.run(`CREATE TABLE IF NOT EXISTS comments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT,
          content TEXT,
          avatar TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // 访问统计表
        db.run(`CREATE TABLE IF NOT EXISTS visits (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ip TEXT,
          user_agent TEXT,
          referrer TEXT,
          path TEXT,
          device_fingerprint TEXT,
          clicked_button INTEGER DEFAULT 0,
          button_click_count INTEGER DEFAULT 0,
          last_button_click_time DATETIME,
          session_id TEXT,
          visit_time DATETIME DEFAULT CURRENT_TIMESTAMP,
          visit_date DATE,
          real_ip TEXT,
          ip_confidence REAL,
          ip_method TEXT,
          ip_warnings TEXT,
          geo_country TEXT,
          geo_city TEXT,
          geo_region TEXT,
          device_brand TEXT,
          device_model TEXT,
          device_os TEXT,
          device_processor TEXT,
          enhanced_fingerprint TEXT,
          font_fingerprint TEXT,
          canvas_fingerprint TEXT,
          webgl_fingerprint TEXT,
          audio_fingerprint TEXT,
          utm_source TEXT,
          utm_medium TEXT,
          utm_campaign TEXT,
          utm_term TEXT,
          utm_content TEXT,
          landing_page_url TEXT,
          screen_resolution TEXT,
          language TEXT,
          browser_timezone TEXT
        )`);
        
        // 为现有表添加新字段（如果不存在）
        const addColumnIfNotExists = (tableName, columnName, columnType) => {
          db.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnType}`, (err) => {
            // 忽略字段已存在的错误
            if (err && !err.message.includes('duplicate column name')) {
              console.warn(`添加字段 ${columnName} 到表 ${tableName} 时出错:`, err.message);
            }
          });
        };
        
        // 添加分段故事内容字段到content表
        addColumnIfNotExists('content', 'story_part_1', 'TEXT');
        addColumnIfNotExists('content', 'story_part_2', 'TEXT');
        
        // 添加last_login字段到admin表
        addColumnIfNotExists('admin', 'last_login', 'DATETIME');
        
        // 添加新字段到现有的visits表
        addColumnIfNotExists('visits', 'real_ip', 'TEXT');
        addColumnIfNotExists('visits', 'ip_confidence', 'REAL');
        addColumnIfNotExists('visits', 'ip_method', 'TEXT');
        addColumnIfNotExists('visits', 'ip_warnings', 'TEXT');
        addColumnIfNotExists('visits', 'geo_country', 'TEXT');
        addColumnIfNotExists('visits', 'geo_city', 'TEXT');
        addColumnIfNotExists('visits', 'geo_region', 'TEXT');
        addColumnIfNotExists('visits', 'device_brand', 'TEXT');
        addColumnIfNotExists('visits', 'device_model', 'TEXT');
        addColumnIfNotExists('visits', 'device_os', 'TEXT');
        addColumnIfNotExists('visits', 'device_processor', 'TEXT');
        addColumnIfNotExists('visits', 'enhanced_fingerprint', 'TEXT');
        addColumnIfNotExists('visits', 'font_fingerprint', 'TEXT');
        addColumnIfNotExists('visits', 'canvas_fingerprint', 'TEXT');
        addColumnIfNotExists('visits', 'webgl_fingerprint', 'TEXT');
        addColumnIfNotExists('visits', 'audio_fingerprint', 'TEXT');
        addColumnIfNotExists('visits', 'utm_source', 'TEXT');
        addColumnIfNotExists('visits', 'utm_medium', 'TEXT');
        addColumnIfNotExists('visits', 'utm_campaign', 'TEXT');
        addColumnIfNotExists('visits', 'utm_term', 'TEXT');
        addColumnIfNotExists('visits', 'utm_content', 'TEXT');
        addColumnIfNotExists('visits', 'landing_page_url', 'TEXT');
        addColumnIfNotExists('visits', 'screen_resolution', 'TEXT');
        addColumnIfNotExists('visits', 'language', 'TEXT');
        addColumnIfNotExists('visits', 'browser_timezone', 'TEXT');
        addColumnIfNotExists('visits', 'browser_name', 'TEXT');
        addColumnIfNotExists('visits', 'browser_version', 'TEXT');
        addColumnIfNotExists('visits', 'device_type', 'TEXT');
        addColumnIfNotExists('visits', 'max_scroll_depth', 'INTEGER DEFAULT 0');
        addColumnIfNotExists('visits', 'visitor_id', 'TEXT');
        addColumnIfNotExists('visits', 'utm_campaign', 'TEXT');
        addColumnIfNotExists('visits', 'utm_term', 'TEXT');
        addColumnIfNotExists('visits', 'utm_content', 'TEXT');
        addColumnIfNotExists('visits', 'landing_page_url', 'TEXT');
        addColumnIfNotExists('visits', 'screen_resolution', 'TEXT');
        addColumnIfNotExists('visits', 'language', 'TEXT');
        addColumnIfNotExists('visits', 'browser_timezone', 'TEXT');
        addColumnIfNotExists('visits', 'scroll_depth', 'INTEGER DEFAULT 0');
        addColumnIfNotExists('visits', 'max_scroll_depth', 'INTEGER DEFAULT 0');
        addColumnIfNotExists('visits', 'scroll_depth_updated_at', 'DATETIME');
        addColumnIfNotExists('visits', 'device_info', 'TEXT'); // 格式化的设备信息显示
        addColumnIfNotExists('visits', 'is_effective_scroll', 'TEXT DEFAULT \'否\''); // 添加是否有效滚动字段

        // 按钮点击表
        db.run(`CREATE TABLE IF NOT EXISTS button_clicks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          button_id TEXT,
          page_url TEXT,
          click_time DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // 追踪动作表
        db.run(`CREATE TABLE IF NOT EXISTS tracking_actions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          action TEXT,
          data TEXT,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // 追踪转化表
        db.run(`CREATE TABLE IF NOT EXISTS tracking_conversions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          conversion TEXT,
          data TEXT,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // 追踪设置表
        db.run(`CREATE TABLE IF NOT EXISTS tracking_settings (
          key TEXT PRIMARY KEY,
          value TEXT
        )`);

        // 每日统计表
        db.run(`CREATE TABLE IF NOT EXISTS daily_stats (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          stat_date DATE UNIQUE,
          total_visits INTEGER DEFAULT 0,
          unique_visits INTEGER DEFAULT 0,
          button_clicks INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // 时区设置表
        db.run(`CREATE TABLE IF NOT EXISTS timezone_settings (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          timezone TEXT DEFAULT 'UTC',
          country_code TEXT DEFAULT 'UTC',
          country_name TEXT DEFAULT 'UTC (协调世界时)',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // 广告追踪代码配置表
        db.run(`CREATE TABLE IF NOT EXISTS tracking_codes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL CHECK (type IN ('meta_pixel', 'google_analytics', 'google_tag_manager', 'tiktok_pixel', 'twitter_ads', 'linkedin_ads', 'custom')),
          code_id TEXT,
          custom_code TEXT,
          enabled BOOLEAN DEFAULT 1,
          events TEXT DEFAULT '{}',
          config TEXT DEFAULT '{}',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // 创建索引以提高查询性能
        db.run(`CREATE INDEX IF NOT EXISTS idx_tracking_codes_type_enabled 
                ON tracking_codes(type, enabled)`);

        // 初始化默认数据
        initializeDefaultData();
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  });
}

// 初始化默认数据
function initializeDefaultData() {
  // 默认管理员
  db.get("SELECT COUNT(*) as count FROM admin", (err, row) => {
    if (row && row.count === 0) {
      const hashedPassword = bcrypt.hashSync('admin123', 10);
      db.run("INSERT INTO admin (username, password) VALUES (?, ?)", 
             ['admin', hashedPassword]);
    }
  });

  // 默认内容已移除自动回填（不再插入任何默认内容）

  // 默认评论：受环境变量控制（默认不回填）
  if (process.env.SEED_DEFAULT_COMMENTS === 'true') {
    db.get("SELECT COUNT(*) as count FROM comments", (err, row) => {
      if (row && row.count === 0) {
        const comments = [
          ['Michael Johnson', 'I first met Mr. Marcus at a convenience store...', 'https://example.com/avatar1.png'],
          ['Emily Carter', 'I have a market app on my phone...', 'https://example.com/avatar2.png']
        ];
        const stmt = db.prepare("INSERT INTO comments (name, content, avatar) VALUES (?, ?, ?)");
        comments.forEach(comment => stmt.run(comment));
        stmt.finalize();
      }
    });
  }

  // 默认追踪设置
  db.get("SELECT COUNT(*) as count FROM tracking_settings", (err, row) => {
    if (row && row.count === 0) {
      db.run("INSERT INTO tracking_settings (key, value) VALUES (?, ?)", ['meta_pixel_id', '1939740900139172']);
    }
  });

  // 默认时区设置
  db.get("SELECT COUNT(*) as count FROM timezone_settings", (err, row) => {
    if (row && row.count === 0) {
      db.run(`INSERT INTO timezone_settings (timezone, country_code, country_name) 
              VALUES ('UTC', 'UTC', 'UTC (协调世界时)')`);
    }
  });

  // 默认广告追踪配置
  db.get("SELECT COUNT(*) as count FROM tracking_codes", (err, row) => {
    if (row && row.count === 0) {
      const defaultTrackingConfigs = [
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
      
      defaultTrackingConfigs.forEach((config) => {
        stmt.run([
          config.type,
          config.code_id,
          config.custom_code,
          config.enabled,
          config.events,
          config.config
        ]);
      });
      
      stmt.finalize();
    }
  });
}

// 导出数据库实例和初始化方法
module.exports = db;
module.exports.initializeDatabase = initializeDatabase;
