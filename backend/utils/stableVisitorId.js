const crypto = require('crypto');

/**
 * 稳定访客ID生成器
 * 基于核心稳定特征生成访客ID，避免因浏览器状态微小变化导致的ID变化
 */
class StableVisitorIdGenerator {
    
    /**
     * 生成稳定的访客ID
     * @param {Object} params - 参数对象
     * @param {string} params.realIP - 真实IP地址
     * @param {string} params.userAgent - 用户代理字符串
     * @param {Object} params.enhancedData - 增强数据（来自前端）
     * @returns {string} 6位大写访客ID
     */
    static generateStableVisitorId({ realIP, userAgent, enhancedData = {} }) {
        try {
            // 参数验证和默认值处理
            const safeRealIP = realIP || '0.0.0.0';
            const safeUserAgent = userAgent || 'unknown';
            const safeEnhancedData = enhancedData || {};
            
            // 1. 核心稳定特征（权重最高）
            const coreFeatures = StableVisitorIdGenerator.extractCoreFeatures(safeUserAgent, safeEnhancedData);
            
            // 2. 辅助特征（用于区分相似设备）
            const auxiliaryFeatures = StableVisitorIdGenerator.extractAuxiliaryFeatures(safeEnhancedData);
            
            // 3. 组合特征生成稳定指纹
            const stableFingerprint = StableVisitorIdGenerator.combineFeatures(safeRealIP, coreFeatures, auxiliaryFeatures);
            
            // 4. 生成6位访客ID
            return crypto.createHash('md5')
                .update(stableFingerprint)
                .digest('hex')
                .substring(0, 6)
                .toUpperCase();
        } catch (error) {
            console.error('生成稳定访客ID时发生错误:', error);
            // 返回基于时间戳的备用ID
            const fallbackHash = crypto.createHash('md5')
                .update(`fallback_${Date.now()}_${Math.random()}`)
                .digest('hex');
            return fallbackHash.substring(0, 6).toUpperCase();
        }
    }
    
    /**
     * 提取核心稳定特征
     * 这些特征在短期内不会发生变化
     */
    static extractCoreFeatures(userAgent, enhancedData) {
        const features = [];
        
        // 1. 浏览器核心信息（去除版本号的微小变化）
        const browserCore = StableVisitorIdGenerator.extractBrowserCore(userAgent);
        features.push(browserCore);
        
        // 2. 操作系统核心信息
        const osCore = StableVisitorIdGenerator.extractOSCore(userAgent);
        features.push(osCore);
        
        // 3. 屏幕分辨率（相对稳定）
        if (enhancedData.screenWidth && enhancedData.screenHeight) {
            features.push(`${enhancedData.screenWidth}x${enhancedData.screenHeight}`);
        }
        
        // 4. 时区（相对稳定）
        if (enhancedData.timezone) {
            features.push(enhancedData.timezone);
        }
        
        // 5. 语言设置（相对稳定）
        if (enhancedData.language) {
            features.push(enhancedData.language);
        }
        
        return features.join('|');
    }
    
    /**
     * 提取辅助特征
     * 用于在核心特征相同时进行区分
     */
    static extractAuxiliaryFeatures(enhancedData) {
        const features = [];
        
        // 1. 硬件并发数（CPU核心数）
        if (enhancedData.hardwareConcurrency) {
            features.push(`cpu:${enhancedData.hardwareConcurrency}`);
        }
        
        // 2. 设备内存（如果可用）
        if (enhancedData.deviceMemory) {
            features.push(`mem:${enhancedData.deviceMemory}`);
        }
        
        // 3. 触摸点数（区分移动设备）
        if (enhancedData.maxTouchPoints !== undefined && enhancedData.maxTouchPoints !== null) {
            features.push(`touch:${enhancedData.maxTouchPoints}`);
        }
        
        // 4. 平台信息
        if (enhancedData.platform) {
            features.push(`platform:${enhancedData.platform}`);
        }
        
        return features.join('|');
    }
    
