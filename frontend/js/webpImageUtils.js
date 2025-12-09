/**
 * WebP图片优化工具类
 * 提供WebP图片支持检测、图片懒加载、回退机制等功能
 */
class WebPImageUtils {
    constructor() {
        this.webpSupported = null;
        this.lazyLoadObserver = null;
        this.init();
    }

    async init() {
        // 检测WebP支持
        this.webpSupported = await this.checkWebPSupport();
        console.log(`WebP支持状态: ${this.webpSupported ? '支持' : '不支持'}`);

        // 初始化懒加载
        this.initLazyLoading();

        // 处理现有图片
        this.processExistingImages();

        // 重新处理可能已经显示的评论头像
        this.updateExistingAvatars();
    }

    /**
     * 检测浏览器是否支持WebP格式
     */
    async checkWebPSupport() {
        if (this.webpSupported !== null) {
            return this.webpSupported;
        }

        return new Promise((resolve) => {
            const webp = new Image();
            webp.onload = webp.onerror = function () {
                resolve(webp.height === 2);
            };
            webp.src = 'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA';
        });
    }

    /**
     * 根据浏览器支持情况生成图片URL
     */
    generateImageUrl(basePath, fallbackExt = 'jpg') {
        if (this.webpSupported) {
            // 如果已经是.webp扩展名，直接返回
            if (basePath.endsWith('.webp')) {
                return basePath;
            }

            // 尝试WebP版本
            const webpPath = basePath.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp');
            return webpPath;
        }

        // 不支持WebP，返回原始路径或指定的回退格式
        return basePath.includes('.webp') ?
            basePath.replace('.webp', `.${fallbackExt}`) :
            basePath;
    }

    /**
     * 创建响应式图片源集
     */
    generateSrcSet(basePath, sizes = [400, 800, 1200]) {
        const srcSet = sizes.map(size => {
            const extension = this.webpSupported ? 'webp' : 'jpg';
            const responsivePath = basePath
                .replace(/\.(jpg|jpeg|png|gif|webp)$/i, `_${size}w.${extension}`);
            return `${responsivePath} ${size}w`;
        }).join(', ');

        return srcSet;
    }

