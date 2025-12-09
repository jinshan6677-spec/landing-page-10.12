const express = require('express');
const router = express.Router();
const TrackingCodeController = require('../controllers/trackingCodeController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { adminApiLimiter } = require('../middlewares/rateLimitMiddleware');
const {
  validateCreateTrackingCode,
  validateUpdateTrackingCode,
  validateIdParam,
  validateBatchToggle
} = require('../middlewares/trackingCodeValidation');

/**
 * 广告追踪代码管理路由
 * 提供完整的CRUD操作和配置管理
 */

/**
 * @route GET /api/tracking
 * @desc 获取所有追踪代码配置
 * @access Private (需要管理员权限)
 */
router.get('/', adminApiLimiter, authenticateToken, TrackingCodeController.getAllTrackingCodes);

/**
 * @route GET /api/tracking/enabled
 * @desc 获取启用的追踪代码配置（用于前端加载）
 * @access Public
 */
router.get('/enabled', TrackingCodeController.getEnabledTrackingCodes);

/**
 * @route GET /api/tracking/:id
 * @desc 获取单个追踪代码配置
 * @access Private (需要管理员权限)
 */
router.get('/:id', adminApiLimiter, authenticateToken, validateIdParam, TrackingCodeController.getTrackingCodeById);

/**
 * @route POST /api/tracking
 * @desc 创建新的追踪代码配置
 * @access Private (需要管理员权限)
 */
router.post('/', adminApiLimiter, authenticateToken, validateCreateTrackingCode, TrackingCodeController.createTrackingCode);

/**
 * @route PUT /api/tracking/:id
 * @desc 更新追踪代码配置
 * @access Private (需要管理员权限)
 */
router.put('/:id', adminApiLimiter, authenticateToken, validateUpdateTrackingCode, TrackingCodeController.updateTrackingCode);

/**
 * @route DELETE /api/tracking/:id
 * @desc 删除追踪代码配置
 * @access Private (需要管理员权限)
 */
router.delete('/:id', adminApiLimiter, authenticateToken, validateIdParam, TrackingCodeController.deleteTrackingCode);

/**
 * @route PUT /api/tracking/:id/toggle
 * @desc 切换追踪代码启用状态
 * @access Private (需要管理员权限)
 */
router.put('/:id/toggle', adminApiLimiter, authenticateToken, validateIdParam, TrackingCodeController.toggleTrackingCode);

/**
 * @route POST /api/tracking/batch-toggle
 * @desc 批量切换追踪代码启用状态
 * @access Private (需要管理员权限)
 */
router.post('/batch-toggle', adminApiLimiter, authenticateToken, validateBatchToggle, TrackingCodeController.batchToggleTrackingCodes);

module.exports = router;