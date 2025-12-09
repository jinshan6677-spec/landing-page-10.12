const axios = require('axios');
const crypto = require('crypto');

/**
 * 专业级IP地址检测器
 * 实现多层检测机制，确保获取真实的终端用户IP地址
 * 排除代理、VPN等中间层干扰
 */
class IPDetector {
    constructor() {
        // IP检测优先级顺序（从最可靠到最不可靠）
        this.headerPriority = [
            'cf-connecting-ip',        // Cloudflare真实IP
            'true-client-ip',          // Akamai真实IP
            'x-real-ip',               // Nginx代理真实IP
            'x-forwarded-for',         // 标准代理转发IP
            'x-client-ip',             // 客户端IP
            'x-forwarded',             // 转发IP
            'forwarded-for',           // 转发IP
            'forwarded',               // RFC 7239标准
            'x-cluster-client-ip',     // 集群客户端IP
            'x-originating-ip',        // 原始IP
            'x-remote-ip',             // 远程IP
            'x-remote-addr'            // 远程地址
        ];
        
        // 已知的代理/VPN IP段（示例，实际应用中需要更完整的数据库）
        this.knownProxyRanges = [
            '10.0.0.0/8',      // 私有网络
            '172.16.0.0/12',   // 私有网络
            '192.168.0.0/16',  // 私有网络
            '127.0.0.0/8',     // 本地回环
            '169.254.0.0/16',  // 链路本地
            '::1/128',         // IPv6本地回环
            'fc00::/7',        // IPv6私有网络
            'fe80::/10'        // IPv6链路本地
        ];
        
        // 外部IP检测服务列表（用于验证）
        this.externalServices = [
            'https://api.ipify.org?format=json',
            'https://ipapi.co/json/',
            'https://httpbin.org/ip',
            'https://api.myip.com'
        ];
    }
    
    /**
     * 从HTTP请求中提取真实IP地址
     * @param {Object} req - Express请求对象
     * @returns {Object} IP检测结果
     */
    async extractRealIP(req) {
        const detectionResult = {
            realIP: null,
            detectedIPs: [],
            confidence: 0,
            method: null,
            warnings: [],
            metadata: {
                userAgent: req.headers['user-agent'] || 'unknown',
                timestamp: new Date().toISOString(),
                headers: this.sanitizeHeaders(req.headers)
            }
        };
        
        try {
            // 第一步：从HTTP头部提取所有可能的IP地址
            const candidateIPs = this.extractCandidateIPs(req);
            detectionResult.detectedIPs = candidateIPs;
            
            // 第二步：验证和过滤IP地址
            const validIPs = this.validateAndFilterIPs(candidateIPs);
            
            // 第三步：选择最可能的真实IP
            const selectedIP = this.selectBestIP(validIPs, req);
            
            if (selectedIP) {
                detectionResult.realIP = selectedIP.ip;
                detectionResult.confidence = selectedIP.confidence;
                detectionResult.method = selectedIP.method;
                
                // 第四步：进行额外的验证检查
                await this.performAdditionalValidation(detectionResult);
            } else {
                // 如果无法获取有效IP，使用连接IP作为后备
                const fallbackIP = this.getFallbackIP(req);
                detectionResult.realIP = fallbackIP;
                detectionResult.confidence = 30; // 低置信度
                detectionResult.method = 'fallback';
                detectionResult.warnings.push('使用后备IP地址，可能不准确');
            }
            
        } catch (error) {
            detectionResult.warnings.push(`IP检测过程中发生错误: ${error.message}`);
            detectionResult.realIP = this.getFallbackIP(req);
            detectionResult.confidence = 20;
            detectionResult.method = 'error_fallback';
        }
        
        return detectionResult;
    }
    
    /**
     * 从请求头中提取候选IP地址
     * @param {Object} req - Express请求对象
     * @returns {Array} 候选IP地址列表
     */
    extractCandidateIPs(req) {
        const candidates = [];
        
        // 按优先级检查各个头部
        for (const header of this.headerPriority) {
            const value = req.headers[header];
            if (value) {
                // 处理可能包含多个IP的情况（如X-Forwarded-For）
                const ips = this.parseIPHeader(value);
                ips.forEach(ip => {
                    candidates.push({
                        ip: ip.trim(),
                        source: header,
                        priority: this.headerPriority.indexOf(header)
                    });
                });
            }
        }
        
        // 添加连接IP作为候选
        const connectionIP = req.connection?.remoteAddress || 
                           req.socket?.remoteAddress || 
                           req.ip;
        if (connectionIP) {
            candidates.push({
                ip: this.normalizeIP(connectionIP),
                source: 'connection',
                priority: 999 // 最低优先级
            });
        }
        
        return candidates;
    }
    
