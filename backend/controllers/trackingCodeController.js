const db = require('../models/database');
const { validationResult } = require('express-validator');

/**
 * 广告追踪代码控制器
 * 提供插件化的广告追踪配置管理
 * (已重构为正确的 async/await 模式)
 */

// 辅助函数：将基于回调的db方法Promise化
const dbRun = (sql, params) => new Promise((resolve, reject) => {
  db.run(sql, params, function(err) {
    if (err) reject(err);
    else resolve(this);
  });
});

const dbAll = (sql, params) => new Promise((resolve, reject) => {
  db.all(sql, params, (err, rows) => {
    if (err) reject(err);
    else resolve(rows);
  });
});

const dbGet = (sql, params) => new Promise((resolve, reject) => {
  db.get(sql, params, (err, row) => {
    if (err) reject(err);
    else resolve(row);
  });
});

class TrackingCodeController {
  
  /**
   * 获取所有追踪代码配置
   * GET /api/tracking
   */
  static async getAllTrackingCodes(req, res, next) {
    try {
      const sql = `
        SELECT id, type, code_id, custom_code, enabled, events, config, 
               created_at, updated_at 
        FROM tracking_codes 
        ORDER BY created_at ASC
      `;
      
      const rows = await dbAll(sql, []);
      
      const trackingCodes = rows.map(row => ({
        ...row,
        events: JSON.parse(row.events || '{}'),
        config: JSON.parse(row.config || '{}'),
        enabled: Boolean(row.enabled)
      }));
      
      res.json({
        success: true,
        data: trackingCodes,
        message: '获取追踪代码配置成功'
      });
    } catch (error) {
      console.error('获取追踪代码配置异常:', error);
      res.status(500).json({ success: false, message: '服务器内部错误' });
    }
  }
  
  /**
   * 获取单个追踪代码配置
   * GET /api/tracking/:id
   */
  static async getTrackingCodeById(req, res) {
    try {
      const { id } = req.params;
      const sql = `SELECT * FROM tracking_codes WHERE id = ?`;
      const row = await dbGet(sql, [id]);

      if (!row) {
        return res.status(404).json({ success: false, message: '追踪代码配置不存在' });
      }

      const trackingCode = {
        ...row,
        events: JSON.parse(row.events || '{}'),
        config: JSON.parse(row.config || '{}'),
        enabled: Boolean(row.enabled)
      };

      res.json({ success: true, data: trackingCode, message: '获取追踪代码配置成功' });
    } catch (error) {
      console.error('获取单个追踪代码配置异常:', error);
      res.status(500).json({ success: false, message: '服务器内部错误' });
    }
  }
  
