const IPDetector = require('./ipDetector');
const express = require('express');

/**
 * IP检测测试工具
 * 用于测试和验证专业级IP检测功能
 */
class IPTestTool {
    constructor() {
        this.ipDetector = new IPDetector();
    }
    
    /**
     * 创建模拟请求对象
     * @param {Object} options - 模拟选项
     * @returns {Object} 模拟的Express请求对象
     */
    createMockRequest(options = {}) {
        const mockReq = {
            headers: {
                'user-agent': options.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'accept-language': options.acceptLanguage || 'zh-CN,zh;q=0.9,en;q=0.8',
                'accept-encoding': options.acceptEncoding || 'gzip, deflate, br',
                ...options.headers
            },
            connection: {
                remoteAddress: options.connectionIP || '127.0.0.1'
            },
            socket: {
                remoteAddress: options.socketIP || '127.0.0.1'
            },
            ip: options.ip || '127.0.0.1',
            get: function(headerName) {
                return this.headers[headerName.toLowerCase()];
            }
        };
        
        return mockReq;
    }
    
    /**
     * 测试基本IP检测功能
     */
    async testBasicDetection() {
        console.log('\n=== 基本IP检测测试 ===');
        
        const testCases = [
            {
                name: '本地IP测试',
                options: {
                    connectionIP: '127.0.0.1',
                    headers: {}
                }
            },
            {
                name: '公网IP测试',
                options: {
                    connectionIP: '8.8.8.8',
                    headers: {}
                }
            },
            {
                name: 'X-Forwarded-For测试',
                options: {
                    connectionIP: '192.168.1.1',
                    headers: {
                        'x-forwarded-for': '203.0.113.1, 192.168.1.1'
                    }
                }
            },
            {
                name: 'Cloudflare真实IP测试',
                options: {
                    connectionIP: '192.168.1.1',
                    headers: {
                        'cf-connecting-ip': '203.0.113.2',
                        'x-forwarded-for': '203.0.113.1'
                    }
                }
            },
            {
                name: '多层代理测试',
                options: {
                    connectionIP: '10.0.0.1',
                    headers: {
                        'x-real-ip': '203.0.113.3',
                        'x-forwarded-for': '203.0.113.3, 172.16.0.1, 10.0.0.1',
                        'x-client-ip': '203.0.113.3'
                    }
                }
            }
        ];
        
        for (const testCase of testCases) {
            console.log(`\n--- ${testCase.name} ---`);
            const mockReq = this.createMockRequest(testCase.options);
            
            try {
                const result = await this.ipDetector.extractRealIP(mockReq);
                console.log('检测结果:', {
                    真实IP: result.realIP,
                    置信度: `${result.confidence}%`,
                    检测方法: result.method,
                    候选IP数量: result.detectedIPs.length,
                    警告数量: result.warnings.length
                });
                
                if (result.warnings.length > 0) {
                    console.log('警告信息:', result.warnings);
                }
            } catch (error) {
                console.error('检测失败:', error.message);
            }
        }
    }
    
    /**
     * 测试IP验证功能
     */
    async testIPValidation() {
        console.log('\n=== IP验证功能测试 ===');
        
        const testIPs = [
            { ip: '192.168.1.1', expected: '私有IP' },
            { ip: '10.0.0.1', expected: '私有IP' },
            { ip: '172.16.0.1', expected: '私有IP' },
            { ip: '127.0.0.1', expected: '本地IP' },
            { ip: '8.8.8.8', expected: '公网IP' },
            { ip: '203.0.113.1', expected: '公网IP' },
            { ip: '::1', expected: 'IPv6本地IP' },
            { ip: 'fe80::1', expected: 'IPv6链路本地IP' },
            { ip: 'invalid-ip', expected: '无效IP' }
        ];
        
        for (const test of testIPs) {
            console.log(`\n测试IP: ${test.ip}`);
            console.log('预期结果:', test.expected);
            
            const isValid = this.ipDetector.isValidIPFormat(test.ip);
            const isPrivate = this.ipDetector.isPrivateOrLocalIP(test.ip);
            const isIPv4 = this.ipDetector.isIPv4(test.ip);
            
            console.log('验证结果:', {
                格式有效: isValid,
                是否私有: isPrivate,
                是否IPv4: isIPv4
            });
        }
    }
    
