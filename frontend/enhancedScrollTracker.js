/**
 * 增强版滚动深度追踪器
 * 解决原有实现的计算精度、有效滚动判断、数据收集可靠性等问题
 */
class EnhancedScrollTracker {
    constructor() {
        this.sessionId = null;
        this.isActive = false;

        // 滚动深度数据
        this.scrollMetrics = {
            currentDepth: 0,          // 当前滚动深度
            maxDepth: 0,              // 历史最大滚动深度
            effectiveDepth: 0,        // 有效滚动深度
            lastEffectiveDepth: 0     // 上次有效滚动深度
        };

        // 页面和视口信息
        this.pageMetrics = {
            viewportHeight: 0,        // 视口高度
            documentHeight: 0,        // 文档总高度
            contentHeight: 0,         // 内容区域高度
            scrollableHeight: 0,      // 可滚动高度
            pageType: 'unknown'       // 页面类型
        };

        // 滚动行为分析
        this.scrollBehavior = {
            totalScrollTime: 0,       // 总滚动时间
            activeScrollTime: 0,      // 活跃滚动时间
            scrollEvents: 0,          // 滚动事件次数
            pauseTime: 0,             // 停留时间
            scrollSpeed: 0,           // 平均滚动速度
            lastScrollTime: 0,        // 上次滚动时间
            scrollDirection: 'down',  // 滚动方向
            isScrolling: false        // 是否正在滚动
        };

        // 有效滚动判断标准
        this.effectiveScrollCriteria = {
            minDepthPercent: 15,      // 最小滚动深度百分比
            minTimeSeconds: 3,        // 最小停留时间（秒）
            minScrollEvents: 5,       // 最小滚动事件次数
            adaptiveThreshold: true   // 启用自适应阈值
        };

        // 数据发送控制
        this.dataSync = {
            lastSentData: {},
            pendingData: null,
            sendInterval: null,
            retryCount: 0,
            maxRetries: 3,
            batchSize: 1,
            forceSendThreshold: 10    // 强制发送阈值（深度变化）
        };

        // 绑定方法
        this.handleScroll = this.throttle(this.onScroll.bind(this), 100);
        this.handleResize = this.debounce(this.onResize.bind(this), 250);
        this.handleVisibilityChange = this.onVisibilityChange.bind(this);
        this.handleBeforeUnload = this.onBeforeUnload.bind(this);

        // 初始化时计算页面信息
        this.updatePageMetrics();
        this.setupAdaptiveCriteria();
    }

    /**
     * 初始化滚动追踪
     */
    initialize(sessionId) {
        if (this.isActive) {
            this.cleanup();
        }

        this.sessionId = sessionId;
        this.isActive = true;

        // 重置所有数据
        this.resetMetrics();

        // 添加事件监听器
        this.addEventListeners();

        // 启动定期数据同步
        this.startPeriodicSync();

        console.log('Enhanced scroll tracker initialized with session:', sessionId);
    }

    /**
     * 更新页面度量信息
     */
    updatePageMetrics() {
        // 使用多种方法获取准确的页面高度
        const body = document.body;
        const documentElement = document.documentElement;

        // 视口高度（考虑移动端地址栏）
        this.pageMetrics.viewportHeight = Math.max(
            window.innerHeight || 0,
            documentElement.clientHeight || 0
        );

        // 文档总高度（选择最大值）
        this.pageMetrics.documentHeight = Math.max(
            body.scrollHeight || 0,
            body.offsetHeight || 0,
            documentElement.scrollHeight || 0,
            documentElement.offsetHeight || 0,
            documentElement.clientHeight || 0
        );

        // 内容高度（排除padding）
        this.pageMetrics.contentHeight = Math.max(
            body.scrollHeight - this.getVerticalPadding(body),
            documentElement.scrollHeight - this.getVerticalPadding(documentElement)
        );

        // 可滚动高度
        this.pageMetrics.scrollableHeight = Math.max(
            0,
            this.pageMetrics.documentHeight - this.pageMetrics.viewportHeight
        );

        // 页面类型判断
        this.pageMetrics.pageType = this.determinePageType();

        console.log('Page metrics updated:', this.pageMetrics);
    }

