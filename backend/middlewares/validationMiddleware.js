/**
 * 输入验证中间件
 * 提供统一的数据验证、清理和安全检查
 */

const { body, param, query, validationResult } = require('express-validator');
const { VALIDATION_CONFIG } = require('../config/security');
const { Logger } = require('../utils/logger');

/**
 * 处理验证错误
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.path,
      message: error.msg,
      value: error.value
    }));
    
    Logger.warn('输入验证失败', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      url: req.originalUrl,
      method: req.method,
      errors: errorMessages,
      body: sanitizeLogData(req.body),
      query: req.query,
      params: req.params
    });
    
    return res.status(400).json({
      success: false,
      message: '输入数据验证失败',
      errors: errorMessages.map(err => `${err.field}: ${err.message}`)
    });
  }
  
  next();
};

/**
 * 清理日志数据（移除敏感信息）
 */
function sanitizeLogData(data) {
  if (!data || typeof data !== 'object') return data;
  
  const sanitized = { ...data };
  const sensitiveFields = ['password', 'token', 'authorization', 'cookie'];
  
  for (const field of sensitiveFields) {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  }
  
  return sanitized;
}

/**
 * 通用字符串验证
 */
const validateString = (field, options = {}) => {
  const {
    minLength = 1,
    maxLength = VALIDATION_CONFIG.maxStringLength,
    pattern = null,
    message = null,
    optional = false
  } = options;
  
  let validator;
  
  if (optional) {
    // 对于可选字段，允许空字符串或不存在的字段
    validator = body(field)
      .optional({ checkFalsy: true }) // checkFalsy: true 会跳过空字符串
      .trim()
      .isLength({ min: minLength, max: maxLength })
      .withMessage(message || `${field}长度必须在${minLength}-${maxLength}之间`);
  } else {
    validator = body(field)
      .trim()
      .isLength({ min: minLength, max: maxLength })
      .withMessage(message || `${field}长度必须在${minLength}-${maxLength}之间`);
  }
    
  if (pattern) {
    validator = validator
      .matches(pattern)
      .withMessage(message || `${field}格式不正确`);
  }
  
  return validator.escape(); // 防止XSS
};

/**
 * 用户名验证
 */
const validateUsername = () => {
  return body('username')
    .trim()
    .isLength({ 
      min: VALIDATION_CONFIG.username.minLength, 
      max: VALIDATION_CONFIG.username.maxLength 
    })
    .withMessage(`用户名长度必须在${VALIDATION_CONFIG.username.minLength}-${VALIDATION_CONFIG.username.maxLength}之间`)
    .matches(VALIDATION_CONFIG.username.pattern)
    .withMessage(VALIDATION_CONFIG.username.message)
    .escape();
};

/**
 * 邮箱验证
 */
const validateEmail = (field = 'email', optional = false) => {
  let validator = optional ? body(field).optional() : body(field);
  
  return validator
    .trim()
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail()
    .isLength({ max: 254 })
    .withMessage('邮箱地址过长');
};

/**
 * 密码验证
 */
const validatePassword = (field = 'password') => {
  return body(field)
    .isLength({ min: 8, max: 128 })
    .withMessage('密码长度必须在8-128位之间')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{}|;:,.<>?])/)
    .withMessage('密码必须包含大小写字母、数字和特殊字符');
};

/**
 * URL验证
 */
const validateUrl = (field, optional = false) => {
  if (optional) {
    return body(field)
      .optional({ checkFalsy: true })
      .trim()
      .custom((value) => {
        // 如果值为空或未定义，则跳过验证
        if (!value || value === '') {
          return true;
        }
        // 使用简单的URL验证
        const urlPattern = /^https?:\/\/.+/;
        if (!urlPattern.test(value)) {
          throw new Error('请输入有效的URL地址');
        }
        return true;
      })
      .isLength({ max: 2048 })
      .withMessage('URL地址过长');
  } else {
    return body(field)
      .trim()
      .notEmpty()
      .withMessage('请输入有效的URL地址')
      .custom((value) => {
        const urlPattern = /^https?:\/\/.+/;
        if (!urlPattern.test(value)) {
          throw new Error('请输入有效的URL地址');
        }
        return true;
      })
      .isLength({ max: 2048 })
      .withMessage('URL地址过长');
  }
};

