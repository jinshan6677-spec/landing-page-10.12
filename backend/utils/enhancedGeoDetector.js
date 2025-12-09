/**
 * 增强的地理位置检测器
 * 支持多个API源，提高地理位置检测的准确性
 */
const axios = require('axios');

class EnhancedGeoDetector {
    constructor() {
        // 配置多个地理位置API源
        this.apiSources = [
            {
                name: 'ip-api',
                url: (ip) => `http://ip-api.com/json/${ip}?fields=status,country,regionName,city,isp,org,timezone,proxy,hosting`,
                timeout: 3000,
                parseResponse: (data) => {
                    if (data.status === 'success') {
                        return {
                            country: data.country,
                            region: data.regionName,
                            city: data.city,
                            isp: data.isp,
                            org: data.org,
                            timezone: data.timezone,
                            isProxy: data.proxy || data.hosting || false,
                            confidence: data.proxy || data.hosting ? 60 : 85
                        };
                    }
                    return null;
                }
            },
            {
                name: 'ipapi',
                url: (ip) => `https://ipapi.co/${ip}/json/`,
                timeout: 4000,
                parseResponse: (data) => {
                    if (data.error) {
                        return null;
                    }
                    return {
                        country: data.country_name,
                        region: data.region,
                        city: data.city,
                        isp: data.org,
                        org: data.org,
                        timezone: data.timezone,
                        isProxy: false,
                        confidence: 80
                    };
                }
            },
            {
                name: 'ipinfo',
                url: (ip) => `https://ipinfo.io/${ip}/json`,
                timeout: 4000,
                parseResponse: (data) => {
                    if (data.bogon) {
                        return null;
                    }
                    const location = data.loc ? data.loc.split(',') : [null, null];
                    return {
                        country: data.country,
                        region: data.region,
                        city: data.city,
                        isp: data.org,
                        org: data.org,
                        timezone: data.timezone,
                        latitude: location[0],
                        longitude: location[1],
                        isProxy: false,
                        confidence: 75
                    };
                }
            }
        ];
        
        // 缓存机制，避免重复查询
        this.cache = new Map();
        this.cacheTimeout = 30 * 60 * 1000; // 30分钟缓存
        
        // 统计信息
        this.stats = {
            totalQueries: 0,
            cacheHits: 0,
            apiSuccesses: {},
            apiFailures: {}
        };
        
        // 初始化API统计
        this.apiSources.forEach(source => {
            this.stats.apiSuccesses[source.name] = 0;
            this.stats.apiFailures[source.name] = 0;
        });
    }
    
    /**
     * 获取IP地理位置信息（增强版）
     * @param {string} ip - IP地址
     * @returns {Object|null} 地理位置信息
     */
    async getIPGeolocation(ip) {
        this.stats.totalQueries++;
        
        // 检查缓存
        const cached = this.getFromCache(ip);
        if (cached) {
            this.stats.cacheHits++;
            return cached;
        }
        
        // 如果是本地IP，直接返回本地信息
        if (this.isLocalIP(ip)) {
            const localInfo = {
                country: 'China',
                region: 'Local',
                city: 'Local',
                isp: 'Local Network',
                org: 'Local Network',
                timezone: 'Asia/Shanghai',
                isProxy: false,
                confidence: 30,
                source: 'local'
            };
            this.setCache(ip, localInfo);
            return localInfo;
        }
        
        // 尝试多个API源
        const results = await this.queryMultipleSources(ip);
        
        if (results.length === 0) {
            console.warn(`所有地理位置API都失败，IP: ${ip}`);
            return null;
        }
        
        // 合并和验证结果
        const finalResult = this.mergeResults(results, ip);
        
        // 缓存结果
        if (finalResult) {
            this.setCache(ip, finalResult);
        }
        
        return finalResult;
    }
    
    /**
     * 查询多个API源
     * @param {string} ip - IP地址
     * @returns {Array} 查询结果数组
     */
    async queryMultipleSources(ip) {
        const promises = this.apiSources.map(source => 
            this.querySource(source, ip)
        );
        
        // 等待所有查询完成（不管成功失败）
        const results = await Promise.allSettled(promises);
        
        // 提取成功的结果
        return results
            .filter(result => result.status === 'fulfilled' && result.value)
            .map(result => result.value);
    }
    
    /**
     * 查询单个API源
     * @param {Object} source - API源配置
     * @param {string} ip - IP地址
     * @returns {Object|null} 查询结果
     */
    async querySource(source, ip) {
        try {
            const response = await axios.get(source.url(ip), {
                timeout: source.timeout,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });
            
            const parsed = source.parseResponse(response.data);
            if (parsed) {
                parsed.source = source.name;
                this.stats.apiSuccesses[source.name]++;
                return parsed;
            }
            
            this.stats.apiFailures[source.name]++;
            return null;
            
        } catch (error) {
            this.stats.apiFailures[source.name]++;
            console.warn(`${source.name} API查询失败 (IP: ${ip}):`, error.message);
            return null;
        }
    }
    