    /**
     * 获取元素的垂直padding
     */
    getVerticalPadding(element) {
        const styles = window.getComputedStyle(element);
        return parseFloat(styles.paddingTop || 0) + parseFloat(styles.paddingBottom || 0);
    }

    /**
     * 判断页面类型
     */
    determinePageType() {
        const contentHeight = this.pageMetrics.contentHeight;
        const viewportHeight = this.pageMetrics.viewportHeight;

        if (contentHeight <= viewportHeight * 1.2) {
            return 'short'; // 短页面
        } else if (contentHeight <= viewportHeight * 3) {
            return 'medium'; // 中等页面
        } else {
            return 'long'; // 长页面
        }
    }

    /**
     * 设置自适应判断标准
     */
    setupAdaptiveCriteria() {
        if (!this.effectiveScrollCriteria.adaptiveThreshold) return;

        const pageType = this.pageMetrics.pageType;

        switch (pageType) {
            case 'short':
                this.effectiveScrollCriteria.minDepthPercent = 25;
                this.effectiveScrollCriteria.minTimeSeconds = 2;
                this.effectiveScrollCriteria.minScrollEvents = 3;
                break;
            case 'medium':
                this.effectiveScrollCriteria.minDepthPercent = 15;
                this.effectiveScrollCriteria.minTimeSeconds = 3;
                this.effectiveScrollCriteria.minScrollEvents = 5;
                break;
            case 'long':
                this.effectiveScrollCriteria.minDepthPercent = 10;
                this.effectiveScrollCriteria.minTimeSeconds = 5;
                this.effectiveScrollCriteria.minScrollEvents = 8;
                break;
        }

        console.log(`Adaptive criteria set for ${pageType} page:`, this.effectiveScrollCriteria);
    }

    /**
     * 滚动事件处理
     */
    onScroll() {
        if (!this.isActive) return;

        const now = Date.now();

        // 更新滚动行为数据
        this.updateScrollBehavior(now);

        // 计算当前滚动深度
        const newDepth = this.calculateScrollDepth();

        // 更新滚动深度
        this.updateScrollDepth(newDepth);

        // 检查是否需要发送数据
        this.checkDataSync();
    }

    /**
     * 计算精确的滚动深度
     */
    calculateScrollDepth() {
        const scrollTop = Math.max(
            window.pageYOffset || 0,
            document.documentElement.scrollTop || 0,
            document.body.scrollTop || 0
        );

        // 如果没有可滚动内容，返回100%
        if (this.pageMetrics.scrollableHeight <= 0) {
            return 100;
        }

        // 计算精确百分比
        const rawDepth = (scrollTop / this.pageMetrics.scrollableHeight) * 100;

        // 限制在0-100范围内，保留1位小数
        return Math.min(100, Math.max(0, Math.round(rawDepth * 10) / 10));
    }

    /**
     * 更新滚动行为数据
     */
    updateScrollBehavior(now) {
        const timeDiff = now - this.scrollBehavior.lastScrollTime;

        // 判断是否为连续滚动
        if (timeDiff < 1000) { // 1秒内认为是连续滚动
            this.scrollBehavior.activeScrollTime += timeDiff;
        }

        this.scrollBehavior.totalScrollTime = now - (this.scrollBehavior.startTime || now);
        this.scrollBehavior.scrollEvents++;
        this.scrollBehavior.lastScrollTime = now;
        this.scrollBehavior.isScrolling = true;

        // 清除滚动停止定时器
        if (this.scrollStopTimer) {
            clearTimeout(this.scrollStopTimer);
        }

        // 设置滚动停止检测
        this.scrollStopTimer = setTimeout(() => {
            this.scrollBehavior.isScrolling = false;
        }, 150);
    }

    /**
     * 更新滚动深度
     */
    updateScrollDepth(newDepth) {
        this.scrollMetrics.currentDepth = newDepth;

        // 更新最大深度
        if (newDepth > this.scrollMetrics.maxDepth) {
            this.scrollMetrics.maxDepth = newDepth;
        }

        // 更新有效滚动深度
        if (this.isEffectiveScroll(newDepth)) {
            this.scrollMetrics.effectiveDepth = newDepth;
        }
    }