/**
 * ID验证（数字）
 */
const validateId = (field = 'id', location = 'param') => {
  const validator = location === 'param' ? param(field) : body(field);
  
  return validator
    .isInt({ min: 1 })
    .withMessage(`${field}必须是正整数`)
    .toInt();
};

/**
 * 文本内容验证
 */
const validateText = (field, options = {}) => {
  const {
    minLength = 1,
    maxLength = VALIDATION_CONFIG.maxTextLength,
    optional = false
  } = options;
  
  let validator;
  
  if (optional) {
    // 对于可选字段，允许空字符串或不存在的字段
    validator = body(field)
      .optional({ checkFalsy: true }) // checkFalsy: true 会跳过空字符串
      .trim()
      .isLength({ min: minLength, max: maxLength })
      .withMessage(`${field}长度必须在${minLength}-${maxLength}之间`);
  } else {
    validator = body(field)
      .trim()
      .isLength({ min: minLength, max: maxLength })
      .withMessage(`${field}长度必须在${minLength}-${maxLength}之间`);
  }
  
  return validator.escape();
};

/**
 * 布尔值验证
 */
const validateBoolean = (field, optional = false) => {
  let validator = optional ? body(field).optional() : body(field);
  
  return validator
    .isBoolean()
    .withMessage(`${field}必须是布尔值`)
    .toBoolean();
};

/**
 * 日期验证
 */
const validateDate = (field, optional = false) => {
  let validator = optional ? body(field).optional() : body(field);
  
  return validator
    .isISO8601()
    .withMessage(`${field}必须是有效的日期格式`)
    .toDate();
};

/**
 * 数组验证
 */
const validateArray = (field, options = {}) => {
  const {
    minLength = 0,
    maxLength = 100,
    itemValidator = null,
    optional = false
  } = options;
  
  let validator = optional ? body(field).optional() : body(field);
  
  validator = validator
    .isArray({ min: minLength, max: maxLength })
    .withMessage(`${field}必须是数组，长度在${minLength}-${maxLength}之间`);
  
  if (itemValidator) {
    validator = validator.custom((array) => {
      for (let i = 0; i < array.length; i++) {
        if (!itemValidator(array[i])) {
          throw new Error(`${field}[${i}]格式不正确`);
        }
      }
      return true;
    });
  }
  
  return validator;
};

/**
 * 文件验证中间件
 */
const validateFile = (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: '请选择要上传的文件'
    });
  }
  
  const { file } = req;
  const { maxFileSize, allowedMimeTypes, allowedExtensions } = VALIDATION_CONFIG.upload;
  
  // 检查文件大小
  if (file.size > maxFileSize) {
    return res.status(400).json({
      success: false,
      message: `文件大小不能超过${Math.round(maxFileSize / 1024 / 1024)}MB`
    });
  }
  
  // 检查MIME类型
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return res.status(400).json({
      success: false,
      message: '不支持的文件类型'
    });
  }
  
  // 检查文件扩展名
  const ext = require('path').extname(file.originalname).toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return res.status(400).json({
      success: false,
      message: '不支持的文件扩展名'
    });
  }
  
  Logger.info('文件上传验证通过', {
    filename: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    ip: req.ip
  });
  
  next();
};

/**
 * SQL注入检测
 */
const detectSqlInjection = (value) => {
  if (typeof value !== 'string') return false;
  
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
    /(--|\/\*|\*\/|;|'|"|`)/,
    /(\bOR\b|\bAND\b).*?[=<>]/i,
    /\b(WAITFOR|DELAY)\b/i,
    /\b(XP_|SP_)\w+/i
  ];
  
  return sqlPatterns.some(pattern => pattern.test(value));
};