    /**
     * 合并多个API的结果
     * @param {Array} results - API查询结果数组
     * @param {string} ip - IP地址
     * @returns {Object} 合并后的结果
     */
    mergeResults(results, ip) {
        if (results.length === 0) {
            return null;
        }
        
        // 如果只有一个结果，直接返回
        if (results.length === 1) {
            return results[0];
        }
        
        // 多个结果时，进行智能合并
        const merged = {
            country: this.getMostCommonValue(results, 'country'),
            region: this.getMostCommonValue(results, 'region'),
            city: this.getMostCommonValue(results, 'city'),
            isp: this.getMostCommonValue(results, 'isp'),
            org: this.getMostCommonValue(results, 'org'),
            timezone: this.getMostCommonValue(results, 'timezone'),
            isProxy: results.some(r => r.isProxy),
            confidence: this.calculateMergedConfidence(results),
            sources: results.map(r => r.source),
            agreementLevel: this.calculateAgreementLevel(results)
        };
        
        // 添加质量评估
        merged.quality = this.assessResultQuality(merged, results);
        
        return merged;
    }
    
    /**
     * 获取最常见的值
     * @param {Array} results - 结果数组
     * @param {string} field - 字段名
     * @returns {string} 最常见的值
     */
    getMostCommonValue(results, field) {
        const values = results
            .map(r => r[field])
            .filter(v => v && v !== 'Unknown' && v !== 'unknown');
        
        if (values.length === 0) {
            return null;
        }
        
        // 统计频次
        const frequency = {};
        values.forEach(value => {
            frequency[value] = (frequency[value] || 0) + 1;
        });
        
        // 返回频次最高的值
        return Object.keys(frequency).reduce((a, b) => 
            frequency[a] > frequency[b] ? a : b
        );
    }
    
    /**
     * 计算合并后的置信度
     * @param {Array} results - 结果数组
     * @returns {number} 置信度
     */
    calculateMergedConfidence(results) {
        if (results.length === 1) {
            return results[0].confidence;
        }
        
        // 基础置信度为平均值
        const avgConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length;
        
        // 如果多个源一致，提高置信度
        const agreement = this.calculateAgreementLevel(results);
        const bonus = agreement * 10; // 一致性奖励
        
        return Math.min(95, avgConfidence + bonus);
    }
    
    /**
     * 计算结果一致性水平
     * @param {Array} results - 结果数组
     * @returns {number} 一致性水平 (0-1)
     */
    calculateAgreementLevel(results) {
        if (results.length <= 1) {
            return 1;
        }
        
        const fields = ['country', 'region', 'city'];
        let agreements = 0;
        let totalFields = 0;
        
        fields.forEach(field => {
            const values = results.map(r => r[field]).filter(v => v);
            if (values.length > 1) {
                totalFields++;
                const uniqueValues = new Set(values);
                if (uniqueValues.size === 1) {
                    agreements++;
                }
            }
        });
        
        return totalFields > 0 ? agreements / totalFields : 1;
    }
    
    /**
     * 评估结果质量
     * @param {Object} merged - 合并后的结果
     * @param {Array} results - 原始结果数组
     * @returns {string} 质量等级
     */
    assessResultQuality(merged, results) {
        if (merged.confidence >= 85 && merged.agreementLevel >= 0.8) {
            return 'high';
        } else if (merged.confidence >= 70 && merged.agreementLevel >= 0.6) {
            return 'medium';
        } else {
            return 'low';
        }
    }
    
    /**
     * 检查是否为本地IP
     * @param {string} ip - IP地址
     * @returns {boolean} 是否为本地IP
     */
    isLocalIP(ip) {
        const localPatterns = [
            /^127\./,           // 127.x.x.x
            /^192\.168\./,      // 192.168.x.x
            /^10\./,            // 10.x.x.x
            /^172\.(1[6-9]|2[0-9]|3[0-1])\./,  // 172.16.x.x - 172.31.x.x
            /^::1$/,            // IPv6 localhost
            /^fe80:/,           // IPv6 link-local
            /^fc00:/,           // IPv6 unique local
            /^fd00:/            // IPv6 unique local
        ];
        
        return localPatterns.some(pattern => pattern.test(ip));
    }
    
    /**
     * 从缓存获取数据
     * @param {string} ip - IP地址
     * @returns {Object|null} 缓存的数据
     */
    getFromCache(ip) {
        const cached = this.cache.get(ip);
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.data;
        }
        
        // 清理过期缓存
        if (cached) {
            this.cache.delete(ip);
        }
        
        return null;
    }
    
    /**
     * 设置缓存
     * @param {string} ip - IP地址
     * @param {Object} data - 要缓存的数据
     */
    setCache(ip, data) {
        this.cache.set(ip, {
            data: data,
            timestamp: Date.now()
        });
        
        // 限制缓存大小
        if (this.cache.size > 1000) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
    }
    
    /**
     * 清理缓存
     */
    clearCache() {
        this.cache.clear();
    }
    
    /**
     * 获取统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            ...this.stats,
            cacheSize: this.cache.size,
            cacheHitRate: this.stats.totalQueries > 0 ? 
                (this.stats.cacheHits / this.stats.totalQueries * 100).toFixed(2) + '%' : '0%'
        };
    }
    
    /**
     * 重置统计信息
     */
    resetStats() {
        this.stats = {
            totalQueries: 0,
            cacheHits: 0,
            apiSuccesses: {},
            apiFailures: {}
        };
        
        this.apiSources.forEach(source => {
            this.stats.apiSuccesses[source.name] = 0;
            this.stats.apiFailures[source.name] = 0;
        });
    }
}

module.exports = EnhancedGeoDetector;