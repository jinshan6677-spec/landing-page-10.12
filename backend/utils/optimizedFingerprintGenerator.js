const crypto = require('crypto');

/**
 * 优化的设备指纹生成器
 * 解决稳定性问题，确保相同设备生成一致的指纹
 */
class OptimizedFingerprintGenerator {
    constructor() {
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5分钟缓存
    }

    // 生成稳定的设备指纹
    generateStableFingerprint(userAgent, screenResolution, language, timezone) {
        const cacheKey = `${userAgent}-${screenResolution}-${language}-${timezone}`;
        
        // 检查缓存
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheTimeout) {
                return cached.fingerprint;
            }
        }

        // 标准化输入数据
        const normalizedData = {
            userAgent: this.normalizeUserAgent(userAgent),
            screenResolution: this.normalizeScreenResolution(screenResolution),
            language: this.normalizeLanguage(language),
            timezone: this.normalizeTimezone(timezone)
        };

        // 生成稳定的哈希
        const dataString = JSON.stringify(normalizedData);
        const fingerprint = crypto.createHash('sha256').update(dataString).digest('hex').substring(0, 16);

        // 缓存结果
        this.cache.set(cacheKey, {
            fingerprint,
            timestamp: Date.now()
        });

        return fingerprint;
    }

    // 标准化User-Agent
    normalizeUserAgent(userAgent) {
        if (!userAgent) return 'unknown';
        
        // 移除版本号中的小版本，保留主要版本信息
        return userAgent
            .replace(/\d+\.\d+\.\d+\.\d+/g, 'x.x.x.x') // 移除详细版本号
            .replace(/\s+/g, ' ') // 标准化空格
            .trim()
            .toLowerCase();
    }

    // 标准化屏幕分辨率
    normalizeScreenResolution(resolution) {
        if (!resolution) return '1920x1080';
        
        // 确保格式一致
        const match = resolution.match(/(\d+)x(\d+)/);
        if (match) {
            return `${match[1]}x${match[2]}`;
        }
        return '1920x1080';
    }

    // 标准化语言
    normalizeLanguage(language) {
        if (!language) return 'en-US';
        return language.toLowerCase().replace('_', '-');
    }

    // 标准化时区
    normalizeTimezone(timezone) {
        if (!timezone) return 'UTC';
        return timezone.replace(/\s+/g, '_');
    }

    // 清理过期缓存
    cleanCache() {
        const now = Date.now();
        for (const [key, value] of this.cache.entries()) {
            if (now - value.timestamp >= this.cacheTimeout) {
                this.cache.delete(key);
            }
        }
    }
}

module.exports = OptimizedFingerprintGenerator;