    /**
     * 提取浏览器核心特征
     */
    static extractBrowserCore(userAgent) {
        if (!userAgent || typeof userAgent !== 'string') {
            return 'unknown:0';
        }
        const ua = userAgent.toLowerCase();
        
        // Chrome/Chromium系列
        if (ua.includes('chrome') && !ua.includes('edg')) {
            const chromeMatch = ua.match(/chrome\/(\d+)/);
            const majorVersion = chromeMatch ? Math.floor(chromeMatch[1] / 10) * 10 : 'unknown'; // 按10版本分组
            return `chrome:${majorVersion}`;
        }
        
        // Edge
        if (ua.includes('edg')) {
            const edgeMatch = ua.match(/edg\/(\d+)/);
            const majorVersion = edgeMatch ? Math.floor(edgeMatch[1] / 10) * 10 : 'unknown';
            return `edge:${majorVersion}`;
        }
        
        // Firefox
        if (ua.includes('firefox')) {
            const firefoxMatch = ua.match(/firefox\/(\d+)/);
            const majorVersion = firefoxMatch ? Math.floor(firefoxMatch[1] / 10) * 10 : 'unknown';
            return `firefox:${majorVersion}`;
        }
        
        // Safari
        if (ua.includes('safari') && !ua.includes('chrome')) {
            const safariMatch = ua.match(/version\/(\d+)/);
            const majorVersion = safariMatch ? Math.floor(safariMatch[1] / 2) * 2 : 'unknown'; // 按2版本分组
            return `safari:${majorVersion}`;
        }
        
        return 'unknown-browser';
    }
    
    /**
     * 提取操作系统核心特征
     */
    static extractOSCore(userAgent) {
        if (!userAgent || typeof userAgent !== 'string') {
            return 'unknown:0';
        }
        const ua = userAgent.toLowerCase();
        
        // Windows
        if (ua.includes('windows nt')) {
            const winMatch = ua.match(/windows nt (\d+\.\d+)/);
            return winMatch ? `windows:${winMatch[1]}` : 'windows:unknown';
        }
        
        // macOS
        if (ua.includes('mac os x')) {
            const macMatch = ua.match(/mac os x (\d+)_(\d+)/);
            return macMatch ? `macos:${macMatch[1]}.${macMatch[2]}` : 'macos:unknown';
        }
        
        // iOS
        if (ua.includes('iphone') || ua.includes('ipad')) {
            const iosMatch = ua.match(/os (\d+)_(\d+)/);
            return iosMatch ? `ios:${iosMatch[1]}.${iosMatch[2]}` : 'ios:unknown';
        }
        
        // Android
        if (ua.includes('android')) {
            const androidMatch = ua.match(/android (\d+)/);
            return androidMatch ? `android:${androidMatch[1]}` : 'android:unknown';
        }
        
        // Linux
        if (ua.includes('linux')) {
            return 'linux';
        }
        
        return 'unknown-os';
    }
    
    /**
     * 组合所有特征
     */
    static combineFeatures(realIP, coreFeatures, auxiliaryFeatures) {
        // IP地址是最重要的标识符
        const components = [
            `ip:${realIP}`,
            `core:${coreFeatures}`,
            `aux:${auxiliaryFeatures}`
        ];
        
        return components.join('::');
    }
    
    /**
     * 验证两个访客是否为同一人（用于调试和验证）
     */
    static isSameVisitor(visitor1, visitor2) {
        const id1 = this.generateStableVisitorId(visitor1);
        const id2 = this.generateStableVisitorId(visitor2);
        return id1 === id2;
    }
    
    /**
     * 获取访客特征摘要（用于调试）
     */
    static getVisitorSummary({ realIP, userAgent, enhancedData = {} }) {
        const coreFeatures = this.extractCoreFeatures(userAgent, enhancedData);
        const auxiliaryFeatures = this.extractAuxiliaryFeatures(enhancedData);
        const visitorId = this.generateStableVisitorId({ realIP, userAgent, enhancedData });
        
        return {
            visitorId,
            realIP,
            coreFeatures,
            auxiliaryFeatures,
            browserCore: this.extractBrowserCore(userAgent),
            osCore: this.extractOSCore(userAgent)
        };
    }
}

module.exports = StableVisitorIdGenerator;