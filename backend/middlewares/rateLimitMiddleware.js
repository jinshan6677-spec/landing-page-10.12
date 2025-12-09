/**
 * 限流中间件
 * 防止API滥用、暴力攻击和DDoS攻击
 */

const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const { RATE_LIMIT_CONFIG } = require('../config/security');
const { Logger } = require('../utils/logger');

/**
 * 创建限流存储（内存存储）
 */
class MemoryStore {
  constructor() {
    this.hits = new Map();
    this.resetTime = new Map();
  }

  incr(key, cb) {
    const now = Date.now();
    const resetTime = this.resetTime.get(key);
    
    // 如果超过重置时间，清除计数
    if (resetTime && now > resetTime) {
      this.hits.delete(key);
      this.resetTime.delete(key);
    }
    
    const hits = (this.hits.get(key) || 0) + 1;
    this.hits.set(key, hits);
    
    // 设置重置时间（如果还没有）
    if (!this.resetTime.has(key)) {
      this.resetTime.set(key, now + RATE_LIMIT_CONFIG.api.windowMs);
    }
    
    const timeToReset = Math.max(0, this.resetTime.get(key) - now);
    
    // 返回正确的格式 - 使用Date对象
    cb(null, hits, new Date(Date.now() + timeToReset));
  }

  decrement(key) {
    const hits = this.hits.get(key) || 0;
    if (hits > 0) {
      this.hits.set(key, hits - 1);
    }
  }

  resetKey(key) {
    this.hits.delete(key);
    this.resetTime.delete(key);
  }

  resetAll() {
    this.hits.clear();
    this.resetTime.clear();
  }
}

// 创建存储实例
const store = new MemoryStore();

/**
 * 自定义限流处理函数
 */
const rateLimitHandler = (req, res) => {
  const clientInfo = {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    url: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  };
  
  Logger.warn('限流触发', clientInfo);
  
  res.status(429).json({
    success: false,
    message: 'API请求过于频繁，请稍后再试',
    retryAfter: Math.ceil(req.rateLimit.resetTime / 1000),
    limit: req.rateLimit.limit,
    remaining: req.rateLimit.remaining
  });
};

/**
 * 跳过限流的条件
 */
const skipSuccessfulRequests = (req, res) => {
  // 只对失败的请求计数
  return res.statusCode < 400;
};

const skipFailedRequests = (req, res) => {
  // 只对成功的请求计数
  return res.statusCode >= 400;
};

/**
 * 生成限流键 - 使用express-rate-limit的ipKeyGenerator正确处理IPv6
 */
const keyGenerator = (req) => {
  try {
    // 使用express-rate-limit的ipKeyGenerator处理IPv6地址
    const baseKey = ipKeyGenerator(req);
    
    // 如果是登录请求，加入用户名
    if (req.body && req.body.username) {
      const cleanUsername = String(req.body.username).replace(/[^a-zA-Z0-9_-]/g, '_');
      return `${baseKey}_${cleanUsername}`;
    }
    
    // 如果用户已登录，使用用户ID
    if (req.user && req.user.id) {
      return `user_${req.user.id}`;
    }
    
    return baseKey;
  } catch (error) {
    Logger.error('生成限流键失败', { error: error.message });
    return 'error_fallback';
  }
};

/**
 * 登录限流
 */
const loginLimiter = rateLimit({
  windowMs: RATE_LIMIT_CONFIG.login.windowMs,
  max: RATE_LIMIT_CONFIG.login.max,
  message: RATE_LIMIT_CONFIG.login.message,
  standardHeaders: RATE_LIMIT_CONFIG.login.standardHeaders,
  legacyHeaders: RATE_LIMIT_CONFIG.login.legacyHeaders,
  keyGenerator,
  handler: rateLimitHandler,
  skip: skipSuccessfulRequests // 只对失败的登录计数
});

/**
 * 管理员登录限流（更宽松）
 */
const adminLoginLimiter = rateLimit({
  windowMs: RATE_LIMIT_CONFIG.adminLogin.windowMs,
  max: RATE_LIMIT_CONFIG.adminLogin.max,
  message: RATE_LIMIT_CONFIG.adminLogin.message,
  standardHeaders: RATE_LIMIT_CONFIG.adminLogin.standardHeaders,
  legacyHeaders: RATE_LIMIT_CONFIG.adminLogin.legacyHeaders,
  keyGenerator,
  handler: rateLimitHandler,
  skip: skipSuccessfulRequests // 只对失败的登录计数
});

/**
 * API限流
 */
const apiLimiter = rateLimit({
  windowMs: RATE_LIMIT_CONFIG.api.windowMs,
  max: RATE_LIMIT_CONFIG.api.max,
  message: RATE_LIMIT_CONFIG.api.message,
  standardHeaders: RATE_LIMIT_CONFIG.api.standardHeaders,
  legacyHeaders: RATE_LIMIT_CONFIG.api.legacyHeaders,
  handler: rateLimitHandler
});

/**
 * 管理员API限流（更宽松）
 */
const adminApiLimiter = rateLimit({
  windowMs: RATE_LIMIT_CONFIG.adminApi.windowMs,
  max: RATE_LIMIT_CONFIG.adminApi.max,
  message: RATE_LIMIT_CONFIG.adminApi.message,
  standardHeaders: RATE_LIMIT_CONFIG.adminApi.standardHeaders,
  legacyHeaders: RATE_LIMIT_CONFIG.adminApi.legacyHeaders,
  keyGenerator,
  handler: rateLimitHandler
});

/**
 * 严格限流（敏感操作）
 */
