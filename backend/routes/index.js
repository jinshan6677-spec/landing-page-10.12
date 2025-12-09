const express = require('express');
const router = express.Router();
const { upload, optimizeImages } = require('../middlewares/uploadMiddleware');

// 导入中间件
const { 
  authenticateToken, 
  requireAdmin
} = require('../middleware/authMiddleware');

const { 
  loginLimiter,
  adminLoginLimiter,
  apiLimiter,
  adminApiLimiter,
  strictLimiter 
} = require('../middlewares/rateLimitMiddleware');

const {
  validationRules,
  validateId,
  validateString,
  validateText
} = require('../middlewares/validationMiddleware');

const {
  validateTimezoneUpdate
} = require('../middleware/validationMiddleware');

const { requestLogger, errorLogger, securityLogger } = require('../middleware/loggingMiddleware');
const { responseFormatter, globalErrorHandler } = require('../middlewares/responseMiddleware');

// 导入控制器
const contentController = require('../controllers/contentController');
const adminController = require('../controllers/adminController');
const commentController = require('../controllers/commentController');
const trackingController = require('../controllers/trackingController');
const visitController = require('../controllers/visitController');

// 导入路由模块
const trackingRoutes = require('./trackingRoutes');

// 应用全局中间件
router.use(requestLogger);
router.use(securityLogger);
router.use(responseFormatter);

// 健康检查端点
router.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

// 公共内容路由
router.get('/api/content', contentController.getContent);

// 管理员内容路由（需要认证）
router.get('/api/admin/content', authenticateToken, contentController.getContent);
router.post('/api/admin/content', authenticateToken, ...validationRules.updateContent, contentController.updateContent);
router.delete('/api/admin/content', authenticateToken, contentController.deleteContent);
router.post('/api/admin/upload-image', authenticateToken, upload.single('image'), optimizeImages, ...validationRules.uploadFile, contentController.uploadImage);

// 管理员评论路由（需要认证）
router.get('/api/admin/comment', authenticateToken, commentController.getAllComments);
router.get('/api/admin/comment/:id', authenticateToken, validateId('id'), commentController.getComment);
router.put('/api/admin/comment/:id', authenticateToken, validateId('id'), upload.single('avatar'), optimizeImages, commentController.updateComment);
router.post('/api/admin/comment', authenticateToken, upload.single('avatar'), optimizeImages, ...validationRules.createComment, commentController.createComment);
router.delete('/api/admin/comment/:id', authenticateToken, validateId('id'), commentController.deleteComment);

// 公共访问统计路由
router.post('/api/visit', 
  validateString('userAgent', { minLength: 1, maxLength: 500 }),
  validateString('language', { minLength: 2, maxLength: 10, optional: true }),
  validateString('timezone', { minLength: 1, maxLength: 50, optional: true }),
  visitController.recordVisit);
router.post('/api/button-click',
  validateString('session_id', { minLength: 1, maxLength: 100 }),
  validateString('button_type', { minLength: 1, maxLength: 100 }),
  visitController.recordButtonClick);
router.post('/api/scroll-depth', 
  validateString('userAgent', { minLength: 1, maxLength: 500 }),
  visitController.recordScrollDepth);

// 管理员统计路由（需要认证）
router.get('/api/admin/stats', authenticateToken, visitController.getStats);
router.get('/api/admin/visits', authenticateToken, visitController.getVisits);
router.get('/api/admin/export-visits', authenticateToken, visitController.exportVisits);
router.get('/api/admin/visitor-stats', authenticateToken, visitController.getVisitorStats);
router.get('/api/admin/visitor-details', authenticateToken, visitController.getVisitorDetails);
router.get('/api/admin/export-visitor-stats', authenticateToken, visitController.exportVisitorStats);

// 管理员图表数据路由（需要认证）
router.get('/api/admin/chart/source', authenticateToken, visitController.getSourceChartData);
router.get('/api/admin/chart/geo', authenticateToken, visitController.getGeoChartData);
router.get('/api/admin/chart/device', authenticateToken, visitController.getDeviceChartData);
router.get('/api/admin/chart/scroll-depth', authenticateToken, visitController.getScrollDepthChartData);

// 追踪路由
router.post('/api/track/action', 
  validateString('action', { minLength: 1, maxLength: 100 }),
  validateString('category', { minLength: 1, maxLength: 100, optional: true }),
  validateString('label', { minLength: 1, maxLength: 200, optional: true }),
  trackingController.trackAction);
router.post('/api/track/conversion', 
  validateString('conversionType', { minLength: 1, maxLength: 100 }),
  validateString('value', { minLength: 1, maxLength: 50, optional: true }),
  trackingController.trackConversion);

// 管理员追踪路由
router.get('/api/admin/tracking', authenticateToken, trackingController.getTrackingSettings);
router.post('/api/admin/tracking', authenticateToken, trackingController.updateTrackingSettings);