/**
 * XSS检测
 */
const detectXss = (value) => {
  if (typeof value !== 'string') return false;
  
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<img[^>]+src[^>]*>/gi,
    /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi
  ];
  
  return xssPatterns.some(pattern => pattern.test(value));
};

/**
 * 安全检查中间件
 */
const securityCheck = (req, res, next) => {
  const checkData = (obj, path = '') => {
    for (const [key, value] of Object.entries(obj)) {
      const currentPath = path ? `${path}.${key}` : key;
      
      if (typeof value === 'string') {
        // SQL注入检测
        if (detectSqlInjection(value)) {
          Logger.warn('检测到SQL注入尝试', {
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            url: req.originalUrl,
            field: currentPath,
            value: value.substring(0, 100)
          });
          
          return res.status(400).json({
            success: false,
            message: '输入包含非法字符'
          });
        }
        
        // XSS检测
        if (detectXss(value)) {
          Logger.warn('检测到XSS尝试', {
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            url: req.originalUrl,
            field: currentPath,
            value: value.substring(0, 100)
          });
          
          return res.status(400).json({
            success: false,
            message: '输入包含非法脚本'
          });
        }
      } else if (typeof value === 'object' && value !== null) {
        const result = checkData(value, currentPath);
        if (result) return result;
      }
    }
  };
  
  // 检查请求体
  if (req.body && typeof req.body === 'object') {
    const result = checkData(req.body);
    if (result) return result;
  }
  
  // 检查查询参数
  if (req.query && typeof req.query === 'object') {
    const result = checkData(req.query);
    if (result) return result;
  }
  
  next();
};

/**
 * 预定义验证规则
 */
const validationRules = {
  // 用户注册
  register: [
    validateUsername(),
    validateEmail(),
    validatePassword(),
    handleValidationErrors
  ],
  
  // 用户登录
  login: [
    body('username').trim().notEmpty().withMessage('用户名不能为空'),
    body('password').notEmpty().withMessage('密码不能为空'),
    handleValidationErrors
  ],
  
  // 内容创建
  createContent: [
    validateString('title', { minLength: 1, maxLength: 200 }),
    validateText('content', { minLength: 1 }),
    validateString('category', { maxLength: 50, optional: true }),
    validateArray('tags', { maxLength: 10, optional: true }),
    handleValidationErrors
  ],
  
  // 内容更新
  updateContent: [
    validateString('title', { minLength: 1, maxLength: 200, optional: true }),
    validateString('subtitle', { minLength: 1, maxLength: 500, optional: true }),
    validateText('socialProofText', { minLength: 1, maxLength: 1000, optional: true }),
    validateText('story', { minLength: 1, maxLength: 5000, optional: true }),
    validateText('storyPart1', { minLength: 1, maxLength: 2500, optional: true }),
    validateText('storyPart2', { minLength: 1, maxLength: 2500, optional: true }),
    validateUrl('whatsappLink', true),
    validateUrl('facebookLink', true),
    validateUrl('linkedinLink', true),
    validateUrl('twitterLink', true),
    handleValidationErrors
  ],
  
  // 评论创建
  createComment: [
    validateText('content', { minLength: 1, maxLength: 1000 }),
    validateString('name', { minLength: 1, maxLength: 50, optional: true }),
    handleValidationErrors
  ],
  
  // 文件上传
  uploadFile: [
    validateFile,
    handleValidationErrors
  ]
};

module.exports = {
  handleValidationErrors,
  validateString,
  validateUsername,
  validateEmail,
  validatePassword,
  validateUrl,
  validateId,
  validateText,
  validateBoolean,
  validateDate,
  validateArray,
  validateFile,
  securityCheck,
  validationRules
};