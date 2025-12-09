/**
 * 增强版访问来源分类器
 * 实现优先级处理：UTM参数 → Referrer解析 → 其他来源/直接访问
 */
class EnhancedSourceClassifier {
    constructor() {
        // 定义来源分类配置
        this.sourceConfig = {
            // 搜索引擎
            'Google': {
                domains: ['google.com', 'google.co.jp', 'google.co.uk', 'google.de', 'google.fr', 'google.ca', 'google.com.au'],
                utmMatches: ['google', 'google_ads', 'google_search'],
                priority: 1,
                category: 'search_engine'
            },
            'Bing': {
                domains: ['bing.com'],
                utmMatches: ['bing'],
                priority: 1,
                category: 'search_engine'
            },
            '百度': {
                domains: ['baidu.com'],
                utmMatches: ['baidu'],
                priority: 1,
                category: 'search_engine'
            },
            // 视频平台
            'YouTube': {
                domains: ['youtube.com', 'youtu.be', 'm.youtube.com'],
                utmMatches: ['youtube', 'yt'],
                priority: 2,
                category: 'video_platform'
            },
            'TikTok': {
                domains: ['tiktok.com', 'vm.tiktok.com'],
                utmMatches: ['tiktok'],
                priority: 2,
                category: 'video_platform'
            },
            '抖音': {
                domains: ['douyin.com'],
                utmMatches: ['douyin'],
                priority: 2,
                category: 'video_platform'
            },
            // 社交媒体
            'Facebook': {
                domains: ['facebook.com', 'fb.com', 'm.facebook.com', 'l.facebook.com', 'lm.facebook.com'],
                utmMatches: ['facebook', 'fb'],
                priority: 3,
                category: 'social_media'
            },
            'Instagram': {
                domains: ['instagram.com', 'ig.me'],
                utmMatches: ['instagram', 'ig'],
                priority: 3,
                category: 'social_media'
            },
            'Twitter/X': {
                domains: ['twitter.com', 'x.com', 't.co'],
                utmMatches: ['twitter', 'x_com', 'x'],
                priority: 3,
                category: 'social_media'
            },
            'LinkedIn': {
                domains: ['linkedin.com', 'lnkd.in'],
                utmMatches: ['linkedin', 'li'],
                priority: 3,
                category: 'social_media'
            },
            '微信': {
                domains: ['weixin.qq.com', 'mp.weixin.qq.com'],
                utmMatches: ['weixin', 'wechat'],
                priority: 3,
                category: 'social_media'
            },
            '微博': {
                domains: ['weibo.com', 'weibo.cn', 't.cn'],
                utmMatches: ['weibo'],
                priority: 3,
                category: 'social_media'
            },
            // 论坛和社区
            'Reddit': {
                domains: ['reddit.com', 'redd.it', 'www.reddit.com'],
                utmMatches: ['reddit'],
                priority: 4,
                category: 'forum'
            },
            '知乎': {
                domains: ['zhihu.com'],
                utmMatches: ['zhihu'],
                priority: 4,
                category: 'forum'
            },
            // 新闻媒体
            '新闻媒体': {
                domains: ['news.', 'cnn.com', 'bbc.com', 'nytimes.com', 'theguardian.com', 'xinhua.net', 'people.com.cn'],
                utmMatches: ['news', 'media'],
                priority: 5,
                category: 'news_media'
            }
        };

        // 来源优先级映射
        this.sourcePriority = {
            utm_source: 1,      // 最高优先级
            utm_medium: 2,      // 次优先级
            referrer: 3,        // 第三优先级
            fallback: 4         // 兜底处理
        };
    }

    /**
     * 分析访问来源（主方法）
     * @param {Object} visitData - 访问数据
     * @returns {Object} 分类结果
     */
    classifySource(visitData) {
        const { utm_source, utm_medium, utm_campaign, utm_term, utm_content, referrer } = visitData;

        // 1. 优先级1: UTM参数分析
        const utmResult = this.analyzeUTMParameters({
            utm_source,
            utm_medium,
            utm_campaign,
            utm_term,
            utm_content
        });

        if (utmResult.matched) {
            return {
                source: utmResult.source,
                medium: utmResult.medium,
                campaign: utm_campaign || '未指定',
                category: utmResult.category,
                confidence: 'high',
                method: 'utm_analysis',
                details: utmResult.details
            };
        }

        // 2. 优先级2: Referrer分析
        const referrerResult = this.analyzeReferrer(referrer);

        if (referrerResult.matched) {
            return {
                source: referrerResult.source,
                medium: 'referral',
                campaign: '自然流量',
                category: referrerResult.category,
                confidence: referrerResult.confidence,
                method: 'referrer_analysis',
                details: referrerResult.details
            };
        }

        // 3. 优先级3: 兜底处理
        return this.getFallbackClassification(referrer);
    }

