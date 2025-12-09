/**
 * 内存缓存管理器
 * 提供高性能的数据缓存功能
 */
class CacheManager {
    constructor() {
        this.cache = new Map();
        this.defaultTTL = 5 * 60 * 1000; // 5分钟默认TTL
        this.maxSize = 1000; // 最大缓存条目数
        
        // 定期清理过期缓存
        setInterval(() => {
            this.cleanup();
        }, 60 * 1000); // 每分钟清理一次
    }

    // 设置缓存
    set(key, value, ttl = this.defaultTTL) {
        // 如果缓存已满，删除最旧的条目
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }

        this.cache.set(key, {
            value,
            timestamp: Date.now(),
            ttl
        });
    }

    // 获取缓存
    get(key) {
        const item = this.cache.get(key);
        if (!item) {
            return null;
        }

        // 检查是否过期
        if (Date.now() - item.timestamp > item.ttl) {
            this.cache.delete(key);
            return null;
        }

        return item.value;
    }

    // 删除缓存
    delete(key) {
        return this.cache.delete(key);
    }

    // 清空缓存
    clear() {
        this.cache.clear();
    }

    // 清理过期缓存
    cleanup() {
        const now = Date.now();
        for (const [key, item] of this.cache.entries()) {
            if (now - item.timestamp > item.ttl) {
                this.cache.delete(key);
            }
        }
    }

    // 获取缓存统计
    getStats() {
        return {
            size: this.cache.size,
            maxSize: this.maxSize,
            usage: Math.round((this.cache.size / this.maxSize) * 100)
        };
    }
}

// 创建全局缓存实例
const globalCache = new CacheManager();

module.exports = {
    CacheManager,
    globalCache
};