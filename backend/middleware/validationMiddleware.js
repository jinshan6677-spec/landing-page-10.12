const { body, validationResult, param, query } = require('express-validator');

/**
 * 处理验证结果的中间件
 * 如果有验证错误，返回详细的错误信息
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorDetails = errors.array().map(error => ({
      field: error.path,
      message: error.msg,
      value: error.value
    }));

    return res.status(400).json({
      success: false,
      error: '输入数据验证失败',
      code: 'VALIDATION_ERROR',
      details: errorDetails
    });
  }
  
  next();
};

/**
 * 登录验证规则
 */
const validateLogin = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('用户名不能为空')
    .isLength({ min: 3, max: 50 })
    .withMessage('用户名长度必须在3-50个字符之间')
    .matches(/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/)
    .withMessage('用户名只能包含字母、数字、下划线和中文字符'),
    
  body('password')
    .notEmpty()
    .withMessage('密码不能为空')
    .isLength({ min: 6 })
    .withMessage('密码长度至少6个字符'),
    
  handleValidationErrors
];

/**
 * 密码更新验证规则
 */
const validatePasswordUpdate = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('用户名不能为空')
    .isLength({ min: 3, max: 50 })
    .withMessage('用户名长度必须在3-50个字符之间'),
    
  body('oldPassword')
    .notEmpty()
    .withMessage('原密码不能为空'),
    
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('新密码长度至少8个字符')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('新密码必须包含至少一个小写字母、一个大写字母、一个数字和一个特殊字符'),
    
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('确认密码与新密码不匹配');
      }
      return true;
    }),
    
  handleValidationErrors
];

/**
 * 时区更新验证规则
 */
const validateTimezoneUpdate = [
  body('timezone')
    .trim()
    .notEmpty()
    .withMessage('时区不能为空')
    .matches(/^(UTC|[A-Za-z]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?)$/)
    .withMessage('时区格式无效，应为 UTC 或 Area/Location 格式（如 Asia/Shanghai）')
    .isIn([
      'UTC',
      // 亚洲时区
      'Asia/Shanghai',
      'Asia/Hong_Kong',
      'Asia/Taipei',
      'Asia/Tokyo',
      'Asia/Seoul',
      'Asia/Singapore',
      'Asia/Bangkok',
      'Asia/Jakarta',
      'Asia/Manila',
      'Asia/Kuala_Lumpur',
      'Asia/Ho_Chi_Minh',
      'Asia/Yangon',
      'Asia/Dhaka',
      'Asia/Kolkata',
      'Asia/Karachi',
      'Asia/Tashkent',
      'Asia/Dubai',
      'Asia/Tehran',
      'Asia/Baghdad',
      'Asia/Riyadh',
      'Asia/Jerusalem',
      'Asia/Istanbul',
      // 欧洲时区
      'Europe/London',
      'Europe/Dublin',
      'Europe/Paris',
      'Europe/Berlin',
      'Europe/Rome',
      'Europe/Madrid',
      'Europe/Amsterdam',
      'Europe/Brussels',
      'Europe/Vienna',
      'Europe/Zurich',
      'Europe/Stockholm',
      'Europe/Oslo',
      'Europe/Copenhagen',
      'Europe/Helsinki',
      'Europe/Warsaw',
      'Europe/Prague',
      'Europe/Budapest',
      'Europe/Bucharest',
      'Europe/Athens',
      'Europe/Moscow',
      // 北美洲时区
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'America/Anchorage',
      'Pacific/Honolulu',
      'America/Toronto',
      'America/Vancouver',
      'America/Mexico_City',
      // 南美洲时区
      'America/Sao_Paulo',
      'America/Argentina/Buenos_Aires',
      'America/Santiago',
      'America/Lima',
      'America/Bogota',
      'America/Caracas',
      // 大洋洲时区
      'Australia/Sydney',
      'Australia/Melbourne',
      'Australia/Perth',
      'Australia/Adelaide',
      'Pacific/Auckland',
      'Pacific/Fiji',
      // 非洲时区
      'Africa/Cairo',
      'Africa/Johannesburg',
      'Africa/Lagos',
      'Africa/Nairobi',
      'Africa/Casablanca'
    ])
    .withMessage('不支持的时区'),
    
  handleValidationErrors
];

/**
 * 页面内容验证规则
 */
const validatePageContent = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('标题不能为空')
    .isLength({ max: 200 })
    .withMessage('标题长度不能超过200个字符'),
    
  body('content')
    .trim()
    .notEmpty()
    .withMessage('内容不能为空')
    .isLength({ max: 50000 })
    .withMessage('内容长度不能超过50000个字符'),
    
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('描述长度不能超过500个字符'),
    
  handleValidationErrors
];

/**
 * 评论验证规则
 */
const validateComment = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('姓名不能为空')
    .isLength({ min: 2, max: 50 })
    .withMessage('姓名长度必须在2-50个字符之间')
    .matches(/^[a-zA-Z\u4e00-\u9fa5\s]+$/)
    .withMessage('姓名只能包含字母、中文字符和空格'),
    
  body('email')
    .trim()
    .notEmpty()
    .withMessage('邮箱不能为空')
    .isEmail()
    .withMessage('邮箱格式无效')
    .normalizeEmail(),
    
  body('message')
    .trim()
    .notEmpty()
    .withMessage('留言内容不能为空')
    .isLength({ min: 10, max: 1000 })
    .withMessage('留言内容长度必须在10-1000个字符之间'),
    
  handleValidationErrors
];

/**
 * ID参数验证规则
 */
const validateId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID必须是正整数'),
    
  handleValidationErrors
];

/**
 * 分页参数验证规则
 */
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('页码必须是正整数'),
    
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('每页数量必须在1-100之间'),
    
  handleValidationErrors
];

/**
 * 刷新令牌验证规则
 */
const validateRefreshToken = [
  body('refreshToken')
    .trim()
    .notEmpty()
    .withMessage('刷新令牌不能为空')
    .isJWT()
    .withMessage('刷新令牌格式无效'),
    
  handleValidationErrors
];

/**
 * 通用文本清理函数
 * 防止XSS攻击
 */
const sanitizeText = (text) => {
  if (typeof text !== 'string') return text;
  
  return text
    .replace(/[<>]/g, '') // 移除尖括号
    .replace(/javascript:/gi, '') // 移除javascript协议
    .replace(/on\w+=/gi, '') // 移除事件处理器
    .trim();
};

/**
 * 文本清理中间件
 */
const sanitizeInput = (req, res, next) => {
  // 清理请求体中的文本字段
  if (req.body && typeof req.body === 'object') {
    for (const key in req.body) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitizeText(req.body[key]);
      }
    }
  }
  
  // 清理查询参数中的文本字段
  if (req.query && typeof req.query === 'object') {
    for (const key in req.query) {
      if (typeof req.query[key] === 'string') {
        req.query[key] = sanitizeText(req.query[key]);
      }
    }
  }
  
  next();
};

module.exports = {
  validateLogin,
  validatePasswordUpdate,
  validateTimezoneUpdate,
  validatePageContent,
  validateComment,
  validateId,
  validatePagination,
  validateRefreshToken,
  sanitizeInput,
  handleValidationErrors
};