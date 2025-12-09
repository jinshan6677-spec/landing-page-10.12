const crypto = require('crypto');

/**
 * 6维度访客ID生成器
 * 使用与统计层完全相同的6个维度生成访客ID，确保统计和显示的一致性
 * 
 * 6个维度：
 * 1. 真实IP地址 (real_ip 或 ip)
 * 2. 设备指纹 (device_fingerprint)
 * 3. 设备品牌 (device_brand)
 * 4. 设备型号 (device_model)
 * 5. Canvas指纹 (canvas_fingerprint)
 * 6. 字体指纹 (font_fingerprint)
 */
class SixDimensionVisitorIdGenerator {
    
    // 内存缓存，避免重复计算
    static cache = new Map();
    static cacheMaxSize = 1000; // 最大缓存条目数
    
    /**
     * 生成基于6个维度的访客ID
     * @param {Object} visitorData - 访客数据
     * @param {string} visitorData.real_ip - 真实IP地址
     * @param {string} visitorData.ip - 备用IP地址
     * @param {string} visitorData.device_fingerprint - 设备指纹
     * @param {string} visitorData.device_brand - 设备品牌
     * @param {string} visitorData.device_model - 设备型号
     * @param {string} visitorData.canvas_fingerprint - Canvas指纹
     * @param {string} visitorData.font_fingerprint - 字体指纹
     * @returns {string} 6位大写访客ID
     */
    static generateVisitorId(visitorData) {
        try {
            // 提取6个维度的数据
            const dimensions = this.extractSixDimensions(visitorData);
            
            // 生成缓存键
            const cacheKey = this.generateCacheKey(dimensions);
            
            // 检查缓存
            if (this.cache.has(cacheKey)) {
                return this.cache.get(cacheKey);
            }
            
            // 生成访客ID
            const visitorId = this.computeVisitorId(dimensions);
            
            // 添加到缓存
            this.addToCache(cacheKey, visitorId);
            
            return visitorId;
        } catch (error) {
            console.error('生成6维度访客ID时发生错误:', error);
            // 返回基于时间戳的备用ID
            const fallbackHash = crypto.createHash('sha256')
                .update(`fallback_${Date.now()}_${Math.random()}`)
                .digest('hex');
            return fallbackHash.substring(0, 6).toUpperCase();
        }
    }
    
    /**
     * 提取6个维度的数据
     */
    static extractSixDimensions(visitorData) {
        return {
            // 维度1: 真实IP地址 (优先使用real_ip，fallback到ip)
            realIp: this.normalizeValue(visitorData.real_ip || visitorData.ip),
            
            // 维度2: 设备指纹
            deviceFingerprint: this.normalizeValue(visitorData.device_fingerprint),
            
            // 维度3: 设备品牌
            deviceBrand: this.normalizeValue(visitorData.device_brand),
            
            // 维度4: 设备型号
            deviceModel: this.normalizeValue(visitorData.device_model),
            
            // 维度5: Canvas指纹
            canvasFingerprint: this.normalizeValue(visitorData.canvas_fingerprint),
            
            // 维度6: 字体指纹
            fontFingerprint: this.normalizeValue(visitorData.font_fingerprint)
        };
    }
    
    /**
     * 标准化值，处理null/undefined/空字符串
     */
    static normalizeValue(value) {
        if (value === null || value === undefined || value === '') {
            return 'null';
        }
        return String(value).trim();
    }
    
    /**
     * 计算访客ID
     */
    static computeVisitorId(dimensions) {
        // 按固定顺序组合6个维度
        const combinedString = [
            `ip:${dimensions.realIp}`,
            `device:${dimensions.deviceFingerprint}`,
            `brand:${dimensions.deviceBrand}`,
            `model:${dimensions.deviceModel}`,
            `canvas:${dimensions.canvasFingerprint}`,
            `font:${dimensions.fontFingerprint}`
        ].join('|');
        
        // 使用SHA256哈希算法（更安全）
        const hash = crypto.createHash('sha256')
            .update(combinedString)
            .digest('hex');
        
        // 截取前6位字符（与数据库中现有格式保持一致）
        return hash.substring(0, 6).toUpperCase();
    }
    
    /**
     * 生成缓存键
     */
    static generateCacheKey(dimensions) {
        return Object.values(dimensions).join('::');
    }
    
    /**
     * 添加到缓存
     */
    static addToCache(key, value) {
        // 如果缓存已满，删除最旧的条目
        if (this.cache.size >= this.cacheMaxSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        
        this.cache.set(key, value);
    }
    
    /**
     * 清空缓存
     */
    static clearCache() {
        this.cache.clear();
    }
    
    /**
     * 获取缓存统计信息
     */
    static getCacheStats() {
        return {
            size: this.cache.size,
            maxSize: this.cacheMaxSize,
            hitRate: this.cacheHits / (this.cacheHits + this.cacheMisses) || 0
        };
    }
    
    /**
     * 验证两个访客数据是否生成相同的ID
     */
    static isSameVisitor(visitorData1, visitorData2) {
        const id1 = this.generateVisitorId(visitorData1);
        const id2 = this.generateVisitorId(visitorData2);
        return id1 === id2;
    }
    
    /**
     * 获取访客维度摘要（用于调试）
     */
    static getVisitorSummary(visitorData) {
        const dimensions = this.extractSixDimensions(visitorData);
        const visitorId = this.generateVisitorId(visitorData);
        
        return {
            visitorId,
            dimensions,
            cacheKey: this.generateCacheKey(dimensions)
        };
    }
}

module.exports = SixDimensionVisitorIdGenerator;