  /**
   * 创建新的追踪代码配置
   * POST /api/tracking
   */
  static async createTrackingCode(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: '输入数据验证失败', errors: errors.array() });
      }
      
      const { type, code_id, custom_code, enabled, events, config } = req.body;
      const validTypes = ['meta_pixel', 'google_analytics', 'google_tag_manager', 'tiktok_pixel', 'twitter_ads', 'linkedin_ads', 'custom'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ success: false, message: '无效的追踪类型' });
      }

      if (type !== 'custom') {
        const existing = await dbGet('SELECT id FROM tracking_codes WHERE type = ?', [type]);
        if (existing) {
          return res.status(400).json({ success: false, message: '该类型的追踪代码配置已存在' });
        }
      }

      const insertSql = `
        INSERT INTO tracking_codes (type, code_id, custom_code, enabled, events, config) 
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      const params = [
        type,
        code_id || null,
        custom_code || null,
        enabled ? 1 : 0,
        JSON.stringify(events || {}),
        JSON.stringify(config || {})
      ];
      
      const result = await dbRun(insertSql, params);
      
      res.status(201).json({ success: true, data: { id: result.lastID }, message: '追踪代码配置创建成功' });
    } catch (error) {
      console.error('创建追踪代码配置异常:', error);
      res.status(500).json({ success: false, message: '服务器内部错误' });
    }
  }
  
  /**
   * 更新追踪代码配置
   * PUT /api/tracking/:id
   */
  static async updateTrackingCode(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: '输入数据验证失败', errors: errors.array() });
      }
      
      const { id } = req.params;
      const { type, code_id, custom_code, enabled, events, config } = req.body;

      const row = await dbGet('SELECT * FROM tracking_codes WHERE id = ?', [id]);
      if (!row) {
        return res.status(404).json({ success: false, message: '追踪代码配置不存在' });
      }

      const updateSql = `
        UPDATE tracking_codes 
        SET type = ?, code_id = ?, custom_code = ?, enabled = ?, 
            events = ?, config = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      const params = [
        type || row.type,
        code_id !== undefined ? code_id : row.code_id,
        custom_code !== undefined ? custom_code : row.custom_code,
        enabled !== undefined ? (enabled ? 1 : 0) : row.enabled,
        JSON.stringify(events || JSON.parse(row.events || '{}')),
        JSON.stringify(config || JSON.parse(row.config || '{}')),
        id
      ];

      await dbRun(updateSql, params);
      
      res.json({ success: true, message: '追踪代码配置更新成功' });
    } catch (error) {
      console.error('更新追踪代码配置异常:', error);
      res.status(500).json({ success: false, message: '服务器内部错误' });
    }
  }
  
  /**
   * 删除追踪代码配置
   * DELETE /api/tracking/:id
   */
  static async deleteTrackingCode(req, res) {
    try {
      const { id } = req.params;
      const result = await dbRun('DELETE FROM tracking_codes WHERE id = ?', [id]);

      if (result.changes === 0) {
        return res.status(404).json({ success: false, message: '追踪代码配置不存在' });
      }

      res.json({ success: true, message: '追踪代码配置删除成功' });
    } catch (error) {
      console.error('删除追踪代码配置异常:', error);
      res.status(500).json({ success: false, message: '服务器内部错误' });
    }
  }
  
  /**
   * 切换单个追踪代码启用状态
   * PUT /api/tracking/:id/toggle
   */
  static async toggleTrackingCode(req, res) {
    try {
      const { id } = req.params;
      const row = await dbGet('SELECT enabled FROM tracking_codes WHERE id = ?', [id]);

      if (!row) {
        return res.status(404).json({ success: false, message: '追踪代码配置不存在' });
      }

      const newEnabled = row.enabled === 1 ? 0 : 1;
      await dbRun('UPDATE tracking_codes SET enabled = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newEnabled, id]);
      
      res.json({
        success: true,
        data: { id: parseInt(id), enabled: newEnabled === 1 },
        message: `追踪代码已${newEnabled === 1 ? '启用' : '禁用'}`
      });
    } catch (error) {
      console.error('切换追踪代码状态异常:', error);
      res.status(500).json({ success: false, message: '服务器内部错误' });
    }
  }

  /**
   * 批量更新追踪代码启用状态
   * POST /api/tracking/batch-toggle
   */
  static async batchToggleTrackingCodes(req, res) {
    try {
      const { enabled } = req.body;
      if (typeof enabled !== 'boolean') {
        return res.status(400).json({ success: false, message: '启用状态必须是布尔值' });
      }

      const result = await dbRun('UPDATE tracking_codes SET enabled = ?, updated_at = CURRENT_TIMESTAMP', [enabled ? 1 : 0]);
      
      res.json({
        success: true,
        data: { updatedCount: result.changes },
        message: `已${enabled ? '启用' : '禁用'}所有追踪代码`
      });
    } catch (error) {
      console.error('批量更新追踪代码状态异常:', error);
      res.status(500).json({ success: false, message: '服务器内部错误' });
    }
  }
  
  /**
   * 获取启用的追踪代码配置（用于前端加载）
   * GET /api/tracking/enabled
   */
  static async getEnabledTrackingCodes(req, res) {
    try {
      const sql = `
        SELECT id, type, code_id, custom_code, events, config 
        FROM tracking_codes 
        WHERE enabled = 1 
        ORDER BY created_at ASC
      `;
      const rows = await dbAll(sql, []);
      
      const trackingCodes = rows.map(row => ({
        ...row,
        events: JSON.parse(row.events || '{}'),
        config: JSON.parse(row.config || '{}')
      }));
      
      res.json({ success: true, data: trackingCodes, message: '获取启用的追踪代码配置成功' });
    } catch (error) {
      console.error('获取启用的追踪代码配置异常:', error);
      res.status(500).json({ success: false, message: '服务器内部错误' });
    }
  }
}

module.exports = TrackingCodeController;