    /**
     * 判断是否为有效滚动
     */
    isEffectiveScroll(depth) {
        const criteria = this.effectiveScrollCriteria;
        const behavior = this.scrollBehavior;

        // 基础深度检查
        if (depth < criteria.minDepthPercent) {
            return false;
        }

        // 时间检查
        if (behavior.totalScrollTime < criteria.minTimeSeconds * 1000) {
            return false;
        }

        // 事件次数检查
        if (behavior.scrollEvents < criteria.minScrollEvents) {
            return false;
        }

        // 滚动质量检查（避免快速滚动到底部）
        const scrollQuality = this.calculateScrollQuality();
        if (scrollQuality < 0.3) { // 质量分数低于0.3认为是无效滚动
            return false;
        }

        return true;
    }

    /**
     * 计算滚动质量分数
     */
    calculateScrollQuality() {
        const behavior = this.scrollBehavior;

        if (behavior.totalScrollTime === 0 || behavior.scrollEvents === 0) {
            return 0;
        }

        // 平均每次滚动的时间间隔
        const avgScrollInterval = behavior.totalScrollTime / behavior.scrollEvents;

        // 活跃滚动时间比例
        const activeRatio = behavior.activeScrollTime / behavior.totalScrollTime;

        // 质量分数计算（综合考虑滚动间隔和活跃度）
        const intervalScore = Math.min(1, avgScrollInterval / 500); // 500ms为理想间隔
        const activeScore = Math.min(1, activeRatio * 2); // 活跃度权重

        return (intervalScore + activeScore) / 2;
    }

    /**
     * 检查是否需要同步数据
     */
    checkDataSync() {
        const currentData = this.getCurrentScrollData();
        const lastSent = this.dataSync.lastSentData;

        // 检查是否有显著变化
        const depthChange = Math.abs(currentData.maxDepth - (lastSent.maxDepth || 0));
        const effectiveChange = currentData.isEffective !== (lastSent.isEffective || false);

        // 强制发送条件
        if (depthChange >= this.dataSync.forceSendThreshold || effectiveChange) {
            this.sendScrollData(currentData);
        }
    }

    /**
     * 获取当前滚动数据
     */
    getCurrentScrollData() {
        return {
            sessionId: this.sessionId,
            currentDepth: this.scrollMetrics.currentDepth,
            maxDepth: this.scrollMetrics.maxDepth,
            effectiveDepth: this.scrollMetrics.effectiveDepth,
            isEffective: this.scrollMetrics.effectiveDepth > 0,
            scrollTime: this.scrollBehavior.totalScrollTime,
            scrollEvents: this.scrollBehavior.scrollEvents,
            pageType: this.pageMetrics.pageType,
            scrollQuality: this.calculateScrollQuality(),
            timestamp: Date.now()
        };
    }

    /**
     * 发送滚动数据
     */
    async sendScrollData(data = null) {
        if (!data) {
            data = this.getCurrentScrollData();
        }

        const payload = {
            session_id: data.sessionId,
            scroll_depth: data.maxDepth,
            max_scroll_depth: data.maxDepth,
            effective_scroll_depth: data.effectiveDepth,
            is_effective_scroll: data.isEffective ? '是' : '否',
            scroll_time: data.scrollTime,
            scroll_events: data.scrollEvents,
            page_type: data.pageType,
            scroll_quality: data.scrollQuality
        };

        try {
            // 优先使用 sendBeacon
            const success = await this.trySendBeacon(payload);

            if (success) {
                this.dataSync.lastSentData = { ...data };
                this.dataSync.retryCount = 0;
                console.log('Scroll data sent successfully via sendBeacon:', payload);
            } else {
                // 备用 fetch 方法
                await this.trySendFetch(payload);
                this.dataSync.lastSentData = { ...data };
                this.dataSync.retryCount = 0;
                console.log('Scroll data sent successfully via fetch:', payload);
            }
        } catch (error) {
            console.error('Failed to send scroll data:', error);

            // 重试机制
            if (this.dataSync.retryCount < this.dataSync.maxRetries) {
                this.dataSync.retryCount++;
                this.dataSync.pendingData = payload;
                setTimeout(() => this.sendScrollData(data), 1000 * this.dataSync.retryCount);
            }
        }
    }