// 广告追踪代码管理路由
router.use('/api/tracking', trackingRoutes);
router.use('/tracking', trackingRoutes);

// 管理员登录和认证路由
router.post('/api/admin/login', adminLoginLimiter, ...validationRules.login, adminController.login);
router.post('/api/admin/refresh-token', strictLimiter, adminController.refreshToken);

// 管理员路由（需要认证）
router.post('/api/admin/logout', authenticateToken, adminController.logout);
router.get('/api/admin/current-user', authenticateToken, adminController.getCurrentUser);
router.post('/api/admin/update-password', authenticateToken, strictLimiter, 
  validateString('oldPassword', { minLength: 1 }),
  validateString('newPassword', { minLength: 8, maxLength: 128 }),
  adminController.updatePassword);
router.post('/api/admin/update-user-info', authenticateToken, strictLimiter,
  validateString('oldPassword', { minLength: 1 }),
  validateString('newUsername', { minLength: 3, maxLength: 50, optional: true }),
  validateString('newPassword', { minLength: 8, maxLength: 128, optional: true }),
  adminController.updateUserInfo);
router.get('/api/admin/timezone', authenticateToken, adminController.getTimezone);
router.post('/api/admin/timezone', authenticateToken, 
  ...validateTimezoneUpdate,
  adminController.updateTimezone);

// 添加不带/api前缀的路由（用于代理兼容）

// 公共API路由兼容
router.get('/content', contentController.getContent);
router.post('/visit', visitController.recordVisit);
router.post('/button-click', visitController.recordButtonClick);
router.post('/scroll-depth', visitController.recordScrollDepth);
router.post('/track/action', trackingController.trackAction);
router.post('/track/conversion', trackingController.trackConversion);

// 兼容路由（不带/api前缀）
router.post('/admin/login', adminLoginLimiter, ...validationRules.login, adminController.login);
router.post('/admin/refresh-token', strictLimiter, adminController.refreshToken);

// 管理员路由兼容（需要认证）
router.post('/admin/logout', authenticateToken, adminController.logout);
router.get('/admin/current-user', authenticateToken, adminController.getCurrentUser);
router.get('/admin/stats', authenticateToken, visitController.getStats);
router.get('/admin/visits', authenticateToken, visitController.getVisits);
router.get('/admin/export-visits', authenticateToken, visitController.exportVisits);
router.get('/admin/visitor-stats', authenticateToken, visitController.getVisitorStats);
router.get('/admin/visitor-details', authenticateToken, visitController.getVisitorDetails);
router.get('/admin/export-visitor-stats', authenticateToken, visitController.exportVisitorStats);
router.get('/admin/chart/source', authenticateToken, visitController.getSourceChartData);
router.get('/admin/chart/geo', authenticateToken, visitController.getGeoChartData);
router.get('/admin/chart/device', authenticateToken, visitController.getDeviceChartData);
router.get('/admin/chart/scroll-depth', authenticateToken, visitController.getScrollDepthChartData);
router.get('/admin/tracking', authenticateToken, trackingController.getTrackingSettings);
router.post('/admin/tracking', authenticateToken, trackingController.updateTrackingSettings);
router.post('/admin/update-password', authenticateToken, strictLimiter,
  validateString('oldPassword', { minLength: 1 }),
  validateString('newPassword', { minLength: 8, maxLength: 128 }),
  adminController.updatePassword);
router.post('/admin/update-user-info', authenticateToken, strictLimiter,
  validateString('oldPassword', { minLength: 1 }),
  validateString('newUsername', { minLength: 3, maxLength: 50, optional: true }),
  validateString('newPassword', { minLength: 8, maxLength: 128, optional: true }),
  adminController.updateUserInfo);
router.get('/admin/timezone', authenticateToken, adminController.getTimezone);
router.post('/admin/timezone', authenticateToken,
  ...validateTimezoneUpdate,
  adminController.updateTimezone);
router.get('/admin/content', authenticateToken, contentController.getContent);
router.post('/admin/content', authenticateToken, ...validationRules.updateContent, contentController.updateContent);
router.delete('/admin/content', authenticateToken, contentController.deleteContent);
router.post('/admin/upload-image', authenticateToken, upload.single('image'), optimizeImages, ...validationRules.uploadFile, contentController.uploadImage);
router.get('/admin/comment', authenticateToken, commentController.getAllComments);
router.get('/admin/comment/:id', authenticateToken, validateId('id'), commentController.getComment);
router.put('/admin/comment/:id', authenticateToken, validateId('id'), upload.single('avatar'), optimizeImages, commentController.updateComment);
router.post('/admin/comment', authenticateToken, upload.single('avatar'), optimizeImages, ...validationRules.createComment, commentController.createComment);
router.delete('/admin/comment/:id', authenticateToken, validateId('id'), commentController.deleteComment);

// 全局错误处理中间件（必须放在最后）
router.use(globalErrorHandler);

module.exports = router;
