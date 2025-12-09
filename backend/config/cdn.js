/**
 * CDN配置工具
 * 支持多种CDN服务提供商的配置和静态资源加速
 */

const path = require('path');

class CDNConfig {
    constructor() {
        this.config = {
            // CDN提供商配置
            provider: process.env.CDN_PROVIDER || 'cloudflare', // cloudflare, aws, azure, etc.

            // CloudFlare配置
            cloudflare: {
                zone: process.env.CLOUDFLARE_ZONE_ID,
                domain: process.env.CDN_DOMAIN || process.env.DOMAIN,
                apiToken: process.env.CLOUDFLARE_API_TOKEN,
                enabled: process.env.ENABLE_CLOUDFLARE === 'true'
            },

            // AWS CloudFront配置
            aws: {
                distributionId: process.env.AWS_CLOUDFRONT_DISTRIBUTION_ID,
                region: process.env.AWS_REGION || 'us-east-1',
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                enabled: process.env.ENABLE_AWS_CDN === 'true'
            },

            // Azure CDN配置
            azure: {
                profileName: process.env.AZURE_CDN_PROFILE,
                endpointName: process.env.AZURE_CDN_ENDPOINT,
                resourceGroupName: process.env.AZURE_RESOURCE_GROUP,
                enabled: process.env.ENABLE_AZURE_CDN === 'true'
            },

            // 通用CDN配置
            general: {
                baseUrl: process.env.CDN_BASE_URL,
                enabled: process.env.ENABLE_CDN === 'true'
            },

            // 静态资源配置
            staticResources: {
                images: '/uploads',
                css: '/static',
                js: '/js',
                assets: '/assets'
            },

            // 缓存配置
            caching: {
                images: {
                    maxAge: 31536000, // 1年
                    sMaxAge: 31536000,
                    staleWhileRevalidate: 86400 // 1天
                },
                css: {
                    maxAge: 31536000, // 1年
                    sMaxAge: 31536000,
                    staleWhileRevalidate: 3600 // 1小时
                },
                js: {
                    maxAge: 31536000, // 1年
                    sMaxAge: 31536000,
                    staleWhileRevalidate: 3600 // 1小时
                },
                html: {
                    maxAge: 300, // 5分钟
                    sMaxAge: 600, // 10分钟
                    staleWhileRevalidate: 60 // 1分钟
                }
            }
        };
    }

    /**
     * 获取CDN URL
     */
    getCDNUrl(resourcePath, resourceType = 'images') {
        const config = this.getActiveConfig();

        if (!config || !config.enabled) {
            return resourcePath;
        }

        const baseUrl = config.baseUrl || config.domain;
        if (!baseUrl) {
            console.warn('CDN配置不完整，回退到本地资源');
            return resourcePath;
        }

        // 确保路径以/开头
        const normalizedPath = resourcePath.startsWith('/') ? resourcePath : `/${resourcePath}`;

        // 构建完整的CDN URL
        const cdnUrl = `${baseUrl.replace(/\/$/, '')}${normalizedPath}`;

        return cdnUrl;
    }

    /**
     * 获取当前激活的CDN配置
     */
    getActiveConfig() {
        switch (this.config.provider) {
            case 'cloudflare':
                return this.config.cloudflare.enabled ? {
                    ...this.config.cloudflare,
                    baseUrl: `https://${this.config.cloudflare.domain}`
                } : null;

            case 'aws':
                return this.config.aws.enabled ? {
                    ...this.config.aws,
                    baseUrl: `https://${this.config.aws.distributionId}.cloudfront.net`
                } : null;

            case 'azure':
                return this.config.azure.enabled ? {
                    ...this.config.azure,
                    baseUrl: `https://${this.config.azure.endpointName}.azureedge.net`
                } : null;

            case 'general':
            default:
                return this.config.general.enabled ? this.config.general : null;
        }
    }

    /**
     * 生成缓存头
     */
    getCacheHeaders(resourceType = 'images') {
        const cacheConfig = this.config.caching[resourceType] || this.config.caching.images;

        return {
            'Cache-Control': `public, max-age=${cacheConfig.maxAge}, s-maxage=${cacheConfig.sMaxAge}, stale-while-revalidate=${cacheConfig.staleWhileRevalidate}`,
            'Vary': 'Accept-Encoding, Accept',
            'X-Content-Type-Options': 'nosniff'
        };
    }