    /**
     * 测试地理位置检测
     */
    async testGeolocation() {
        console.log('\n=== 地理位置检测测试 ===');
        
        const testIPs = [
            '8.8.8.8',      // Google DNS
            '1.1.1.1',      // Cloudflare DNS
            '114.114.114.114' // 中国DNS
        ];
        
        for (const ip of testIPs) {
            console.log(`\n测试IP: ${ip}`);
            
            try {
                const geoInfo = await this.ipDetector.getIPGeolocation(ip);
                if (geoInfo) {
                    console.log('地理位置信息:', {
                        国家: geoInfo.country,
                        地区: geoInfo.region,
                        城市: geoInfo.city,
                        ISP: geoInfo.isp,
                        组织: geoInfo.org,
                        时区: geoInfo.timezone
                    });
                    
                    const isVPN = this.ipDetector.isKnownVPNProvider(geoInfo);
                    console.log('VPN检测:', isVPN ? '可能是VPN/代理' : '正常IP');
                } else {
                    console.log('无法获取地理位置信息');
                }
            } catch (error) {
                console.error('地理位置检测失败:', error.message);
            }
        }
    }
    
    /**
     * 性能测试
     */
    async testPerformance() {
        console.log('\n=== 性能测试 ===');
        
        const testCount = 100;
        const mockReq = this.createMockRequest({
            connectionIP: '203.0.113.1',
            headers: {
                'x-forwarded-for': '203.0.113.1, 192.168.1.1'
            }
        });
        
        console.log(`执行 ${testCount} 次IP检测...`);
        
        const startTime = Date.now();
        const results = [];
        
        for (let i = 0; i < testCount; i++) {
            try {
                const result = await this.ipDetector.extractRealIP(mockReq);
                results.push(result);
            } catch (error) {
                console.error(`第 ${i + 1} 次检测失败:`, error.message);
            }
        }
        
        const endTime = Date.now();
        const totalTime = endTime - startTime;
        const avgTime = totalTime / testCount;
        
        console.log('性能测试结果:', {
            总耗时: `${totalTime}ms`,
            平均耗时: `${avgTime.toFixed(2)}ms`,
            成功次数: results.length,
            失败次数: testCount - results.length,
            成功率: `${((results.length / testCount) * 100).toFixed(2)}%`
        });
        
        // 分析置信度分布
        const confidenceDistribution = {};
        results.forEach(result => {
            const range = Math.floor(result.confidence / 10) * 10;
            const key = `${range}-${range + 9}`;
            confidenceDistribution[key] = (confidenceDistribution[key] || 0) + 1;
        });
        
        console.log('置信度分布:', confidenceDistribution);
    }
    
    /**
     * 生成测试报告
     */
    async generateTestReport() {
        console.log('\n' + '='.repeat(60));
        console.log('           专业级IP检测功能测试报告');
        console.log('='.repeat(60));
        
        try {
            await this.testBasicDetection();
            await this.testIPValidation();
            await this.testGeolocation();
            await this.testPerformance();
            
            console.log('\n' + '='.repeat(60));
            console.log('                  测试完成');
            console.log('='.repeat(60));
            
        } catch (error) {
            console.error('\n测试过程中发生错误:', error);
        }
    }
    
    /**
     * 交互式测试模式
     */
    async interactiveTest() {
        const readline = require('readline');
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        
        console.log('\n=== 交互式IP检测测试 ===');
        console.log('输入 "exit" 退出测试');
        
        const askQuestion = (question) => {
            return new Promise((resolve) => {
                rl.question(question, resolve);
            });
        };
        
        while (true) {
            try {
                const input = await askQuestion('\n请输入要测试的IP地址（或输入exit退出）: ');
                
                if (input.toLowerCase() === 'exit') {
                    break;
                }
                
                if (!input.trim()) {
                    console.log('请输入有效的IP地址');
                    continue;
                }
                
                const mockReq = this.createMockRequest({
                    connectionIP: input.trim(),
                    headers: {}
                });
                
                const result = await this.ipDetector.extractRealIP(mockReq);
                
                console.log('\n检测结果:');
                console.log(this.ipDetector.generateReport(result));
                
            } catch (error) {
                console.error('检测失败:', error.message);
            }
        }
        
        rl.close();
        console.log('\n测试结束');
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    const testTool = new IPTestTool();
    
    // 检查命令行参数
    const args = process.argv.slice(2);
    
    if (args.includes('--interactive') || args.includes('-i')) {
        testTool.interactiveTest();
    } else {
        testTool.generateTestReport();
    }
}

module.exports = IPTestTool;