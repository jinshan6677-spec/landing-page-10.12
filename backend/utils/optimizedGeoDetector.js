const axios = require('axios');

/**
 * 优化的地理位置检测器
 * 使用多个数据源提高准确性
 */
class OptimizedGeoDetector {
    constructor() {
        this.cache = new Map();
        this.cacheTimeout = 30 * 60 * 1000; // 30分钟缓存
        this.providers = [
            {
                name: 'ipapi',
                url: 'http://ip-api.com/json/',
                parse: this.parseIpApi.bind(this)
            },
            {
                name: 'ipinfo',
                url: 'https://ipinfo.io/',
                parse: this.parseIpInfo.bind(this)
            }
        ];
    }

    // 检测地理位置（多源验证）
    async detectLocation(ip) {
        if (!ip || ip === '127.0.0.1' || ip === '::1') {
            return this.getDefaultLocation();
        }

        // 检查缓存
        const cacheKey = ip;
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheTimeout) {
                return cached.location;
            }
        }

        const results = [];
        
        // 并行请求多个服务
        for (const provider of this.providers) {
            try {
                const response = await axios.get(`${provider.url}${ip}`, {
                    timeout: 3000,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (compatible; GeoDetector/1.0)'
                    }
                });
                
                const location = provider.parse(response.data);
                if (location) {
                    results.push({
                        provider: provider.name,
                        ...location
                    });
                }
            } catch (error) {
                console.warn(`地理位置检测服务 ${provider.name} 失败:`, error.message);
            }
        }

        // 合并结果
        const finalLocation = this.mergeLocationResults(results);
        
        // 缓存结果
        this.cache.set(cacheKey, {
            location: finalLocation,
            timestamp: Date.now()
        });

        return finalLocation;
    }

    // 解析ip-api.com响应
    parseIpApi(data) {
        if (data.status === 'success') {
            return {
                country: data.country,
                region: data.regionName,
                city: data.city,
                confidence: 0.8
            };
        }
        return null;
    }

    // 解析ipinfo.io响应
    parseIpInfo(data) {
        if (data.country) {
            const [city, region] = (data.region || '').split(',').map(s => s.trim());
            return {
                country: data.country,
                region: region || data.region,
                city: city || data.city,
                confidence: 0.7
            };
        }
        return null;
    }

    // 合并多个检测结果
    mergeLocationResults(results) {
        if (results.length === 0) {
            return this.getDefaultLocation();
        }

        if (results.length === 1) {
            return results[0];
        }

        // 选择置信度最高的结果
        const bestResult = results.reduce((best, current) => {
            return current.confidence > best.confidence ? current : best;
        });

        return bestResult;
    }

    // 获取默认位置
    getDefaultLocation() {
        return {
            country: 'Unknown',
            region: 'Unknown',
            city: 'Unknown',
            confidence: 0.1
        };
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

module.exports = OptimizedGeoDetector;