const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../models/database');
const IPDetector = require('./ipDetector');

// 静态文件目录
const staticDir = path.join(__dirname, '../../frontend/static');
const staticImagesDir = path.join(staticDir, 'images');

// 确保静态目录存在
function ensureStaticDir() {
  if (!fs.existsSync(staticDir)) {
    fs.mkdirSync(staticDir, { recursive: true });
  }
  if (!fs.existsSync(staticImagesDir)) {
    fs.mkdirSync(staticImagesDir, { recursive: true });
  }
}

// 生成静态文件
function generateStaticFiles() {
  ensureStaticDir();
  console.log('开始生成静态文件...');
  
  // 生成内容静态文件（即使没有内容记录也生成空文件）
  db.get('SELECT * FROM content WHERE id = 1', (err, content) => {
    if (!err && content) {
      if (content.main_image) {
        const originalImagePath = path.join(__dirname, '../../', content.main_image);
        const webpImagePath = originalImagePath.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp');

        if (fs.existsSync(webpImagePath)) {
          const webpImageDest = path.join(staticImagesDir, path.basename(webpImagePath));
          fs.copyFileSync(webpImagePath, webpImageDest);
        } else if (fs.existsSync(originalImagePath)) {
          const originalImageDest = path.join(staticImagesDir, path.basename(content.main_image));
          fs.copyFileSync(originalImagePath, originalImageDest);
        }
      }

      if (content.secondary_image) {
        const originalImagePath = path.join(__dirname, '../../', content.secondary_image);
        const webpImagePath = originalImagePath.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp');

        if (fs.existsSync(webpImagePath)) {
          const webpImageDest = path.join(staticImagesDir, path.basename(webpImagePath));
          fs.copyFileSync(webpImagePath, webpImageDest);
        } else if (fs.existsSync(originalImagePath)) {
          const originalImageDest = path.join(staticImagesDir, path.basename(content.secondary_image));
          fs.copyFileSync(originalImagePath, originalImageDest);
        }
      }
    }

    const contentData = {
      title: content?.title || '',
      subtitle: content?.subtitle || '',
      socialProofText: content?.social_proof_text || '',
      storyText: content?.story || '',
      storyPart1: content?.story_part_1 || '',
      storyPart2: content?.story_part_2 || '',
      mainImage: content?.main_image ? `/static/images/${path.basename(content.main_image).replace(/\.(jpg|jpeg|png|gif)$/i, '.webp')}` : '',
      secondaryImage: content?.secondary_image ? `/static/images/${path.basename(content.secondary_image).replace(/\.(jpg|jpeg|png|gif)$/i, '.webp')}` : '',
      whatsappLink: content?.whatsapp_link || '',
      facebookLink: content?.facebook_link || '',
      linkedinLink: content?.linkedin_link || '',
      twitterLink: content?.twitter_link || ''
    };
    fs.writeFileSync(path.join(staticDir, 'content.json'), JSON.stringify(contentData, null, 2), 'utf8');
    console.log('内容静态文件生成完成（包含空内容处理）');
  });

  // 生成评论静态文件
  db.all('SELECT * FROM comments ORDER BY created_at DESC', (err, comments) => {
    if (!err && comments) {
      // 复制评论头像到静态目录（检查WebP版本）
      comments.forEach(comment => {
        if (comment.avatar && comment.avatar.startsWith('/uploads/')) {
          const originalAvatarSrc = path.join(__dirname, '../', comment.avatar);
          const webpAvatarSrc = originalAvatarSrc.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp');

          // 优先使用WebP版本
          if (fs.existsSync(webpAvatarSrc)) {
            const webpAvatarDest = path.join(staticImagesDir, path.basename(webpAvatarSrc));
            fs.copyFileSync(webpAvatarSrc, webpAvatarDest);
            console.log(`复制WebP头像文件: ${webpAvatarSrc} -> ${webpAvatarDest}`);
          } else if (fs.existsSync(originalAvatarSrc)) {
            const avatarDest = path.join(staticImagesDir, path.basename(comment.avatar));
            fs.copyFileSync(originalAvatarSrc, avatarDest);
            console.log(`复制原始头像文件: ${comment.avatar} -> ${avatarDest}`);
          } else {
            console.log(`头像文件不存在: ${originalAvatarSrc} 或 ${webpAvatarSrc}`);
          }
        }
      });
      
      const commentsData = comments.map(comment => ({
        id: comment.id,
        name: comment.name,
        content: comment.content,
        created_at: comment.created_at,
        avatar: comment.avatar ?
          (comment.avatar.endsWith('.webp') ?
            `/static/images/${path.basename(comment.avatar)}` :
            `/static/images/${path.basename(comment.avatar).replace(/\.(jpg|jpeg|png|gif)$/i, '.webp')}`) :
          '/assets/default-avatar.svg'
      }));
      fs.writeFileSync(path.join(staticDir, 'comments.json'), JSON.stringify(commentsData, null, 2), 'utf8');
      console.log('评论静态文件生成完成');
    }
  });
}