    /**
     * UTM参数分析
     * @param {Object} utmParams - UTM参数对象
     * @returns {Object} 分析结果
     */
    analyzeUTMParameters(utmParams) {
        const { utm_source, utm_medium, utm_campaign } = utmParams;

        // 检查UTM参数是否存在
        if (!utm_source && !utm_medium) {
            return { matched: false };
        }

        // 尝试通过utm_source匹配平台
        if (utm_source) {
            const sourceMatch = this.matchUTMSource(utm_source.toLowerCase());
            if (sourceMatch) {
                return {
                    matched: true,
                    source: sourceMatch.name,
                    medium: utm_medium || 'utm',
                    category: sourceMatch.category,
                    details: {
                        original_utm_source: utm_source,
                        original_utm_medium: utm_medium,
                        matched_by: 'utm_source'
                    }
                };
            }
        }

        // 通过utm_medium推断来源类型
        if (utm_medium) {
            const mediumMatch = this.inferSourceFromMedium(utm_medium.toLowerCase(), utm_source);
            if (mediumMatch) {
                return {
                    matched: true,
                    source: mediumMatch.source,
                    medium: utm_medium,
                    category: mediumMatch.category,
                    details: {
                        original_utm_source: utm_source,
                        original_utm_medium: utm_medium,
                        matched_by: 'utm_medium'
                    }
                };
            }
        }

        // 如果有UTM参数但无法匹配，归类为付费推广
        if (utm_source || utm_medium) {
            return {
                matched: true,
                source: utm_source || '未知推广源',
                medium: utm_medium || 'paid',
                category: 'paid_advertising',
                details: {
                    original_utm_source: utm_source,
                    original_utm_medium: utm_medium,
                    matched_by: 'utm_fallback'
                }
            };
        }

        return { matched: false };
    }

    /**
     * 通过UTM source匹配平台
     * @param {string} utmSource - UTM来源
     * @returns {Object|null} 匹配结果
     */
    matchUTMSource(utmSource) {
        for (const [sourceName, config] of Object.entries(this.sourceConfig)) {
            if (config.utmMatches.some(match => utmSource.includes(match))) {
                return {
                    name: sourceName,
                    category: config.category,
                    confidence: 'high'
                };
            }
        }
        return null;
    }

    /**
     * 通过UTM medium推断来源
     * @param {string} utmMedium - UTM媒介
     * @param {string} utmSource - UTM来源（辅助）
     * @returns {Object|null} 推断结果
     */
    inferSourceFromMedium(utmMedium, utmSource) {
        const mediumMappings = {
            'cpc': { source: 'Google Ads', category: 'paid_advertising' },
            'ppc': { source: '付费点击', category: 'paid_advertising' },
            'display': { source: '展示广告', category: 'paid_advertising' },
            'banner': { source: '横幅广告', category: 'paid_advertising' },
            'social': { source: '社交媒体', category: 'social_media' },
            'email': { source: '邮件营销', category: 'email_marketing' },
            'sms': { source: '短信营销', category: 'sms_marketing' },
            'organic': { source: '自然搜索', category: 'search_engine' },
            'referral': { source: '外链推荐', category: 'referral' }
        };

        const mapping = mediumMappings[utmMedium];
        if (mapping) {
            // 如果有具体的utm_source，优先使用
            if (utmSource && utmSource !== 'undefined' && utmSource !== 'null') {
                mapping.source = utmSource;
            }
            return mapping;
        }

        return null;
    }

