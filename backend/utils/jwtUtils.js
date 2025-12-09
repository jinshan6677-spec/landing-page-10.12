const jwt = require('jsonwebtoken');

// JWT配置
const JWT_CONFIG = {
  secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
  accessTokenExpiry: process.env.JWT_ACCESS_EXPIRY || '15m', // 访问令牌15分钟（正常使用）
  refreshTokenExpiry: process.env.JWT_REFRESH_EXPIRY || '7d', // 刷新令牌7天
  issuer: 'landing-page-app',
  audience: 'landing-page-users'
};

/**
 * JWT工具类
 * 提供令牌生成、验证和刷新功能
 */
class JWTUtils {
  /**
   * 生成访问令牌
   * @param {Object} payload - 用户信息载荷
   * @returns {string} JWT访问令牌
   */
  static generateAccessToken(payload) {
    try {
      return jwt.sign(
        {
          ...payload,
          type: 'access'
        },
        JWT_CONFIG.secret,
        {
          expiresIn: JWT_CONFIG.accessTokenExpiry,
          issuer: JWT_CONFIG.issuer,
          audience: JWT_CONFIG.audience
        }
      );
    } catch (error) {
      console.error('生成访问令牌失败:', error);
      throw new Error('令牌生成失败');
    }
  }

  /**
   * 生成刷新令牌
   * @param {Object} payload - 用户信息载荷
   * @returns {string} JWT刷新令牌
   */
  static generateRefreshToken(payload) {
    try {
      return jwt.sign(
        {
          ...payload,
          type: 'refresh'
        },
        JWT_CONFIG.secret,
        {
          expiresIn: JWT_CONFIG.refreshTokenExpiry,
          issuer: JWT_CONFIG.issuer,
          audience: JWT_CONFIG.audience
        }
      );
    } catch (error) {
      console.error('生成刷新令牌失败:', error);
      throw new Error('令牌生成失败');
    }
  }

  /**
   * 验证令牌
   * @param {string} token - JWT令牌
   * @param {string} expectedType - 期望的令牌类型 ('access' 或 'refresh')
   * @returns {Object} 解码后的载荷
   */
  static verifyToken(token, expectedType = 'access') {
    try {
      const decoded = jwt.verify(token, JWT_CONFIG.secret, {
        issuer: JWT_CONFIG.issuer,
        audience: JWT_CONFIG.audience
      });

      // 验证令牌类型
      if (decoded.type !== expectedType) {
        throw new Error(`令牌类型不匹配，期望: ${expectedType}, 实际: ${decoded.type}`);
      }

      return decoded;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('令牌已过期');
      } else if (error.name === 'JsonWebTokenError') {
        throw new Error('无效的令牌');
      } else if (error.name === 'NotBeforeError') {
        throw new Error('令牌尚未生效');
      } else {
        console.error('令牌验证失败:', error);
        throw new Error('令牌验证失败');
      }
    }
  }

  /**
   * 从请求头中提取令牌
   * @param {Object} req - Express请求对象
   * @returns {string|null} 提取的令牌
   */
  static extractTokenFromHeader(req) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }

    return parts[1];
  }

  /**
   * 生成令牌对（访问令牌和刷新令牌）
   * @param {Object} payload - 用户信息载荷
   * @returns {Object} 包含访问令牌和刷新令牌的对象
   */
  static generateTokenPair(payload) {
    const accessToken = this.generateAccessToken(payload);
    const refreshToken = this.generateRefreshToken(payload);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: JWT_CONFIG.accessTokenExpiry
    };
  }

  /**
   * 刷新访问令牌
   * @param {string} refreshToken - 刷新令牌
   * @returns {Object} 新的令牌对
   */
  static refreshAccessToken(refreshToken) {
    try {
      // 验证刷新令牌
      const decoded = this.verifyToken(refreshToken, 'refresh');
      
      // 生成新的令牌对
      const payload = {
        userId: decoded.userId,
        username: decoded.username
      };

      return this.generateTokenPair(payload);
    } catch (error) {
      console.error('刷新令牌失败:', error);
      throw error;
    }
  }

  /**
   * 检查令牌是否即将过期（5分钟内）
   * @param {string} token - JWT令牌
   * @returns {boolean} 是否即将过期
   */
  static isTokenExpiringSoon(token) {
    try {
      const decoded = jwt.decode(token);
      if (!decoded || !decoded.exp) {
        return true;
      }

      const now = Math.floor(Date.now() / 1000);
      const timeUntilExpiry = decoded.exp - now;
      
      // 如果5分钟内过期，返回true
      return timeUntilExpiry < 300;
    } catch (error) {
      console.error('检查令牌过期时间失败:', error);
      return true;
    }
  }
}

module.exports = {
  JWTUtils,
  JWT_CONFIG
};