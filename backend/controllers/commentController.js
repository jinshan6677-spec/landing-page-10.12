const db = require('../models/database');
const { generateStaticFiles, getTimezoneTime } = require('../utils/fileUtils');
const { Logger } = require('../utils/logger');

module.exports = {
  getAllComments: async (req, res) => {
    try {
      Logger.database('SELECT', 'comments', {
        operation: '获取所有评论',
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      const comments = await new Promise((resolve, reject) => {
        db.all('SELECT * FROM comments ORDER BY id DESC', (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });

      Logger.info('评论列表获取成功', {
        commentsCount: comments.length,
        ip: req.ip
      });

      res.json({
        success: true,
        data: comments
      });
    } catch (err) {
      Logger.error('获取评论列表失败', {
        error: err.message,
        stack: err.stack,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      res.status(500).json({
        success: false,
        message: '获取评论列表失败'
      });
    }
  },

  getComment: async (req, res) => {
    try {
      const commentId = req.params.id;
      
      Logger.database('SELECT', 'comments', {
        operation: '获取单个评论',
        commentId,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      const comment = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM comments WHERE id = ?', [commentId], (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });

      if (!comment) {
        Logger.warn('评论不存在', {
          commentId,
          ip: req.ip
        });
        return res.status(404).json({ 
          success: false, 
          message: '评论不存在' 
        });
      }

      Logger.info('评论获取成功', {
        commentId,
        commentAuthor: comment.name,
        ip: req.ip
      });

      res.json({
        success: true,
        data: comment
      });
    } catch (err) {
      Logger.error('获取评论失败', {
        error: err.message,
        stack: err.stack,
        commentId: req.params.id,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      res.status(500).json({ 
        success: false, 
        message: '获取评论失败',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
      });
    }
  },

  updateComment: async (req, res) => {
    console.log('更新评论请求:', req.body);
    console.log('上传的文件:', req.file);
    
    const { content, name } = req.body;
    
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
    
    // 处理头像路径
    let updateFields = ['content = ?', 'name = ?', 'updated_at = ?'];
    let params = [content, name, timezoneTime.fullTime];
    
    if (req.file) {
      // 如果上传了新头像，更新头像路径
      const avatarPath = `/uploads/${req.file.filename}`;
      updateFields.push('avatar = ?');
      params.push(avatarPath);
      console.log('更新头像路径:', avatarPath);
    }
    
    params.push(req.params.id); // 添加WHERE条件的参数
    
    const sql = `UPDATE comments SET ${updateFields.join(', ')} WHERE id = ?`;
    console.log('执行SQL:', sql, '参数:', params);
    
    db.run(sql, params, function(err) {
      if (err) {
        console.error('评论更新失败:', err);
        return res.status(500).json({ success: false, error: '评论更新失败' });
      }
      console.log('评论更新成功，影响行数:', this.changes);
      // 更新静态文件
      generateStaticFiles();
      res.json({ success: true, message: '评论更新成功' });
    });
  },

  createComment: async (req, res) => {
    console.log('创建评论请求:', req.body);
    console.log('上传的文件:', req.file);
    
    const { content, name } = req.body;
    const author = name || '匿名用户';
    
    // 处理头像路径
    let avatarPath = '/assets/default-avatar.png';
    if (req.file) {
      avatarPath = `/uploads/${req.file.filename}`;
    }
    
    console.log('准备插入评论:', { author, content, avatarPath });
    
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
      'INSERT INTO comments (name, content, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [author, content, avatarPath, timezoneTime.fullTime, timezoneTime.fullTime],
      function(err) {
        if (err) {
          console.error('评论创建错误:', err);
          return res.status(500).json({ success: false, error: '评论创建失败', details: err.message });
        }
        console.log('评论创建成功, ID:', this.lastID);
        // 更新静态文件
        generateStaticFiles();
        res.json({ success: true, id: this.lastID, message: '评论创建成功' });
      }
    );
  },

  deleteComment: (req, res) => {
    db.run('DELETE FROM comments WHERE id = ?', [req.params.id], function(err) {
      if (err) {
        return res.status(500).json({ success: false, error: '评论删除失败' });
      }
      // 更新静态文件
      generateStaticFiles();
      res.json({ success: true, message: '评论删除成功' });
    });
  }
};