    /**
     * Referrer分析
     * @param {string} referrer - 来源URL
     * @returns {Object} 分析结果
     */
    analyzeReferrer(referrer) {
        if (!referrer || referrer === 'null' || referrer === '') {
            return { matched: false };
        }

        try {
            const url = new URL(referrer);
            const hostname = url.hostname.toLowerCase();

            // 精确域名匹配
            const sourceMatch = this.matchDomain(hostname);
            if (sourceMatch) {
                return {
                    matched: true,
                    source: sourceMatch.name,
                    category: sourceMatch.category,
                    confidence: 'high',
                    details: {
                        original_referrer: referrer,
                        matched_domain: hostname,
                        matched_by: 'exact_domain'
                    }
                };
            }

            // 子域名和模糊匹配
            const fuzzyMatch = this.fuzzyMatchDomain(hostname);
            if (fuzzyMatch) {
                return {
                    matched: true,
                    source: fuzzyMatch.name,
                    category: fuzzyMatch.category,
                    confidence: 'medium',
                    details: {
                        original_referrer: referrer,
                        matched_domain: hostname,
                        matched_by: 'fuzzy_domain'
                    }
                };
            }

            // 如果无法匹配，但有referrer，归类为外部链接
            return {
                matched: true,
                source: '外部链接',
                category: 'external_referral',
                confidence: 'low',
                details: {
                    original_referrer: referrer,
                    domain: hostname,
                    matched_by: 'external_fallback'
                }
            };

        } catch (error) {
            // URL解析失败，可能是格式错误的referrer
            return {
                matched: true,
                source: '异常来源',
                category: 'invalid_referrer',
                confidence: 'low',
                details: {
                    original_referrer: referrer,
                    error: error.message,
                    matched_by: 'error_handling'
                }
            };
        }
    }

    /**
     * 精确域名匹配
     * @param {string} hostname - 主机名
     * @returns {Object|null} 匹配结果
     */
    matchDomain(hostname) {
        for (const [sourceName, config] of Object.entries(this.sourceConfig)) {
            if (config.domains.includes(hostname)) {
                return {
                    name: sourceName,
                    category: config.category,
                    priority: config.priority
                };
            }
        }
        return null;
    }

    /**
     * 模糊域名匹配（子域名和包含匹配）
     * @param {string} hostname - 主机名
     * @returns {Object|null} 匹配结果
     */
    fuzzyMatchDomain(hostname) {
        for (const [sourceName, config] of Object.entries(this.sourceConfig)) {
            for (const domain of config.domains) {
                // 检查是否为子域名
                if (hostname.endsWith('.' + domain) || hostname.includes(domain)) {
                    return {
                        name: sourceName,
                        category: config.category,
                        priority: config.priority
                    };
                }
            }
        }
        return null;
    }

    /**
     * 兜底分类处理
     * @param {string} referrer - 来源URL
     * @returns {Object} 分类结果
     */
    getFallbackClassification(referrer) {
        if (!referrer || referrer === 'null' || referrer === '') {
            return {
                source: '直接访问',
                medium: 'none',
                campaign: '直接输入',
                category: 'direct',
                confidence: 'high',
                method: 'direct_access',
                details: {
                    reason: 'no_referrer'
                }
            };
        }

        return {
            source: '其他来源',
            medium: 'referral',
            campaign: '未分类',
            category: 'other',
            confidence: 'low',
            method: 'fallback',
            details: {
                original_referrer: referrer,
                reason: 'unclassified'
            }
        };
    }

    /**
     * 批量分类访问来源数据
     * @param {Array} visitData - 访问数据数组
     * @returns {Object} 统计结果
     */
    batchClassify(visitData) {
        const stats = {};
        const details = [];

        visitData.forEach(visit => {
            const result = this.classifySource(visit);

            if (!stats[result.source]) {
                stats[result.source] = {
                    count: 0,
                    category: result.category,
                    confidence: result.confidence,
                    methods: new Set()
                };
            }

            stats[result.source].count += (visit.count || 1);
            stats[result.source].methods.add(result.method);

            details.push({
                ...visit,
                classified_source: result.source,
                classified_category: result.category,
                classification_method: result.method,
                confidence: result.confidence
            });
        });

        // 转换methods Set为数组
        Object.keys(stats).forEach(source => {
            stats[source].methods = Array.from(stats[source].methods);
        });

        return {
            stats,
            details,
            total: visitData.length,
            classified: Object.keys(stats).length
        };
    }
}

module.exports = EnhancedSourceClassifier;