const fs = require('fs');
const path = require('path');

/**
 * 日志级别枚举
 */
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

/**
 * 日志级别名称映射
 */
const LOG_LEVEL_NAMES = {
  0: 'ERROR',
  1: 'WARN',
  2: 'INFO',
  3: 'DEBUG'
};

/**
 * 日志配置
 */
const LOG_CONFIG = {
  level: process.env.LOG_LEVEL || 'INFO',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  maxFiles: 5,
  logDir: path.join(__dirname, '..', 'logs'),
  enableConsole: process.env.NODE_ENV !== 'production',
  enableFile: true
};

/**
 * 确保日志目录存在
 */
function ensureLogDirectory() {
  if (!fs.existsSync(LOG_CONFIG.logDir)) {
    fs.mkdirSync(LOG_CONFIG.logDir, { recursive: true });
  }
}

/**
 * 获取当前日志级别的数值
 */
function getCurrentLogLevel() {
  return LOG_LEVELS[LOG_CONFIG.level.toUpperCase()] || LOG_LEVELS.INFO;
}

/**
 * 检查是否应该记录该级别的日志
 */
function shouldLog(level) {
  return level <= getCurrentLogLevel();
}

/**
 * 格式化时间戳
 */
function formatTimestamp() {
  return new Date().toISOString();
}

/**
 * 清理敏感信息
 * 防止密码、令牌等敏感信息被记录到日志中
 */
function sanitizeLogData(data) {
  if (typeof data !== 'object' || data === null) {
    return data;
  }

  const sensitiveFields = [
    'password', 'token', 'accessToken', 'refreshToken', 
    'authorization', 'cookie', 'session', 'secret',
    'key', 'apiKey', 'privateKey', 'publicKey'
  ];

  const sanitized = Array.isArray(data) ? [] : {};

  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    
    if (sensitiveFields.some(field => lowerKey.includes(field))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeLogData(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * 格式化日志消息
 */
function formatLogMessage(level, message, meta = {}) {
  const timestamp = formatTimestamp();
  const levelName = LOG_LEVEL_NAMES[level];
  
  const logEntry = {
    timestamp,
    level: levelName,
    message,
    ...sanitizeLogData(meta)
  };

  return JSON.stringify(logEntry);
}

/**
 * 写入日志文件
 */
function writeToFile(level, message, meta = {}) {
  if (!LOG_CONFIG.enableFile) return;

  try {
    ensureLogDirectory();
    
    const levelName = LOG_LEVEL_NAMES[level].toLowerCase();
    const date = new Date().toISOString().split('T')[0];
    const filename = `${levelName}-${date}.log`;
    const filepath = path.join(LOG_CONFIG.logDir, filename);
    
    const logMessage = formatLogMessage(level, message, meta) + '\n';
    
    // 检查文件大小，如果超过限制则轮转
    if (fs.existsSync(filepath)) {
      const stats = fs.statSync(filepath);
      if (stats.size > LOG_CONFIG.maxFileSize) {
        rotateLogFile(filepath);
      }
    }
    
    fs.appendFileSync(filepath, logMessage, 'utf8');
  } catch (error) {
    console.error('写入日志文件失败:', error);
  }
}

/**
 * 轮转日志文件
 */
function rotateLogFile(filepath) {
  try {
    const dir = path.dirname(filepath);
    const basename = path.basename(filepath, '.log');
    
    // 删除最旧的文件
    for (let i = LOG_CONFIG.maxFiles; i > 1; i--) {
      const oldFile = path.join(dir, `${basename}.${i}.log`);
      const newFile = path.join(dir, `${basename}.${i + 1}.log`);
      
      if (fs.existsSync(oldFile)) {
        if (i === LOG_CONFIG.maxFiles) {
          fs.unlinkSync(oldFile);
        } else {
          fs.renameSync(oldFile, newFile);
        }
      }
    }
    
    // 重命名当前文件
    const rotatedFile = path.join(dir, `${basename}.1.log`);
    fs.renameSync(filepath, rotatedFile);
  } catch (error) {
    console.error('日志文件轮转失败:', error);
  }
}

/**
 * 输出到控制台
 */
function writeToConsole(level, message, meta = {}) {
  if (!LOG_CONFIG.enableConsole) return;

  const levelName = LOG_LEVEL_NAMES[level];
  const timestamp = formatTimestamp();
  const sanitizedMeta = sanitizeLogData(meta);
  
  const consoleMessage = `[${timestamp}] ${levelName}: ${message}`;
  
  switch (level) {
    case LOG_LEVELS.ERROR:
      console.error(consoleMessage, sanitizedMeta);
      break;
    case LOG_LEVELS.WARN:
      console.warn(consoleMessage, sanitizedMeta);
      break;
    case LOG_LEVELS.INFO:
      console.info(consoleMessage, sanitizedMeta);
      break;
    case LOG_LEVELS.DEBUG:
      console.debug(consoleMessage, sanitizedMeta);
      break;
    default:
      console.log(consoleMessage, sanitizedMeta);
  }
}

/**
 * 通用日志记录函数
 */
function log(level, message, meta = {}) {
  if (!shouldLog(level)) return;

  writeToConsole(level, message, meta);
  writeToFile(level, message, meta);
}

/**
 * Logger类
 */
class Logger {
  /**
   * 记录错误日志
   */
  static error(message, meta = {}) {
    log(LOG_LEVELS.ERROR, message, meta);
  }

  /**
   * 记录警告日志
   */
  static warn(message, meta = {}) {
    log(LOG_LEVELS.WARN, message, meta);
  }

  /**
   * 记录信息日志
   */
  static info(message, meta = {}) {
    log(LOG_LEVELS.INFO, message, meta);
  }

  /**
   * 记录调试日志
   */
  static debug(message, meta = {}) {
    log(LOG_LEVELS.DEBUG, message, meta);
  }

  /**
   * 记录HTTP请求日志
   */
  static request(req, res, responseTime) {
    const meta = {
      method: req.method,
      url: req.originalUrl || req.url,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      userId: req.user ? req.user.userId : null,
      username: req.user ? req.user.username : null
    };

    const message = `${req.method} ${req.originalUrl || req.url} ${res.statusCode} - ${responseTime}ms`;
    
    if (res.statusCode >= 400) {
      this.warn(message, meta);
    } else {
      this.info(message, meta);
    }
  }

  /**
   * 记录安全事件日志
   */
  static security(event, details = {}) {
    const meta = {
      event,
      timestamp: formatTimestamp(),
      ...sanitizeLogData(details)
    };

    this.warn(`安全事件: ${event}`, meta);
  }

  /**
   * 记录数据库操作日志
   */
  static database(operation, table, details = {}) {
    const meta = {
      operation,
      table,
      ...sanitizeLogData(details)
    };

    this.debug(`数据库操作: ${operation} on ${table}`, meta);
  }

  /**
   * 记录业务逻辑日志
   */
  static business(action, details = {}) {
    const meta = {
      action,
      ...sanitizeLogData(details)
    };

    this.info(`业务操作: ${action}`, meta);
  }
}

module.exports = {
  Logger,
  LOG_LEVELS,
  LOG_CONFIG
};