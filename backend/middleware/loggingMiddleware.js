const { Logger } = require('../utils/logger');

/**
 * HTTP请求日志中间件
 * 记录所有API请求的详细信息
 */
function requestLogger(req, res, next) {
  const startTime = Date.now();
  
  // 记录请求开始
  Logger.debug('请求开始', {
    method: req.method,
    url: req.originalUrl || req.url,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('User-Agent'),
    contentType: req.get('Content-Type'),
    contentLength: req.get('Content-Length'),
    referer: req.get('Referer'),
    userId: req.user ? req.user.userId : null,
    username: req.user ? req.user.username : null
  });

  // 监听响应结束事件
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    Logger.request(req, res, responseTime);
  });

  // 监听响应关闭事件（客户端断开连接）
  res.on('close', () => {
    const responseTime = Date.now() - startTime;
    Logger.warn('客户端断开连接', {
      method: req.method,
      url: req.originalUrl || req.url,
      responseTime: `${responseTime}ms`,
      ip: req.ip || req.connection.remoteAddress,
      userId: req.user ? req.user.userId : null
    });
  });

  next();
}

/**
 * 错误日志中间件
 * 记录所有未处理的错误
 */
function errorLogger(err, req, res, next) {
  // 记录错误详情
  Logger.error('未处理的错误', {
    error: {
      message: err.message,
      stack: err.stack,
      name: err.name,
      code: err.code
    },
    request: {
      method: req.method,
      url: req.originalUrl || req.url,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      userId: req.user ? req.user.userId : null,
      username: req.user ? req.user.username : null,
      body: req.body,
      params: req.params,
      query: req.query
    }
  });

  // 如果响应还没有发送，发送错误响应
  if (!res.headersSent) {
    res.status(500).json({
      success: false,
      message: '服务器内部错误',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }

  next(err);
}

/**
 * 安全事件日志中间件
 * 记录可疑的安全事件
 */
function securityLogger(req, res, next) {
  const suspiciousPatterns = [
    /\.\.\//,  // 路径遍历
    /<script/i,  // XSS
    /union.*select/i,  // SQL注入
    /javascript:/i,  // JavaScript协议
    /data:/i,  // Data协议
    /vbscript:/i,  // VBScript协议
    /onload=/i,  // 事件处理器
    /onerror=/i,  // 事件处理器
    /eval\(/i,  // eval函数
    /expression\(/i,  // CSS表达式
    /import\(/i,  // 动态导入
    /require\(/i  // require函数
  ];

  const url = req.originalUrl || req.url;
  const userAgent = req.get('User-Agent') || '';
  const referer = req.get('Referer') || '';
  
  // 检查URL中的可疑模式
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url)) {
      Logger.security('可疑URL模式', {
        pattern: pattern.toString(),
        url,
        ip: req.ip || req.connection.remoteAddress,
        userAgent,
        referer
      });
      break;
    }
  }

  // 检查User-Agent中的可疑模式
  const suspiciousUserAgents = [
    /sqlmap/i,
    /nikto/i,
    /nessus/i,
    /burp/i,
    /nmap/i,
    /masscan/i,
    /zap/i,
    /w3af/i,
    /acunetix/i,
    /appscan/i
  ];

  for (const pattern of suspiciousUserAgents) {
    if (pattern.test(userAgent)) {
      Logger.security('可疑User-Agent', {
        userAgent,
        ip: req.ip || req.connection.remoteAddress,
        url
      });
      break;
    }
  }

  // 检查请求频率（简单的暴力破解检测）
  const ip = req.ip || req.connection.remoteAddress;
  if (!securityLogger.requestCounts) {
    securityLogger.requestCounts = new Map();
  }

  const now = Date.now();
  const windowSize = 60000; // 1分钟窗口
  const maxRequests = 100; // 每分钟最大请求数

  if (!securityLogger.requestCounts.has(ip)) {
    securityLogger.requestCounts.set(ip, []);
  }

  const requests = securityLogger.requestCounts.get(ip);
  
  // 清理过期的请求记录
  while (requests.length > 0 && requests[0] < now - windowSize) {
    requests.shift();
  }

  requests.push(now);

  if (requests.length > maxRequests) {
    Logger.security('可能的暴力破解攻击', {
      ip,
      requestCount: requests.length,
      timeWindow: `${windowSize / 1000}秒`,
      url,
      userAgent
    });
  }

  next();
}

/**
 * 清理安全日志中间件的内存
 * 定期清理请求计数缓存
 */
setInterval(() => {
  if (securityLogger.requestCounts) {
    const now = Date.now();
    const windowSize = 60000;
    
    for (const [ip, requests] of securityLogger.requestCounts.entries()) {
      // 清理过期的请求记录
      while (requests.length > 0 && requests[0] < now - windowSize) {
        requests.shift();
      }
      
      // 如果没有最近的请求，删除该IP的记录
      if (requests.length === 0) {
        securityLogger.requestCounts.delete(ip);
      }
    }
  }
}, 300000); // 每5分钟清理一次

module.exports = {
  requestLogger,
  errorLogger,
  securityLogger
};