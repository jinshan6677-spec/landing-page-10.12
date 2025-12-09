/**
 * 安全配置文件
 * 定义应用的安全策略和配置
 */

/**
 * 密码策略配置
 */
const PASSWORD_POLICY = {
  // 最小长度
  minLength: 8,
  // 最大长度
  maxLength: 128,
  // 必须包含大写字母
  requireUppercase: true,
  // 必须包含小写字母
  requireLowercase: true,
  // 必须包含数字
  requireNumbers: true,
  // 必须包含特殊字符
  requireSpecialChars: true,
  // 特殊字符列表
  specialChars: '!@#$%^&*()_+-=[]{}|;:,.<>?',
  // 不能包含常见弱密码
  forbiddenPasswords: [
    'password', '123456', '123456789', 'qwerty', 'abc123',
    'password123', 'admin', 'root', 'user', 'guest',
    '111111', '000000', '123123', 'qwerty123', 'password1'
  ],
  // 不能包含用户名
  forbidUserName: true,
  // 密码历史记录数量（防止重复使用）
  historyCount: 5
};

/**
 * JWT配置
 */
const JWT_CONFIG = {
  // 访问令牌过期时间（15分钟）
  accessTokenExpiry: '15m',
  // 刷新令牌过期时间（7天）
  refreshTokenExpiry: '7d',
  // 发行者
  issuer: 'landing-page-app',
  // 受众
  audience: 'landing-page-users',
  // 算法
  algorithm: 'HS256'
};

/**
 * 限流配置
 */
const RATE_LIMIT_CONFIG = {
  // 登录限流
  login: {
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 5, // 最多5次尝试
    message: '登录尝试次数过多，请15分钟后再试',
    standardHeaders: true,
    legacyHeaders: false
  },
  // 管理员登录限流（更宽松）
  adminLogin: {
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 15, // 最多15次尝试（管理员可能需要多次尝试）
    message: '管理员登录尝试次数过多，请15分钟后再试',
    standardHeaders: true,
    legacyHeaders: false
  },
  // API限流
  api: {
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 500, // 最多500次请求（增加限制以支持管理界面）
    message: 'API请求过于频繁，请稍后再试',
    standardHeaders: true,
    legacyHeaders: false
  },
  // 管理员API限流（更宽松）
  adminApi: {
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 2000, // 最多2000次请求（管理界面需要频繁的API调用）
    message: '管理员API请求过于频繁，请稍后再试',
    standardHeaders: true,
    legacyHeaders: false
  },
  // 严格限流（敏感操作）
  strict: {
    windowMs: 60 * 60 * 1000, // 1小时
    max: 10, // 最多10次请求
    message: '操作过于频繁，请1小时后再试',
    standardHeaders: true,
    legacyHeaders: false
  }
};

/**
 * 安全头配置
 */
const SECURITY_HEADERS = {
  // 内容安全策略
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "https:"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  // 跨域资源共享
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? ['https://yourdomain.com'] 
      : ['http://localhost:8080', 'http://127.0.0.1:8080'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['X-Total-Count'],
    maxAge: 86400 // 24小时
  },
  // 其他安全头
  helmet: {
    contentSecurityPolicy: false, // 使用自定义CSP
    crossOriginEmbedderPolicy: false,
    hsts: {
      maxAge: 31536000, // 1年
      includeSubDomains: true,
      preload: true
    },
    noSniff: true,
    frameguard: { action: 'deny' },
    xssFilter: true,
    referrerPolicy: { policy: 'same-origin' }
  }
};

/**
 * 输入验证配置
 */
const VALIDATION_CONFIG = {
  // 字符串长度限制
  maxStringLength: 1000,
  // 文本内容长度限制
  maxTextLength: 5000,
  // 用户名规则
  username: {
    minLength: 3,
    maxLength: 30,
    pattern: /^[a-zA-Z0-9_-]+$/,
    message: '用户名只能包含字母、数字、下划线和连字符'
  },
  // 邮箱规则
  email: {
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: '请输入有效的邮箱地址'
  },
  // URL规则
  url: {
    pattern: /^https?:\/\/.+/,
    message: '请输入有效的URL地址'
  },
  // 文件上传限制
  upload: {
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedMimeTypes: [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp'
    ],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp']
  }
};