    /**
     * 中间件：为静态资源设置CDN和缓存头
     */
    staticResourceMiddleware() {
        return (req, res, next) => {
            // 检查是否为静态资源请求
            const isStaticResource = this.isStaticResource(req.path);

            if (isStaticResource) {
                const resourceType = this.getResourceType(req.path);
                const cacheHeaders = this.getCacheHeaders(resourceType);

                // 设置缓存头
                Object.entries(cacheHeaders).forEach(([key, value]) => {
                    res.setHeader(key, value);
                });

                // 如果启用了CDN，添加CDN相关头
                const cdnConfig = this.getActiveConfig();
                if (cdnConfig && cdnConfig.enabled) {
                    res.setHeader('X-CDN-Provider', this.config.provider);
                    res.setHeader('X-CDN-Cache', 'HIT');
                }
            }

            next();
        };
    }

    /**
     * 判断是否为静态资源
     */
    isStaticResource(requestPath) {
        const staticPaths = Object.values(this.config.staticResources);
        return staticPaths.some(path => requestPath.startsWith(path));
    }

    /**
     * 获取资源类型
     */
    getResourceType(requestPath) {
        if (requestPath.includes('/uploads') || requestPath.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) {
            return 'images';
        }
        if (requestPath.includes('/static') || requestPath.endsWith('.css')) {
            return 'css';
        }
        if (requestPath.includes('/js') || requestPath.endsWith('.js')) {
            return 'js';
        }
        if (requestPath.endsWith('.html')) {
            return 'html';
        }
        return 'images'; // 默认
    }

    /**
     * 预加载关键资源
     */
    generatePreloadHeaders(criticalResources = []) {
        const preloadLinks = criticalResources.map(resource => {
            const cdnUrl = this.getCDNUrl(resource.path, resource.type);
            const asType = this.getPreloadAsType(resource.type);
            return `<${cdnUrl}>; rel=preload; as=${asType}`;
        });

        return preloadLinks.join(', ');
    }

    /**
     * 获取预加载资源类型
     */
    getPreloadAsType(resourceType) {
        switch (resourceType) {
            case 'images':
                return 'image';
            case 'css':
                return 'style';
            case 'js':
                return 'script';
            case 'fonts':
                return 'font';
            default:
                return 'fetch';
        }
    }

    /**
     * 生成资源URL助手函数
     */
    generateUrlHelpers() {
        return {
            imageUrl: (path) => this.getCDNUrl(path, 'images'),
            cssUrl: (path) => this.getCDNUrl(path, 'css'),
            jsUrl: (path) => this.getCDNUrl(path, 'js'),
            assetUrl: (path) => this.getCDNUrl(path, 'assets')
        };
    }

    /**
     * 清除CDN缓存（需要API支持）
     */
    async purgeCache(paths = []) {
        const config = this.getActiveConfig();
        if (!config || !config.enabled) {
            console.log('CDN未启用，跳过缓存清除');
            return { success: false, message: 'CDN not enabled' };
        }

        try {
            switch (this.config.provider) {
                case 'cloudflare':
                    return await this.purgeCloudflareCache(paths);
                case 'aws':
                    return await this.purgeAWSCache(paths);
                case 'azure':
                    return await this.purgeAzureCache(paths);
                default:
                    console.log('当前CDN提供商不支持API缓存清除');
                    return { success: false, message: 'Cache purge not supported for current provider' };
            }
        } catch (error) {
            console.error('缓存清除失败:', error);
            return { success: false, message: error.message };
        }
    }

    /**
     * CloudFlare缓存清除
     */
    async purgeCloudflareCache(paths) {
        const { zone, apiToken } = this.config.cloudflare;

        if (!zone || !apiToken) {
            throw new Error('CloudFlare配置不完整');
        }

        // 这里应该调用CloudFlare API
        // 示例代码（需要axios或fetch）
        console.log('模拟CloudFlare缓存清除:', paths);
        return { success: true, message: 'CloudFlare cache purged successfully' };
    }

    /**
     * AWS CloudFront缓存清除
     */
    async purgeAWSCache(paths) {
        console.log('模拟AWS缓存清除:', paths);
        return { success: true, message: 'AWS cache purged successfully' };
    }

    /**
     * Azure CDN缓存清除
     */
    async purgeAzureCache(paths) {
        console.log('模拟Azure缓存清除:', paths);
        return { success: true, message: 'Azure cache purged successfully' };
    }

    /**
     * 获取CDN统计信息
     */
    getCDNStats() {
        const config = this.getActiveConfig();
        return {
            provider: this.config.provider,
            enabled: config ? config.enabled : false,
            baseUrl: config ? config.baseUrl : null,
            cacheConfig: this.config.caching
        };
    }
}

module.exports = new CDNConfig();