    /**
     * 创建picture元素，包含WebP和回退格式
     */
    createPictureElement(src, alt = '', className = '', sizes = '(max-width: 768px) 400px, (max-width: 1200px) 800px, 1200px') {
        const picture = document.createElement('picture');

        // WebP源
        const webpSource = document.createElement('source');
        webpSource.type = 'image/webp';
        webpSource.srcset = this.generateSrcSet(src.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp'));
        webpSource.sizes = sizes;
        picture.appendChild(webpSource);

        // 回退源
        const fallbackSource = document.createElement('source');
        fallbackSource.type = 'image/jpeg';
        fallbackSource.srcset = this.generateSrcSet(src, [400, 800, 1200]);
        fallbackSource.sizes = sizes;
        picture.appendChild(fallbackSource);

        // 默认img元素
        const img = document.createElement('img');
        img.src = this.generateImageUrl(src, 'jpg');
        img.alt = alt;
        img.className = className;
        img.loading = 'lazy';
        picture.appendChild(img);

        return picture;
    }

    /**
     * 初始化懒加载观察器
     */
    initLazyLoading() {
        if (!('IntersectionObserver' in window)) {
            // 如果不支持IntersectionObserver，回退到立即加载
            this.loadAllImages();
            return;
        }

        this.lazyLoadObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.loadImage(entry.target);
                    this.lazyLoadObserver.unobserve(entry.target);
                }
            });
        }, {
            rootMargin: '50px 0px',
            threshold: 0.01
        });

        // 观察所有延迟加载的图片
        document.querySelectorAll('img[data-src], picture source[data-srcset]').forEach(img => {
            this.lazyLoadObserver.observe(img);
        });
    }

    /**
     * 加载单个图片
     */
    loadImage(element) {
        if (element.tagName === 'IMG') {
            if (element.dataset.src) {
                element.src = this.generateImageUrl(element.dataset.src);
                element.removeAttribute('data-src');
            }
        } else if (element.tagName === 'SOURCE') {
            if (element.dataset.srcset) {
                element.srcset = element.dataset.srcset;
                element.removeAttribute('data-srcset');
            }
        }

        // 添加加载完成的类名
        element.addEventListener('load', () => {
            element.classList.add('webp-loaded');
        }, { once: true });
    }

    /**
     * 处理现有的图片元素
     */
    processExistingImages() {
        const images = document.querySelectorAll('img:not([data-webp-processed])');

        images.forEach(img => {
            const originalSrc = img.src || img.dataset.src;
            if (originalSrc && !originalSrc.includes('data:image')) {
                // 更新src为WebP版本（如果支持）
                if (img.dataset.src) {
                    img.dataset.src = this.generateImageUrl(originalSrc);
                } else {
                    img.src = this.generateImageUrl(originalSrc);
                }

                // 标记已处理
                img.setAttribute('data-webp-processed', 'true');
            }
        });
    }

    /**
     * 加载所有图片（回退方案）
     */
    loadAllImages() {
        document.querySelectorAll('img[data-src]').forEach(img => {
            this.loadImage(img);
        });

        document.querySelectorAll('source[data-srcset]').forEach(source => {
            this.loadImage(source);
        });
    }

    /**
     * 获取优化后的头像URL
     */
    getAvatarUrl(originalUrl, size = 150) {
        if (!originalUrl) return '/assets/default-avatar.svg';

        // 如果已经是WebP格式或者浏览器支持WebP，直接返回
        if (originalUrl.endsWith('.webp') && this.webpSupported) {
            return originalUrl;
        }

        // 如果不支持WebP，尝试找到原始格式
        if (!this.webpSupported && originalUrl.endsWith('.webp')) {
            // 尝试回退到jpg格式
            return originalUrl.replace('.webp', '.jpg');
        }

        // 对于其他格式，根据浏览器支持决定
        const extension = this.webpSupported ? 'webp' : 'jpg';
        return originalUrl.replace(/\.(jpg|jpeg|png|gif)$/i, `.${extension}`);
    }

    /**
     * 预加载重要图片
     */
    preloadCriticalImages(urls) {
        urls.forEach(url => {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.as = 'image';
            link.href = this.generateImageUrl(url);
            document.head.appendChild(link);
        });
    }

    /**
     * 动态替换所有图片为WebP格式
     */
    replaceAllImagesWithWebP() {
        if (!this.webpSupported) return;

        const images = document.querySelectorAll('img');
        images.forEach(img => {
            if (img.src && !img.src.includes('.webp')) {
                const webpUrl = img.src.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp');

                // 创建新的图片对象测试WebP版本是否存在
                const testImg = new Image();
                testImg.onload = () => {
                    img.src = webpUrl;
                    img.classList.add('webp-optimized');
                };
                testImg.onerror = () => {
                    // WebP版本不存在，保持原图
                    console.log(`WebP版本不存在: ${webpUrl}`);
                };
                testImg.src = webpUrl;
            }
        });
    }

    /**
     * 添加图片加载错误处理
     */
    setupErrorHandling() {
        document.addEventListener('error', (event) => {
            if (event.target.tagName === 'IMG') {
                const img = event.target;

                // 如果WebP图片加载失败，回退到原格式
                if (img.src.includes('.webp')) {
                    const fallbackSrc = img.src.replace('.webp', '.jpg');
                    console.warn(`WebP图片加载失败，回退到: ${fallbackSrc}`);
                    img.src = fallbackSrc;
                } else {
                    // 如果原格式也失败，使用默认图片
                    img.src = '/assets/default-image.jpg';
                    img.alt = '图片加载失败';
                }
            }
        }, true);
    }

    /**
     * 更新已存在的头像图片
     */
    updateExistingAvatars() {
        const avatarImages = document.querySelectorAll('.comment-item img');
        avatarImages.forEach(img => {
            const currentSrc = img.src;
            if (currentSrc && !currentSrc.includes('data:image')) {
                const optimizedSrc = this.getAvatarUrl(currentSrc);
                if (optimizedSrc !== currentSrc) {
                    img.src = optimizedSrc;
                }
            }
        });
    }

    /**
     * 销毁观察器
     */
    destroy() {
        if (this.lazyLoadObserver) {
            this.lazyLoadObserver.disconnect();
            this.lazyLoadObserver = null;
        }
    }
}

// 全局实例
window.webpImageUtils = new WebPImageUtils();

// 暴露给全局使用
window.WebPImageUtils = WebPImageUtils;