/**
 * 会话配置
 */
const SESSION_CONFIG = {
  // 会话超时时间（30分钟）
  timeout: 30 * 60 * 1000,
  // 会话清理间隔（5分钟）
  cleanupInterval: 5 * 60 * 1000,
  // 最大并发会话数
  maxConcurrentSessions: 3,
  // 会话存储配置
  store: {
    // 使用内存存储（生产环境建议使用Redis）
    type: 'memory',
    // Redis配置（如果使用）
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD,
      db: process.env.REDIS_DB || 0
    }
  }
};

/**
 * 日志配置
 */
const LOGGING_CONFIG = {
  // 日志级别
  level: process.env.LOG_LEVEL || 'info',
  // 敏感字段（不记录到日志）
  sensitiveFields: [
    'password', 'token', 'accessToken', 'refreshToken',
    'authorization', 'cookie', 'session', 'secret',
    'key', 'apiKey', 'privateKey', 'publicKey',
    'creditCard', 'ssn', 'passport'
  ],
  // 安全事件类型
  securityEvents: {
    LOGIN_SUCCESS: 'login_success',
    LOGIN_FAILURE: 'login_failure',
    LOGOUT: 'logout',
    PASSWORD_CHANGE: 'password_change',
    ACCOUNT_LOCKED: 'account_locked',
    SUSPICIOUS_ACTIVITY: 'suspicious_activity',
    UNAUTHORIZED_ACCESS: 'unauthorized_access',
    RATE_LIMIT_EXCEEDED: 'rate_limit_exceeded',
    VALIDATION_ERROR: 'validation_error',
    SECURITY_SCAN_DETECTED: 'security_scan_detected'
  }
};

/**
 * 验证密码强度
 */
function validatePasswordStrength(password, username = '') {
  const errors = [];
  
  // 检查长度
  if (password.length < PASSWORD_POLICY.minLength) {
    errors.push(`密码长度至少${PASSWORD_POLICY.minLength}位`);
  }
  
  if (password.length > PASSWORD_POLICY.maxLength) {
    errors.push(`密码长度不能超过${PASSWORD_POLICY.maxLength}位`);
  }
  
  // 检查字符要求
  if (PASSWORD_POLICY.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('密码必须包含大写字母');
  }
  
  if (PASSWORD_POLICY.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('密码必须包含小写字母');
  }
  
  if (PASSWORD_POLICY.requireNumbers && !/\d/.test(password)) {
    errors.push('密码必须包含数字');
  }
  
  if (PASSWORD_POLICY.requireSpecialChars) {
    const specialCharsRegex = new RegExp(`[${PASSWORD_POLICY.specialChars.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}]`);
    if (!specialCharsRegex.test(password)) {
      errors.push('密码必须包含特殊字符');
    }
  }
  
  // 检查弱密码
  const lowerPassword = password.toLowerCase();
  for (const forbidden of PASSWORD_POLICY.forbiddenPasswords) {
    if (lowerPassword.includes(forbidden.toLowerCase())) {
      errors.push('密码不能包含常见弱密码');
      break;
    }
  }
  
  // 检查用户名
  if (PASSWORD_POLICY.forbidUserName && username && lowerPassword.includes(username.toLowerCase())) {
    errors.push('密码不能包含用户名');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * 生成安全的随机字符串
 */
function generateSecureRandom(length = 32) {
  const crypto = require('crypto');
  return crypto.randomBytes(length).toString('hex');
}

/**
 * 安全的字符串比较（防止时序攻击）
 */
function secureCompare(a, b) {
  const crypto = require('crypto');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

module.exports = {
  PASSWORD_POLICY,
  JWT_CONFIG,
  RATE_LIMIT_CONFIG,
  SECURITY_HEADERS,
  VALIDATION_CONFIG,
  SESSION_CONFIG,
  LOGGING_CONFIG,
  validatePasswordStrength,
  generateSecureRandom,
  secureCompare
};