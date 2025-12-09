const db = require('../models/database');
const { getTimezoneTime } = require('../utils/fileUtils');

module.exports = {
  getTrackingSettings: (req, res) => {
    db.all('SELECT * FROM tracking_settings', (err, settings) => {
      if (err) {
        return res.status(500).json({ success: false, error: '获取追踪设置失败' });
      }
      
      // 将数组格式转换为对象格式
      const settingsObj = {};
      if (settings && settings.length > 0) {
        settings.forEach(setting => {
          // 特殊处理trackingEnabled字段，转换为布尔值
          if (setting.key === 'trackingEnabled') {
            // 处理各种可能的值格式
            const value = setting.value;
            settingsObj[setting.key] = value === '1' || value === 'true' || value === true || value === 1;
          } else {
            settingsObj[setting.key] = setting.value;
          }
        });
      }
      
      res.json({ success: true, settings: settingsObj });
    });
  },

  updateTrackingSettings: (req, res) => {
    const trackingData = req.body;
    
    // 如果是单个key-value对
    if (trackingData.key && trackingData.value !== undefined) {
      db.run(
        'INSERT OR REPLACE INTO tracking_settings (key, value) VALUES (?, ?)',
        [trackingData.key, trackingData.value],
        function(err) {
          if (err) {
            return res.status(500).json({ success: false, error: '追踪设置更新失败' });
          }
          res.json({ success: true, message: '追踪设置更新成功' });
        }
      );
    } else {
      // 处理多个设置项
      const keys = Object.keys(trackingData);
      let completed = 0;
      let hasError = false;
      
      if (keys.length === 0) {
        return res.json({ success: true, message: '没有设置需要更新' });
      }
      
      keys.forEach(key => {
        // 特殊处理trackingEnabled字段，确保存储为正确的布尔值
        let value = trackingData[key];
        if (key === 'trackingEnabled') {
          value = value === true || value === 'true' || value === '1' ? '1' : '0';
        }
        db.run(
          'INSERT OR REPLACE INTO tracking_settings (key, value) VALUES (?, ?)',
          [key, value],
          function(err) {
            completed++;
            if (err && !hasError) {
              hasError = true;
              return res.status(500).json({ success: false, error: '追踪设置更新失败' });
            }
            
            if (completed === keys.length && !hasError) {
              res.json({ success: true, message: '追踪设置更新成功' });
            }
          }
        );
      });
    }
  },

  trackAction: async (req, res) => {
    const { action, data } = req.body;
    
    // 获取当前时区设置
    const getCurrentTimezone = () => {
      return new Promise((resolve) => {
        db.get('SELECT timezone FROM timezone_settings ORDER BY id DESC LIMIT 1', (err, result) => {
          if (err) {
            console.error('获取时区设置失败:', err);
            resolve('UTC');
          } else {
            resolve(result?.timezone || 'UTC');
          }
        });
      });
    };
    
    const currentTimezone = await getCurrentTimezone();
    const timezoneTime = getTimezoneTime(currentTimezone);
    
    db.run(
      'INSERT INTO tracking_actions (action, data, timestamp) VALUES (?, ?, ?)',
      [action, JSON.stringify(data), timezoneTime.fullTime],
      function(err) {
        if (err) {
          return res.status(500).json({ error: '动作追踪失败' });
        }
        res.json({ message: '动作追踪成功' });
      }
    );
  },

  trackConversion: async (req, res) => {
    const { conversion, data } = req.body;
    
    // 获取当前时区设置
    const getCurrentTimezone = () => {
      return new Promise((resolve) => {
        db.get('SELECT timezone FROM timezone_settings ORDER BY id DESC LIMIT 1', (err, result) => {
          if (err) {
            console.error('获取时区设置失败:', err);
            resolve('UTC');
          } else {
            resolve(result?.timezone || 'UTC');
          }
        });
      });
    };
    
    const currentTimezone = await getCurrentTimezone();
    const timezoneTime = getTimezoneTime(currentTimezone);
    
    db.run(
      'INSERT INTO tracking_conversions (conversion, data, timestamp) VALUES (?, ?, ?)',
      [conversion, JSON.stringify(data), timezoneTime.fullTime],
      function(err) {
        if (err) {
          return res.status(500).json({ error: '转化追踪失败' });
        }
        res.json({ message: '转化追踪成功' });
      }
    );
  }
};