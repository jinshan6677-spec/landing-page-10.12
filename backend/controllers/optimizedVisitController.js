const { globalCache } = require('../utils/cacheManager');
const OptimizedFingerprintGenerator = require('../utils/optimizedFingerprintGenerator');
const OptimizedGeoDetector = require('../utils/optimizedGeoDetector');

/**
 * 优化的访问控制器
 * 集成缓存和优化算法
 */
class OptimizedVisitController {
    constructor() {
        this.fingerprintGenerator = new OptimizedFingerprintGenerator();
        this.geoDetector = new OptimizedGeoDetector();
    }

    // 优化的访问记录处理
    async recordVisit(req, res) {
        const startTime = Date.now();
        
        try {
            const {
                userAgent,
                referrer,
                path,
                screenResolution,
                language,
                timezone,
                utm_source,
                utm_medium,
                utm_campaign,
                utm_term,
                utm_content,
                landingPageUrl
            } = req.body;

            const ip = req.ip || req.connection.remoteAddress;
            
            // 使用缓存检查重复访问
            const visitKey = `visit_${ip}_${userAgent}_${path}`;
            const recentVisit = globalCache.get(visitKey);
            
            if (recentVisit && Date.now() - recentVisit < 30000) { // 30秒内重复访问
                return res.json({
                    success: true,
                    message: '访问已记录（缓存）',
                    sessionId: recentVisit.sessionId,
                    processingTime: Date.now() - startTime
                });
            }

            // 并行处理指纹和地理位置
            const [fingerprint, geoLocation] = await Promise.all([
                this.fingerprintGenerator.generateStableFingerprint(
                    userAgent, screenResolution, language, timezone
                ),
                this.geoDetector.detectLocation(ip)
            ]);

            // 生成session ID
            const sessionId = this.generateSessionId(ip, userAgent, fingerprint);

            // 记录访问（这里应该调用实际的数据库操作）
            const visitData = {
                ip,
                userAgent,
                referrer,
                path,
                screenResolution,
                language,
                timezone,
                fingerprint,
                sessionId,
                geoLocation,
                utm_source,
                utm_medium,
                utm_campaign,
                utm_term,
                utm_content,
                landingPageUrl,
                visitTime: new Date()
            };

            // 缓存访问记录
            globalCache.set(visitKey, {
                sessionId,
                timestamp: Date.now()
            }, 30000); // 30秒缓存

            const processingTime = Date.now() - startTime;

            res.json({
                success: true,
                message: '访问记录成功',
                sessionId,
                processingTime,
                geoLocation: geoLocation.confidence > 0.5 ? geoLocation : null
            });

        } catch (error) {
            console.error('记录访问失败:', error);
            res.status(500).json({
                success: false,
                message: '记录访问失败',
                processingTime: Date.now() - startTime
            });
        }
    }

    // 生成会话ID
    generateSessionId(ip, userAgent, fingerprint) {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2);
        return `${fingerprint}-${timestamp}-${random}`;
    }
}

module.exports = OptimizedVisitController;