const db = require('../models/database');
const bcrypt = require('bcryptjs');
const { JWTUtils } = require('../utils/jwtUtils');

module.exports = {
  login: async (req, res) => {
    try {
      const { username, password } = req.body;
      
      // 查询管理员信息
      db.get('SELECT * FROM admin WHERE username = ?', [username], async (err, admin) => {
        if (err) {
          console.error('数据库查询错误:', err);
          return res.status(500).json({ 
            success: false, 
            error: '登录失败，请稍后重试',
            code: 'DATABASE_ERROR'
          });
        }
        
        if (!admin || !bcrypt.compareSync(password, admin.password)) {
          // 记录失败的登录尝试
          console.warn(`登录失败尝试 - 用户名: ${username}, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
          return res.status(401).json({ 
            success: false, 
            error: '无效的用户名或密码',
            code: 'INVALID_CREDENTIALS'
          });
        }

        try {
          // 生成JWT令牌对
          const payload = {
            userId: admin.id,
            username: admin.username
          };
          
          const tokens = JWTUtils.generateTokenPair(payload);
          
          // 记录成功登录
          console.info(`用户登录成功 - 用户名: ${username}, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
          
          // 更新最后登录时间（如果表中有该字段）
          db.run('UPDATE admin SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [admin.id], (updateErr) => {
            if (updateErr) {
              console.warn('更新最后登录时间失败:', updateErr);
            }
          });

          res.json({ 
            success: true,
            message: '登录成功',
            data: {
              user: {
                id: admin.id,
                username: admin.username
              },
              ...tokens
            }
          });
        } catch (tokenError) {
          console.error('生成令牌失败:', tokenError);
          return res.status(500).json({
            success: false,
            error: '登录失败，请稍后重试',
            code: 'TOKEN_GENERATION_ERROR'
          });
        }
      });
    } catch (error) {
      console.error('登录处理异常:', error);
      res.status(500).json({
        success: false,
        error: '服务器内部错误',
        code: 'INTERNAL_ERROR'
      });
    }
  },

  /**
   * 刷新访问令牌
   */
  refreshToken: async (req, res) => {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          error: '缺少刷新令牌',
          code: 'MISSING_REFRESH_TOKEN'
        });
      }

      // 刷新令牌
      const newTokens = JWTUtils.refreshAccessToken(refreshToken);
      
      console.info(`令牌刷新成功 - 用户: ${newTokens.username || 'unknown'}, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
      
      res.json({
        success: true,
        message: '令牌刷新成功',
        data: newTokens
      });
    } catch (error) {
      console.error('刷新令牌失败:', error);
      
      if (error.message.includes('过期') || error.message.includes('无效')) {
        return res.status(401).json({
          success: false,
          error: '刷新令牌无效或已过期，请重新登录',
          code: 'INVALID_REFRESH_TOKEN'
        });
      }
      
      res.status(500).json({
        success: false,
        error: '令牌刷新失败',
        code: 'REFRESH_ERROR'
      });
    }
  },

  /**
   * 登出
   */
  logout: async (req, res) => {
    try {
      // 在实际应用中，这里可以将令牌加入黑名单
      // 目前只是记录登出事件
      const username = req.user ? req.user.username : 'unknown';
      console.info(`用户登出 - 用户名: ${username}, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
      
      res.json({
        success: true,
        message: '登出成功'
      });
    } catch (error) {
      console.error('登出处理异常:', error);
      res.status(500).json({
        success: false,
        error: '登出失败',
        code: 'LOGOUT_ERROR'
      });
    }
  },

  updatePassword: async (req, res) => {
    try {
      const { username, oldPassword, newPassword } = req.body;
      
      // 验证当前用户是否有权限修改该用户的密码
      if (req.user.username !== username) {
        return res.status(403).json({ 
          success: false, 
          error: '无权限修改其他用户的密码',
          code: 'PERMISSION_DENIED'
        });
      }
      
      db.get('SELECT * FROM admin WHERE username = ?', [username], async (err, admin) => {
        if (err) {
          console.error('查询用户信息失败:', err);
          return res.status(500).json({ 
            success: false, 
            error: '密码更新失败，请稍后重试',
            code: 'DATABASE_ERROR'
          });
        }
        
        if (!admin || !bcrypt.compareSync(oldPassword, admin.password)) {
          console.warn(`密码更新失败 - 用户名: ${username}, 原因: 原密码错误, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
          return res.status(401).json({ 
            success: false, 
            error: '原密码不正确',
            code: 'INVALID_OLD_PASSWORD'
          });
        }

        try {
          // 使用更高的加密强度
          const saltRounds = 12;
          const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
          
          db.run('UPDATE admin SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE username = ?', 
            [hashedPassword, username], 
            function(updateErr) {
              if (updateErr) {
                console.error('更新密码失败:', updateErr);
                return res.status(500).json({ 
                  success: false, 
                  error: '密码更新失败，请稍后重试',
                  code: 'UPDATE_ERROR'
                });
              }
              
              console.info(`密码更新成功 - 用户名: ${username}, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
              
              res.json({ 
                success: true, 
                message: '密码更新成功，请使用新密码重新登录' 
              });
            }
          );
        } catch (hashError) {
          console.error('密码加密失败:', hashError);
          return res.status(500).json({
            success: false,
            error: '密码更新失败，请稍后重试',
            code: 'HASH_ERROR'
          });
        }
      });
    } catch (error) {
      console.error('密码更新处理异常:', error);
      res.status(500).json({
        success: false,
        error: '服务器内部错误',
        code: 'INTERNAL_ERROR'
      });
    }
  },

  updateUserInfo: async (req, res) => {
    try {
      const { username, oldPassword, newUsername, newPassword } = req.body;
      
      // 验证当前用户是否有权限修改该用户的信息
      if (req.user.username !== username) {
        return res.status(403).json({ 
          success: false, 
          error: '无权限修改其他用户的信息',
          code: 'PERMISSION_DENIED'
        });
      }
      
      // 检查是否有任何修改
      const hasUsernameChange = newUsername && newUsername.trim() !== '' && newUsername !== username;
      const hasPasswordChange = newPassword && newPassword.trim() !== '';
      
      if (!hasUsernameChange && !hasPasswordChange) {
        return res.status(400).json({
          success: false,
          error: '请至少修改用户名或密码中的一项',
          code: 'NO_CHANGES'
        });
      }
      
      db.get('SELECT * FROM admin WHERE username = ?', [username], async (err, admin) => {
        if (err) {
          console.error('查询用户信息失败:', err);
          return res.status(500).json({ 
            success: false, 
            error: '用户信息更新失败，请稍后重试',
            code: 'DATABASE_ERROR'
          });
        }
        
        if (!admin || !bcrypt.compareSync(oldPassword, admin.password)) {
          console.warn(`用户信息更新失败 - 用户名: ${username}, 原因: 原密码错误, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
          return res.status(401).json({ 
            success: false, 
            error: '原密码不正确',
            code: 'INVALID_OLD_PASSWORD'
          });
        }

        // 如果要修改用户名，检查新用户名是否已存在
        if (hasUsernameChange) {
          db.get('SELECT id FROM admin WHERE username = ? AND id != ?', [newUsername, admin.id], async (checkErr, existingUser) => {
            if (checkErr) {
              console.error('检查用户名重复失败:', checkErr);
              return res.status(500).json({
                success: false,
                error: '用户信息更新失败，请稍后重试',
                code: 'DATABASE_ERROR'
              });
            }
            
            if (existingUser) {
              return res.status(400).json({
                success: false,
                error: '用户名已存在，请选择其他用户名',
                code: 'USERNAME_EXISTS'
              });
            }
            
            // 执行更新
            await performUpdate();
          });
        } else {
          // 只修改密码，直接执行更新
          await performUpdate();
        }
        
        async function performUpdate() {
          try {
            let updateQuery = 'UPDATE admin SET last_login = CURRENT_TIMESTAMP';
            let updateParams = [];
            
            if (hasUsernameChange) {
              updateQuery += ', username = ?';
              updateParams.push(newUsername);
            }
            
            if (hasPasswordChange) {
              // 使用更高的加密强度
              const saltRounds = 12;
              const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
              updateQuery += ', password = ?';
              updateParams.push(hashedPassword);
            }
            
            updateQuery += ' WHERE username = ?';
            updateParams.push(username);
            
            db.run(updateQuery, updateParams, function(updateErr) {
              if (updateErr) {
                console.error('更新用户信息失败:', updateErr);
                return res.status(500).json({ 
                  success: false, 
                  error: '用户信息更新失败，请稍后重试',
                  code: 'UPDATE_ERROR'
                });
              }
              
              const changes = [];
              if (hasUsernameChange) changes.push('用户名');
              if (hasPasswordChange) changes.push('密码');
              
              console.info(`用户信息更新成功 - 原用户名: ${username}, 修改项: ${changes.join('、')}, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
              
              res.json({ 
                success: true, 
                message: `${changes.join('和')}更新成功${hasPasswordChange ? '，请使用新密码重新登录' : ''}`,
                data: {
                  usernameChanged: hasUsernameChange,
                  passwordChanged: hasPasswordChange,
                  newUsername: hasUsernameChange ? newUsername : username
                }
              });
            });
          } catch (hashError) {
            console.error('密码加密失败:', hashError);
            return res.status(500).json({
              success: false,
              error: '用户信息更新失败，请稍后重试',
              code: 'HASH_ERROR'
            });
          }
        }
      });
    } catch (error) {
      console.error('用户信息更新处理异常:', error);
      res.status(500).json({
        success: false,
        error: '服务器内部错误',
        code: 'INTERNAL_ERROR'
      });
    }
  },

  getTimezone: async (req, res) => {
    try {
      db.get('SELECT timezone FROM timezone_settings ORDER BY id DESC LIMIT 1', (err, result) => {
        if (err) {
          console.error('获取时区失败:', err);
          return res.status(500).json({ 
            success: false, 
            error: '获取时区失败，请稍后重试',
            code: 'DATABASE_ERROR'
          });
        }
        
        const timezone = result?.timezone || 'UTC';
        console.info(`时区查询成功 - 当前时区: ${timezone}, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
        
        res.json({ 
          success: true, 
          data: {
            timezone: timezone,
            currentTime: new Date().toISOString()
          }
        });
      });
    } catch (error) {
      console.error('获取时区处理异常:', error);
      res.status(500).json({
        success: false,
        error: '服务器内部错误',
        code: 'INTERNAL_ERROR'
      });
    }
  },

  updateTimezone: async (req, res) => {
    try {
      const { timezone } = req.body;
      const username = req.user ? req.user.username : 'unknown';
      
      // 先删除旧记录，再插入新记录
      db.run('DELETE FROM timezone_settings', (deleteErr) => {
        if (deleteErr) {
          console.error('删除旧时区设置失败:', deleteErr);
          return res.status(500).json({ 
            success: false, 
            error: '时区更新失败，请稍后重试',
            code: 'DELETE_ERROR'
          });
        }
        
        const countryCode = timezone.split('/')[0] || 'UTC';
        const countryName = timezone.replace('_', ' ');
        
        db.run(
          'INSERT INTO timezone_settings (timezone, country_code, country_name, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)', 
          [timezone, countryCode, countryName],
          function(insertErr) {
            if (insertErr) {
              console.error('插入新时区设置失败:', insertErr);
              return res.status(500).json({ 
                success: false, 
                error: '时区更新失败，请稍后重试',
                code: 'INSERT_ERROR'
              });
            }
            
            console.info(`时区更新成功 - 新时区: ${timezone}, 操作用户: ${username}, IP: ${req.ip}, 时间: ${new Date().toISOString()}`);
            
            res.json({ 
              success: true, 
              message: '时区更新成功',
              data: {
                timezone: timezone,
                updatedAt: new Date().toISOString()
              }
            });
          }
        );
      });
    } catch (error) {
      console.error('时区更新处理异常:', error);
      res.status(500).json({
        success: false,
        error: '服务器内部错误',
        code: 'INTERNAL_ERROR'
      });
    }
  },

  /**
   * 获取当前用户信息
   */
  getCurrentUser: async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: '未认证的用户',
          code: 'UNAUTHENTICATED'
        });
      }

      res.json({
        success: true,
        data: {
          id: req.user.userId,
          username: req.user.username,
          loginTime: new Date(req.user.iat * 1000).toISOString(),
          expiryTime: new Date(req.user.exp * 1000).toISOString()
        }
      });
    } catch (error) {
      console.error('获取用户信息异常:', error);
      res.status(500).json({
        success: false,
        error: '服务器内部错误',
        code: 'INTERNAL_ERROR'
      });
    }
  }
};