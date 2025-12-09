const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
require('dotenv').config();
const { initializeDatabase } = require('./models/database');
const router = require('./routes');
const { handleUploadError } = require('./middlewares/uploadMiddleware');
const { generateStaticFiles } = require('./utils/fileUtils');
const { Logger } = require('./utils/logger');
const { errorLogger } = require('./middleware/loggingMiddleware');
const { SECURITY_HEADERS } = require('./config/security');
const { createIdentityBasedLimiter, speedLimiter } = require('./middlewares/rateLimitMiddleware');
const { securityCheck } = require('./middlewares/validationMiddleware');
const cdnConfig = require('./config/cdn');

const app = express();

// 启用Gzip/Brotli压缩 - 必须在其他中间件之前
app.use(compression({
  // 压缩级别 (1-9, 6为默认值)
  level: 6,
  // 压缩阈值，小于此大小的响应不压缩
  threshold: 1024,
  // 仅压缩这些MIME类型
  filter: (req, res) => {
    // 不压缩图片和视频文件（已经压缩过的格式）
    if (req.headers['x-no-compression']) {
      return false;
    }

    const contentType = res.getHeader('content-type') || '';

    // 压缩文本类型的内容
    return /text|json|javascript|css|xml|html/.test(contentType);
  }
}));

// 安全中间件
app.use(helmet(SECURITY_HEADERS.helmet));

// CORS配置
app.use(cors(SECURITY_HEADERS.cors));

// CDN和缓存中间件
app.use(cdnConfig.staticResourceMiddleware());

// 静态文件服务（在频率限制之前，避免图片等静态资源受限）
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 提供CDN URL助手函数给模板和客户端
app.use((req, res, next) => {
  res.locals.cdn = cdnConfig.generateUrlHelpers();
  res.locals.cdnStats = cdnConfig.getCDNStats();
  next();
});

// 应用智能限流中间件 - 根据用户身份动态选择限流策略
app.use(createIdentityBasedLimiter());
app.use(speedLimiter);

// 安全检查中间件
app.use(securityCheck);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 管理界面静态文件服务 - 仅在开发环境且明确启用时提供
if (process.env.NODE_ENV === 'development' && process.env.ENABLE_ADMIN_ON_BACKEND === 'true') {
  Logger.warn('开发环境：后端提供管理界面静态文件服务（不推荐）');
  app.use('/admin', express.static(path.join(__dirname, '../frontend/admin')));
}

// 设置客户端IP获取 - 使用更安全的trust proxy配置
// 在生产环境中，应该指定具体的代理IP地址或数量
if (process.env.NODE_ENV === 'production') {
  // 生产环境：只信任第一个代理（如Nginx、CloudFlare等）
  app.set('trust proxy', 1);
} else {
  // 开发环境：信任本地代理
  app.set('trust proxy', 'loopback');
}

// 初始化应用
async function initializeApp() {
  await initializeDatabase();
  await generateStaticFiles();
  
  // 路由挂载
  app.use(router);

  // 错误处理中间件
  app.use(handleUploadError);
  app.use(errorLogger);
  
  // 全局错误处理
  app.use((err, req, res, next) => {
    // 如果错误已经被处理，直接返回
    if (res.headersSent) {
      return next(err);
    }
    
    // 根据错误类型返回不同的状态码
    let statusCode = 500;
    let message = '服务器内部错误';
    
    if (err.name === 'ValidationError') {
      statusCode = 400;
      message = '输入数据验证失败';
    } else if (err.name === 'UnauthorizedError') {
      statusCode = 401;
      message = '未授权访问';
    } else if (err.name === 'ForbiddenError') {
      statusCode = 403;
      message = '禁止访问';
    } else if (err.name === 'NotFoundError') {
      statusCode = 404;
      message = '资源未找到';
    }
    
    res.status(statusCode).json({
      success: false,
      message,
      error: process.env.NODE_ENV === 'development' ? err.message : undefined,
      timestamp: new Date().toISOString()
    });
  });

  return app;
}

module.exports = initializeApp;