const strictLimiter = rateLimit({
  windowMs: RATE_LIMIT_CONFIG.strict.windowMs,
  max: RATE_LIMIT_CONFIG.strict.max,
  message: RATE_LIMIT_CONFIG.strict.message,
  standardHeaders: RATE_LIMIT_CONFIG.strict.standardHeaders,
  legacyHeaders: RATE_LIMIT_CONFIG.strict.legacyHeaders,
  keyGenerator,
  handler: rateLimitHandler
});

/**
 * 创建自定义限流器
 */
const createCustomLimiter = (options) => {
  const {
    windowMs = 15 * 60 * 1000,
    max = 100,
    message = '请求过于频繁，请稍后再试',
    skipSuccessful = false,
    skipFailed = false
  } = options;
  
  return rateLimit({
    windowMs,
    max,
    message,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator,
    handler: rateLimitHandler,
    skip: skipSuccessful ? skipSuccessfulRequests : undefined
  });
};

/**
 * 基于用户的限流
 */
const userBasedLimiter = (maxRequests = 1000, windowMs = 60 * 60 * 1000) => {
  return rateLimit({
    windowMs,
    max: maxRequests,
    message: '用户请求过于频繁，请稍后再试',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // 优先使用用户ID，否则使用IP
      return req.user ? `user:${req.user.id}` : `ip:${req.ip}`;
    },
    handler: rateLimitHandler
  });
};

/**
 * 慢速限流（Slow down）
 * 逐渐增加响应延迟而不是直接拒绝请求
 */
const slowDown = require('express-slow-down');

const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15分钟
  delayAfter: 50, // 50次请求后开始延迟
  delayMs: () => 500, // 每次增加500ms延迟（新格式）
  maxDelayMs: 20000, // 最大延迟20秒
  keyGenerator: (req) => {
    try {
      // 使用express-rate-limit的ipKeyGenerator处理IPv6地址
      const baseKey = ipKeyGenerator(req);
      
      // 确保baseKey是字符串
      const keyString = typeof baseKey === 'string' ? baseKey : String(baseKey);
      
      // 清理特殊字符
      const cleanKey = keyString.replace(/[^a-zA-Z0-9_-]/g, '_');
      return cleanKey || 'fallback_key';
    } catch (error) {
      Logger.error('生成速度限制键失败', { error: error.message, ip: req.ip });
      return 'error_fallback_key';
    }
  }
});

/**
 * 清理过期的限流记录
 */
const cleanupExpiredRecords = () => {
  const now = Date.now();
  
  for (const [key, resetTime] of store.resetTime.entries()) {
    if (now > resetTime) {
      store.hits.delete(key);
      store.resetTime.delete(key);
    }
  }
  
  Logger.debug('清理过期限流记录', {
    remainingKeys: store.hits.size
  });
};

// 定期清理过期记录（每5分钟）
setInterval(cleanupExpiredRecords, 5 * 60 * 1000);

/**
 * 获取限流状态
 */
const getRateLimitStatus = (req, res, next) => {
  const key = keyGenerator(req);
  const hits = store.hits.get(key) || 0;
  const resetTime = store.resetTime.get(key);
  
  req.rateLimitStatus = {
    hits,
    resetTime,
    remaining: Math.max(0, RATE_LIMIT_CONFIG.api.max - hits),
    resetIn: resetTime ? Math.max(0, resetTime - Date.now()) : 0
  };
  
  next();
};

/**
 * 重置特定键的限流
 */
const resetRateLimit = (key) => {
  store.resetKey(key);
  Logger.info('重置限流', { key });
};

/**
 * 重置所有限流
 */
const resetAllRateLimits = () => {
  store.resetAll();
  Logger.info('所有限流记录已重置');
};

/**
 * 智能限流中间件
 * 根据用户身份自动选择合适的限流策略
 */
const smartRateLimit = (req, res, next) => {
  // 检查是否是管理员相关路由
  const isAdminRoute = req.path.includes('/admin/') || 
                      req.path.includes('/api/admin/') || 
                      req.path.includes('/api/tracking') ||
                      req.path.includes('/api/upload');
  
  // 检查用户是否已认证为管理员
  const isAuthenticatedAdmin = req.user && req.user.username === 'admin';
  
  // 如果是已认证的管理员访问管理员路由，使用管理员限流器
  if (isAdminRoute && isAuthenticatedAdmin) {
    Logger.debug(`应用管理员限流器: ${req.path}, 用户: ${req.user.username}`);
    return adminApiLimiter(req, res, next);
  }
  
  // 如果是管理员路由但未认证，或者是普通路由，使用普通限流器
  Logger.debug(`应用普通限流器: ${req.path}, 认证状态: ${!!req.user}`);
  return apiLimiter(req, res, next);
};

/**
 * 创建基于身份的动态限流中间件
 */
const createIdentityBasedLimiter = () => {
  return (req, res, next) => {
    // 先尝试从JWT token中提取用户信息（如果存在）
    try {
      const { JWTUtils } = require('../utils/jwtUtils');
      const token = JWTUtils.extractTokenFromHeader(req);
      
      if (token) {
        const decoded = JWTUtils.verifyToken(token, 'access');
        req.user = {
          userId: decoded.userId,
          username: decoded.username,
          iat: decoded.iat,
          exp: decoded.exp
        };
      }
    } catch (error) {
      // 如果token无效，继续使用普通限流
      Logger.debug('Token验证失败，使用普通限流策略');
    }
    
    // 应用智能限流
    return smartRateLimit(req, res, next);
  };
};

module.exports = {
  loginLimiter,
  adminLoginLimiter,
  apiLimiter,
  adminApiLimiter,
  strictLimiter,
  speedLimiter,
  createCustomLimiter,
  userBasedLimiter,
  smartRateLimit,
  createIdentityBasedLimiter,
  getRateLimitStatus,
  resetRateLimit,
  resetAllRateLimits,
  cleanupExpiredRecords
};