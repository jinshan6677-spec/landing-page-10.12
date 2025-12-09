const { body, param } = require('express-validator');

/**
 * 追踪代码验证中间件
 * 提供输入数据验证和安全检查
 */

/**
 * 验证追踪代码创建请求
 */
const validateCreateTrackingCode = [
  body('type')
    .notEmpty()
    .withMessage('追踪类型不能为空')
    .isIn(['meta_pixel', 'google_analytics', 'google_tag_manager', 'tiktok_pixel', 'twitter_ads', 'linkedin_ads', 'custom'])
    .withMessage('无效的追踪类型'),
    
  body('code_id')
    .optional()
    .custom((value, { req }) => {
      // 对于更新操作，如果code_id为null/undefined，跳过验证（保持原值）
      if (value === null || value === undefined) {
        return true;
      }
      // 如果提供了值，进行格式验证
      if (value !== '' && (typeof value !== 'string' || value.length < 1 || value.length > 100)) {
        throw new Error('代码ID长度必须在1-100字符之间');
      }
      if (value !== '' && !/^[a-zA-Z0-9\-_]+$/.test(value)) {
        throw new Error('代码ID只能包含字母、数字、连字符和下划线');
      }
      return true;
    }),
    
  body('custom_code')
    .optional()
    .isLength({ max: 10000 })
    .withMessage('自定义代码长度不能超过10000字符'),
    
  body('enabled')
    .optional()
    .isBoolean()
    .withMessage('启用状态必须是布尔值'),
    
  body('events')
    .optional()
    .isObject()
    .withMessage('事件配置必须是对象'),
    
  body('config')
    .optional()
    .isObject()
    .withMessage('配置信息必须是对象'),
    
  // 自定义验证：确保custom类型有custom_code，其他类型有code_id
  body().custom((value, { req }) => {
    const { type, code_id, custom_code } = req.body;
    
    if (type === 'custom') {
      if (!custom_code || custom_code.trim() === '') {
        throw new Error('自定义类型必须提供自定义代码');
      }
    } else {
      if (!code_id || code_id.trim() === '') {
        throw new Error('非自定义类型必须提供代码ID');
      }
    }
    
    return true;
  }),
  
  // 验证Meta Pixel ID格式
  body('code_id').custom((value, { req }) => {
    const { type } = req.body;
    
    if (type === 'meta_pixel' && value) {
      if (!/^\d{15,16}$/.test(value)) {
        throw new Error('Meta Pixel ID格式无效，应为15-16位数字');
      }
    }
    
    return true;
  }),
  
  // 验证Google Analytics ID格式
  body('code_id').custom((value, { req }) => {
    const { type } = req.body;
    
    if (type === 'google_analytics' && value) {
      if (!/^(UA-\d{4,9}-\d{1,4}|G-[A-Z0-9]{10})$/.test(value)) {
        throw new Error('Google Analytics ID格式无效，应为UA-XXXXXXXX-X或G-XXXXXXXXXX格式');
      }
    }
    
    return true;
  }),
  
  // 验证Google Tag Manager ID格式
  body('code_id').custom((value, { req }) => {
    const { type } = req.body;
    
    if (type === 'google_tag_manager' && value) {
      if (!/^GTM-[A-Z0-9]{7}$/.test(value)) {
        throw new Error('Google Tag Manager ID格式无效，应为GTM-XXXXXXX格式');
      }
    }
    
    return true;
  }),
  
  // 验证自定义代码安全性
  body('custom_code').custom((value, { req }) => {
    const { type } = req.body;
    
    if (type === 'custom' && value) {
      // 检查危险脚本
      const dangerousPatterns = [
        /document\.cookie/i,
        /localStorage/i,
        /sessionStorage/i,
        /eval\s*\(/i,
        /Function\s*\(/i,
        /setTimeout\s*\(/i,
        /setInterval\s*\(/i,
        /XMLHttpRequest/i,
        /fetch\s*\(/i,
        /window\.location/i,
        /document\.location/i
      ];
      
      for (const pattern of dangerousPatterns) {
        if (pattern.test(value)) {
          throw new Error('自定义代码包含潜在危险的脚本，请检查代码安全性');
        }
      }
    }
    
    return true;
  })
];

/**
 * 验证追踪代码更新请求
 */
const validateUpdateTrackingCode = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('无效的追踪代码ID'),
    
  body('type')
    .optional()
    .isIn(['meta_pixel', 'google_analytics', 'google_tag_manager', 'tiktok_pixel', 'twitter_ads', 'linkedin_ads', 'custom'])
    .withMessage('无效的追踪类型'),
    
  body('code_id')
    .optional()
    .isLength({ min: 1, max: 100 })
    .withMessage('代码ID长度必须在1-100字符之间')
    .matches(/^[a-zA-Z0-9\-_]+$/)
    .withMessage('代码ID只能包含字母、数字、连字符和下划线'),
    
  body('custom_code')
    .optional()
    .isLength({ max: 10000 })
    .withMessage('自定义代码长度不能超过10000字符'),
    
  body('enabled')
    .optional()
    .isBoolean()
    .withMessage('启用状态必须是布尔值'),
    
  body('events')
    .optional()
    .isObject()
    .withMessage('事件配置必须是对象'),
    
  body('config')
    .optional()
    .isObject()
    .withMessage('配置信息必须是对象'),
    
  // 验证Meta Pixel ID格式
  body('code_id').custom((value, { req }) => {
    const { type } = req.body;
    
    if (type === 'meta_pixel' && value) {
      if (!/^\d{15,16}$/.test(value)) {
        throw new Error('Meta Pixel ID格式无效，应为15-16位数字');
      }
    }
    
    return true;
  }),
  
  // 验证Google Analytics ID格式
  body('code_id').custom((value, { req }) => {
    const { type } = req.body;
    
    if (type === 'google_analytics' && value) {
      if (!/^(UA-\d{4,9}-\d{1,4}|G-[A-Z0-9]{10})$/.test(value)) {
        throw new Error('Google Analytics ID格式无效，应为UA-XXXXXXXX-X或G-XXXXXXXXXX格式');
      }
    }
    
    return true;
  }),
  
  // 验证Google Tag Manager ID格式
  body('code_id').custom((value, { req }) => {
    const { type } = req.body;
    
    if (type === 'google_tag_manager' && value) {
      if (!/^GTM-[A-Z0-9]{7}$/.test(value)) {
        throw new Error('Google Tag Manager ID格式无效，应为GTM-XXXXXXX格式');
      }
    }
    
    return true;
  }),
  
  // 验证自定义代码安全性
  body('custom_code').custom((value, { req }) => {
    const { type } = req.body;
    
    if (type === 'custom' && value) {
      // 检查危险脚本
      const dangerousPatterns = [
        /document\.cookie/i,
        /localStorage/i,
        /sessionStorage/i,
        /eval\s*\(/i,
        /Function\s*\(/i,
        /setTimeout\s*\(/i,
        /setInterval\s*\(/i,
        /XMLHttpRequest/i,
        /fetch\s*\(/i,
        /window\.location/i,
        /document\.location/i
      ];
      
      for (const pattern of dangerousPatterns) {
        if (pattern.test(value)) {
          throw new Error('自定义代码包含潜在危险的脚本，请检查代码安全性');
        }
      }
    }
    
    return true;
  })
];

/**
 * 验证ID参数
 */
const validateIdParam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('无效的追踪代码ID')
];

/**
 * 验证批量操作请求
 */
const validateBatchToggle = [
  body('enabled')
    .isBoolean()
    .withMessage('启用状态必须是布尔值')
];

module.exports = {
  validateCreateTrackingCode,
  validateUpdateTrackingCode,
  validateIdParam,
  validateBatchToggle
};