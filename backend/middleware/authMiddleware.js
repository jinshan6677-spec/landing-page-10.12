const { JWTUtils } = require('../utils/jwtUtils');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

/**
 * JWT认证中间件
 * 验证请求中的JWT令牌并设置用户信息
 */
const authenticateToken = (req, res, next) => {
  try {
    // 从请求头中提取令牌
    const token = JWTUtils.extractTokenFromHeader(req);
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: '访问被拒绝：缺少认证令牌',
        code: 'MISSING_TOKEN'
      });
    }

    // 验证令牌
    const decoded = JWTUtils.verifyToken(token, 'access');
    
    // 将用户信息添加到请求对象
    req.user = {
      userId: decoded.userId,
      username: decoded.username,
      iat: decoded.iat,
      exp: decoded.exp
    };

    // 检查令牌是否即将过期，如果是则在响应头中添加提示
    if (JWTUtils.isTokenExpiringSoon(token)) {
      res.set('X-Token-Refresh-Needed', 'true');
    }

    next();
  } catch (error) {
    console.error('JWT认证失败:', error.message);
    
    // 根据错误类型返回不同的状态码和消息
    if (error.message.includes('过期')) {
      return res.status(401).json({
        success: false,
        error: '令牌已过期，请重新登录',
        code: 'TOKEN_EXPIRED'
      });
    } else if (error.message.includes('无效')) {
      return res.status(401).json({
        success: false,
        error: '无效的认证令牌',
        code: 'INVALID_TOKEN'
      });
    } else {
      return res.status(401).json({
        success: false,
        error: '认证失败',
        code: 'AUTH_FAILED'
      });
    }
  }
};

/**
 * 可选的JWT认证中间件
 * 如果有令牌则验证，没有令牌则继续执行
 */
const optionalAuth = (req, res, next) => {
  try {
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
    
    next();
  } catch (error) {
    // 可选认证失败时不阻止请求，但记录日志
    console.warn('可选认证失败:', error.message);
    next();
  }
};

/**
 * 管理员权限验证中间件
 * 需要先通过JWT认证
 */
const requireAdmin = (req, res, next) => {
  // 检查是否已通过JWT认证
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: '需要管理员权限',
      code: 'ADMIN_REQUIRED'
    });
  }

  // 这里可以添加更多的管理员权限检查逻辑
  // 目前所有通过JWT认证的用户都被视为管理员
  next();
};

/**
 * 登录限流中间件
 * 防止暴力破解攻击
 */
const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 5, // 最多5次尝试
  message: {
    success: false,
    error: '登录尝试次数过多，请15分钟后再试',
    code: 'TOO_MANY_ATTEMPTS'
  },
  standardHeaders: true,
  legacyHeaders: false,
  // 根据IP和用户名组合限流 - 使用ipKeyGenerator处理IPv6
  keyGenerator: (req) => {
    const baseKey = ipKeyGenerator(req);
    return `${baseKey}-${req.body.username || 'unknown'}`;
  },
  // 成功登录后重置计数器
  skipSuccessfulRequests: true
});

/**
 * API限流中间件
 * 防止API滥用
 */
const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 100, // 最多100次请求
  message: {
    success: false,
    error: 'API请求频率过高，请稍后再试',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * 刷新令牌限流中间件
 */
const refreshTokenRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 10, // 最多10次刷新
  message: {
    success: false,
    error: '令牌刷新频率过高，请稍后再试',
    code: 'REFRESH_RATE_LIMIT'
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  authenticateToken,
  optionalAuth,
  requireAdmin,
  loginRateLimit,
  apiRateLimit,
  refreshTokenRateLimit
};