    /**
     * 解析IP头部值（处理多IP情况）
     * @param {string} headerValue - 头部值
     * @returns {Array} IP地址数组
     */
    parseIPHeader(headerValue) {
        // 处理X-Forwarded-For等可能包含多个IP的头部
        return headerValue.split(/[,;]/).map(ip => {
            // 移除端口号
            return ip.replace(/:\d+$/, '').trim();
        }).filter(ip => ip && this.isValidIPFormat(ip));
    }
    
    /**
     * 验证和过滤IP地址
     * @param {Array} candidates - 候选IP列表
     * @returns {Array} 有效IP列表
     */
    validateAndFilterIPs(candidates) {
        return candidates
            .filter(candidate => {
                const ip = candidate.ip;
                
                // 基本格式验证
                if (!this.isValidIPFormat(ip)) {
                    return false;
                }
                
                // 排除私有网络和本地地址
                if (this.isPrivateOrLocalIP(ip)) {
                    return false;
                }
                
                // 排除已知的代理/VPN IP段
                if (this.isKnownProxyIP(ip)) {
                    return false;
                }
                
                return true;
            })
            .map(candidate => ({
                ...candidate,
                confidence: this.calculateIPConfidence(candidate)
            }));
    }
    
    /**
     * 选择最佳IP地址
     * @param {Array} validIPs - 有效IP列表
     * @param {Object} req - 请求对象
     * @returns {Object|null} 最佳IP选择结果
     */
    selectBestIP(validIPs, req) {
        if (validIPs.length === 0) {
            return null;
        }
        
        // 按置信度和优先级排序
        validIPs.sort((a, b) => {
            if (a.confidence !== b.confidence) {
                return b.confidence - a.confidence; // 置信度高的优先
            }
            return a.priority - b.priority; // 优先级高的优先
        });
        
        const bestIP = validIPs[0];
        
        return {
            ip: bestIP.ip,
            confidence: bestIP.confidence,
            method: `header_${bestIP.source}`
        };
    }
    
    /**
     * 计算IP地址的置信度
     * @param {Object} candidate - 候选IP对象
     * @returns {number} 置信度分数（0-100）
     */
    calculateIPConfidence(candidate) {
        let confidence = 50; // 基础分数
        
        // 根据头部来源调整置信度
        const headerBonus = {
            'cf-connecting-ip': 40,
            'true-client-ip': 35,
            'x-real-ip': 30,
            'x-forwarded-for': 20,
            'x-client-ip': 15
        };
        
        confidence += headerBonus[candidate.source] || 0;
        
        // 根据IP类型调整
        if (this.isIPv4(candidate.ip)) {
            confidence += 10; // IPv4更常见，置信度稍高
        }
        
        // 确保置信度在合理范围内
        return Math.min(100, Math.max(0, confidence));
    }
    
    /**
     * 执行额外的验证检查
     * @param {Object} result - 检测结果对象
     */
    async performAdditionalValidation(result) {
        try {
            // 检查IP地理位置合理性
            const geoInfo = await this.getIPGeolocation(result.realIP);
            if (geoInfo) {
                result.metadata.geolocation = geoInfo;
                
                // 如果地理位置显示为已知的VPN/代理服务商，降低置信度
                if (this.isKnownVPNProvider(geoInfo)) {
                    result.confidence = Math.max(20, result.confidence - 30);
                    result.warnings.push('检测到可能的VPN/代理服务商');
                }
            }
            
            // 检查IP是否在黑名单中
            if (await this.isIPBlacklisted(result.realIP)) {
                result.confidence = Math.max(10, result.confidence - 40);
                result.warnings.push('IP地址在黑名单中');
            }
            
        } catch (error) {
            result.warnings.push(`额外验证失败: ${error.message}`);
        }
    }
    
    /**
     * 获取IP地理位置信息
     * @param {string} ip - IP地址
     * @returns {Object|null} 地理位置信息
     */
    async getIPGeolocation(ip) {
        try {
            // 使用免费的IP地理位置API
            const response = await axios.get(`http://ip-api.com/json/${ip}`, {
                timeout: 3000
            });
            
            if (response.data && response.data.status === 'success') {
                return {
                    country: response.data.country,
                    region: response.data.regionName,
                    city: response.data.city,
                    isp: response.data.isp,
                    org: response.data.org,
                    timezone: response.data.timezone
                };
            }
        } catch (error) {
            // 地理位置查询失败不影响主要功能
            console.warn('IP地理位置查询失败:', error.message);
        }
        
        return null;
    }
    
    /**
     * 检查是否为已知的VPN/代理服务商
     * @param {Object} geoInfo - 地理位置信息
     * @returns {boolean} 是否为VPN/代理
     */
    isKnownVPNProvider(geoInfo) {
        const vpnKeywords = [
            'vpn', 'proxy', 'hosting', 'datacenter', 'cloud',
            'amazon', 'google cloud', 'microsoft azure',
            'digitalocean', 'linode', 'vultr'
        ];
        
        const orgLower = (geoInfo.org || '').toLowerCase();
        const ispLower = (geoInfo.isp || '').toLowerCase();
        
        return vpnKeywords.some(keyword => 
            orgLower.includes(keyword) || ispLower.includes(keyword)
        );
    }
    