    /**
     * 尝试使用 sendBeacon 发送数据
     */
    trySendBeacon(payload) {
        return new Promise((resolve) => {
            try {
                const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
                const success = navigator.sendBeacon('/api/scroll-depth', blob);
                resolve(success);
            } catch (error) {
                console.warn('sendBeacon failed:', error);
                resolve(false);
            }
        });
    }

    /**
     * 尝试使用 fetch 发送数据
     */
    async trySendFetch(payload) {
        const response = await fetch('/api/scroll-depth', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
            keepalive: true
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return response;
    }

    /**
     * 启动定期同步
     */
    startPeriodicSync() {
        // 每10秒同步一次数据
        this.dataSync.sendInterval = setInterval(() => {
            if (this.isActive) {
                this.sendScrollData();
            }
        }, 10000);
    }

    /**
     * 页面大小变化处理
     */
    onResize() {
        this.updatePageMetrics();
        this.setupAdaptiveCriteria();
    }

    /**
     * 页面可见性变化处理
     */
    onVisibilityChange() {
        if (document.hidden) {
            // 页面隐藏时发送数据
            this.sendScrollData();
        }
    }

    /**
     * 页面卸载前处理
     */
    onBeforeUnload() {
        // 立即发送最终数据
        const data = this.getCurrentScrollData();
        const payload = {
            session_id: data.sessionId,
            scroll_depth: data.maxDepth,
            max_scroll_depth: data.maxDepth,
            effective_scroll_depth: data.effectiveDepth,
            is_effective_scroll: data.isEffective ? '是' : '否',
            scroll_time: data.scrollTime,
            scroll_events: data.scrollEvents,
            page_type: data.pageType,
            scroll_quality: data.scrollQuality
        };

        // 使用 sendBeacon 进行最后的数据发送
        const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
        navigator.sendBeacon('/api/scroll-depth', blob);
    }

    /**
     * 添加事件监听器
     */
    addEventListeners() {
        window.addEventListener('scroll', this.handleScroll, { passive: true });
        window.addEventListener('resize', this.handleResize, { passive: true });
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
        window.addEventListener('beforeunload', this.handleBeforeUnload);

        // 记录开始时间
        this.scrollBehavior.startTime = Date.now();
    }

    /**
     * 移除事件监听器
     */
    removeEventListeners() {
        window.removeEventListener('scroll', this.handleScroll);
        window.removeEventListener('resize', this.handleResize);
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        window.removeEventListener('beforeunload', this.handleBeforeUnload);
    }

    /**
     * 重置度量数据
     */
    resetMetrics() {
        this.scrollMetrics = {
            currentDepth: 0,
            maxDepth: 0,
            effectiveDepth: 0,
            lastEffectiveDepth: 0
        };

        this.scrollBehavior = {
            totalScrollTime: 0,
            activeScrollTime: 0,
            scrollEvents: 0,
            pauseTime: 0,
            scrollSpeed: 0,
            lastScrollTime: 0,
            scrollDirection: 'down',
            isScrolling: false,
            startTime: Date.now()
        };

        this.dataSync.lastSentData = {};
        this.dataSync.retryCount = 0;
    }

    /**
     * 清理资源
     */
    cleanup() {
        this.isActive = false;

        // 发送最终数据
        if (this.sessionId) {
            this.sendScrollData();
        }

        // 清理定时器
        if (this.dataSync.sendInterval) {
            clearInterval(this.dataSync.sendInterval);
        }

        if (this.scrollStopTimer) {
            clearTimeout(this.scrollStopTimer);
        }

        // 移除事件监听器
        this.removeEventListeners();

        console.log('Enhanced scroll tracker cleaned up');
    }

    /**
     * 节流函数
     */
    throttle(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            if (!timeout) {
                timeout = setTimeout(later, wait);
            }
        };
    }

    /**
     * 防抖函数
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * 获取当前状态信息（用于调试）
     */
    getStatus() {
        return {
            isActive: this.isActive,
            sessionId: this.sessionId,
            scrollMetrics: { ...this.scrollMetrics },
            pageMetrics: { ...this.pageMetrics },
            scrollBehavior: { ...this.scrollBehavior },
            effectiveScrollCriteria: { ...this.effectiveScrollCriteria }
        };
    }
}

// 导出增强版滚动追踪器
window.EnhancedScrollTracker = EnhancedScrollTracker;