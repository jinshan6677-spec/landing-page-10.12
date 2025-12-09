/**
 * 统一API响应格式中间件
 * 确保所有API响应都遵循 { success, data, message } 格式
 */

// 成功响应格式化
const formatSuccessResponse = (data = null, message = '操作成功') => {
  return {
    success: true,
    data,
    message
  };
};

// 错误响应格式化
const formatErrorResponse = (message = '操作失败', error = null, statusCode = 500) => {
  const response = {
    success: false,
    message,
    error: error || message
  };
  
  // 开发环境下包含详细错误信息
  if (process.env.NODE_ENV === 'development' && error) {
    response.details = error.stack || error.toString();
  }
  
  return response;
};

// 响应格式化中间件
const responseFormatter = (req, res, next) => {
  // 添加成功响应方法
  res.success = (data = null, message = '操作成功', statusCode = 200) => {
    return res.status(statusCode).json(formatSuccessResponse(data, message));
  };
  
  // 添加错误响应方法
  res.error = (message = '操作失败', error = null, statusCode = 500) => {
    return res.status(statusCode).json(formatErrorResponse(message, error, statusCode));
  };
  
  // 添加验证错误响应方法
  res.validationError = (errors, message = '输入验证失败') => {
    return res.status(400).json({
      success: false,
      message,
      errors,
      error: '输入验证失败'
    });
  };
  
  next();
};

// 全局错误处理中间件
const globalErrorHandler = (err, req, res, next) => {
  console.error('全局错误处理:', err);
  
  // 如果响应已经发送，则交给默认错误处理器
  if (res.headersSent) {
    return next(err);
  }
  
  // 验证错误
  if (err.name === 'ValidationError') {
    return res.validationError(err.errors, '输入验证失败');
  }
  
  // JWT错误
  if (err.name === 'JsonWebTokenError') {
    return res.error('无效的访问令牌', err, 401);
  }
  
  if (err.name === 'TokenExpiredError') {
    return res.error('访问令牌已过期', err, 401);
  }
  
  // 数据库错误
  if (err.code === 'SQLITE_CONSTRAINT') {
    return res.error('数据约束违反', err, 400);
  }
  
  // 默认服务器错误
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || '服务器内部错误';
  
  return res.error(message, err, statusCode);
};

module.exports = {
  responseFormatter,
  globalErrorHandler,
  formatSuccessResponse,
  formatErrorResponse
};