    /**
     * 检查IP是否在黑名单中
     * @param {string} ip - IP地址
     * @returns {boolean} 是否在黑名单中
     */
    async isIPBlacklisted(ip) {
        // 这里可以集成各种IP黑名单服务
        // 例如：AbuseIPDB, VirusTotal等
        // 为了演示，这里只做简单检查
        
        try {
            // 示例：检查是否为Tor出口节点
            // 实际应用中可以集成更多的黑名单服务
            return false; // 暂时返回false
        } catch (error) {
            return false;
        }
    }
    
    /**
     * 验证IP地址格式
     * @param {string} ip - IP地址
     * @returns {boolean} 是否为有效格式
     */
    isValidIPFormat(ip) {
        // IPv4正则表达式
        const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        
        // IPv6正则表达式（简化版）
        const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$/;
        
        return ipv4Regex.test(ip) || ipv6Regex.test(ip);
    }
    
    /**
     * 检查是否为IPv4地址
     * @param {string} ip - IP地址
     * @returns {boolean} 是否为IPv4
     */
    isIPv4(ip) {
        const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return ipv4Regex.test(ip);
    }
    
    /**
     * 检查是否为私有或本地IP
     * @param {string} ip - IP地址
     * @returns {boolean} 是否为私有/本地IP
     */
    isPrivateOrLocalIP(ip) {
        // IPv4私有地址范围
        const privateRanges = [
            /^10\./,                    // 10.0.0.0/8
            /^172\.(1[6-9]|2[0-9]|3[01])\./,  // 172.16.0.0/12
            /^192\.168\./,              // 192.168.0.0/16
            /^127\./,                   // 127.0.0.0/8
            /^169\.254\./,              // 169.254.0.0/16
            /^0\./                      // 0.0.0.0/8
        ];
        
        // IPv6本地地址
        if (ip === '::1' || ip.startsWith('fe80:') || ip.startsWith('fc00:')) {
            return true;
        }
        
        return privateRanges.some(range => range.test(ip));
    }
    
    /**
     * 检查是否为已知代理IP
     * @param {string} ip - IP地址
     * @returns {boolean} 是否为代理IP
     */
    isKnownProxyIP(ip) {
        // 这里可以集成代理IP数据库
        // 例如：MaxMind GeoIP2, IP2Location等
        // 为了演示，这里只做基本检查
        return false;
    }
    
    /**
     * 规范化IP地址
     * @param {string} ip - 原始IP地址
     * @returns {string} 规范化后的IP地址
     */
    normalizeIP(ip) {
        if (!ip) return '127.0.0.1'; // 返回默认值而不是null
        
        // 移除IPv6映射的IPv4前缀
        if (ip.startsWith('::ffff:')) {
            return ip.substring(7);
        }
        
        // 将IPv6本地回环转换为IPv4
        if (ip === '::1') {
            return '127.0.0.1';
        }
        
        return ip;
    }
    
    /**
     * 获取后备IP地址
     * @param {Object} req - 请求对象
     * @returns {string} 后备IP地址
     */
    getFallbackIP(req) {
        const fallbackIP = this.normalizeIP(
            req.connection?.remoteAddress || 
            req.socket?.remoteAddress || 
            req.ip || 
            '127.0.0.1'
        );
        
        // 确保永远不返回null，提供默认值
        return fallbackIP || '127.0.0.1';
    }
    
    /**
     * 清理敏感的请求头信息
     * @param {Object} headers - 原始请求头
     * @returns {Object} 清理后的请求头
     */
    sanitizeHeaders(headers) {
        const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key'];
        const sanitized = {};
        
        Object.keys(headers).forEach(key => {
            if (!sensitiveHeaders.includes(key.toLowerCase())) {
                sanitized[key] = headers[key];
            }
        });
        
        return sanitized;
    }
    
    /**
     * 生成IP检测报告
     * @param {Object} result - 检测结果
     * @returns {string} 格式化的报告
     */
    generateReport(result) {
        const report = [
            `=== IP检测报告 ===`,
            `检测到的真实IP: ${result.realIP}`,
            `置信度: ${result.confidence}%`,
            `检测方法: ${result.method}`,
            `检测时间: ${result.metadata.timestamp}`,
            ``,
            `候选IP地址:`,
            ...result.detectedIPs.map(ip => `  - ${ip.ip} (来源: ${ip.source})`),
            ``,
            `警告信息:`,
            ...result.warnings.map(warning => `  - ${warning}`),
            ``,
            `地理位置信息:`,
            result.metadata.geolocation ? 
                `  国家: ${result.metadata.geolocation.country}` : '  未获取到地理位置信息',
            `==================`
        ];
        
        return report.join('\n');
    }
}

module.exports = IPDetector;