// 初始化IP检测器实例
const ipDetector = new IPDetector();

// 生成设备指纹（使用真实IP）
async function generateFingerprint(req) {
  const ipResult = await getRealClientIp(req);
  const ip = ipResult.realIP || '127.0.0.1';
  const userAgent = req.get('User-Agent') || '';
  const acceptLanguage = req.get('Accept-Language') || '';
  const acceptEncoding = req.get('Accept-Encoding') || '';
  
  return crypto.createHash('sha256')
    .update(ip + userAgent + acceptLanguage + acceptEncoding)
    .digest('hex');
}

// 获取真实IP地址（专业级检测）
async function getRealClientIp(req) {
  try {
    const detectionResult = await ipDetector.extractRealIP(req);
    
    // 记录IP检测日志（用于调试和监控）
    console.log('IP检测结果:', {
      realIP: detectionResult.realIP,
      confidence: detectionResult.confidence,
      method: detectionResult.method,
      warnings: detectionResult.warnings
    });
    
    return detectionResult;
  } catch (error) {
    console.error('IP检测失败:', error);
    // 降级到简单IP获取
    return {
      realIP: getClientIpFallback(req),
      confidence: 20,
      method: 'fallback',
      warnings: ['IP检测器失败，使用后备方案']
    };
  }
}

// 后备IP获取方法（保留原有逻辑）
function getClientIpFallback(req) {
  return req.headers['x-forwarded-for'] || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
         '127.0.0.1';
}

// 兼容性：保持原有函数名
function getClientIp(req) {
  return getClientIpFallback(req);
}

// 简化IP地址处理
function normalizeIp(ip) {
  if (ip.startsWith('::ffff:')) {
    return ip.substring(7);
  }
  if (ip === '::1') {
    return '127.0.0.1';
  }
  return ip;
}

// 时区转换函数
function getTimezoneTime(timezone = 'UTC', date = null) {
  const now = date || new Date();
  
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    
    const parts = formatter.formatToParts(now);
    const date = parts.find(part => part.type === 'year').value + '-' +
                parts.find(part => part.type === 'month').value + '-' +
                parts.find(part => part.type === 'day').value;
    const time = parts.find(part => part.type === 'hour').value + ':' +
                parts.find(part => part.type === 'minute').value + ':' +
                parts.find(part => part.type === 'second').value;
    
    return {
      fullTime: `${date} ${time}`,  // SQLite兼容格式：YYYY-MM-DD HH:MM:SS
      date: date,
      time: time
    };
  } catch (error) {
    console.error('时区转换错误:', error);
    // 确保错误时也返回SQLite兼容格式
    const isoString = now.toISOString();
    const datePart = isoString.split('T')[0];
    const timePart = isoString.split('T')[1].split('.')[0];
    const sqliteFormat = `${datePart} ${timePart}`;
    
    return {
      fullTime: sqliteFormat,  // SQLite兼容格式：YYYY-MM-DD HH:MM:SS
      date: datePart,
      time: timePart
    };
  }
}

module.exports = {
  generateStaticFiles,
  generateFingerprint,
  getClientIp,
  getRealClientIp,
  getClientIpFallback,
  normalizeIp,
  getTimezoneTime,
  ipDetector
};
