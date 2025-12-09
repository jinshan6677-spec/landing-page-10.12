// 全局Meta Pixel状态管理
window._metaPixelManager = {
    isLoading: false,
    loadedPixelId: null,
    isInitialized: false
};

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 先清除所有可能存在的追踪代码，确保干净的初始状态
    clearAllTrackingCodes();
    
    // 延迟加载追踪代码，确保清理完成
    setTimeout(() => {
        loadTrackingCodes();
    }, 100);
    
    // 启动追踪
    startTracking();
    
    // 加载动态内容
    loadDynamicContent();
    
    // 设置按钮点击事件
    setupButtonTracking();
    
    // 设置页面可见性监听，防止标签页切换时重复加载
    setupVisibilityChangeHandler();

    // 监听来自管理页面的消息
    window.addEventListener('message', function(event) {
        if (event.data.type === 'reloadTracking') {
            // 添加检查，防止重复加载
            if (window._metaPixelManager && window._metaPixelManager.isLoading) {
                console.log('Meta Pixel正在加载中，忽略重新加载请求');
                return;
            }
            
            // 检查来源，只允许来自同域的消息
            if (event.origin !== window.location.origin) {
                console.log('忽略来自外部域的重新加载请求:', event.origin);
                return;
            }
            
            console.log('收到管理页面的重新加载请求');
            // 重新加载追踪代码
            loadTrackingCodes();
        } else if (event.data.type === 'getTrackingStatus') {
            // 返回当前追踪状态
            if (window.fbq) {
                const pixelId = window.fbq.pixelId || document.querySelector('script[data-pixel-id]').getAttribute('data-pixel-id');
                if (pixelId) {
                    event.source.postMessage({type: 'metaPixelLoaded', pixelId: pixelId}, '*');
                }
            }
        }
    });

    // 设置页面卸载时的持续时间跟踪
    // setupDurationTracking(); // 函数不存在，已注释
    
    // 双行评论跑马灯将在评论加载后设置
});

// 设置页面可见性变化处理
function setupVisibilityChangeHandler() {
    // 防止页面切换时重复加载追踪代码
    document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') {
            console.log('页面变为可见，检查追踪代码状态');
            // 不自动重新加载，避免重复激活
            // 只有在确实需要时才手动调用 loadTrackingCodes()
        }
    });
}

// 清除所有追踪代码
function clearAllTrackingCodes() {
    console.log('开始清除所有追踪代码');
    
    // 首先移除所有相关脚本标签（包括内联脚本和外部脚本）
    const scripts = document.querySelectorAll('script');
    scripts.forEach(script => {
        // 检查外部脚本
        if (script.src && (
            script.src.includes('fbevents.js') || 
            script.src.includes('googletagmanager.com') ||
            script.src.includes('google-analytics.com')
        )) {
            script.remove();
            console.log('移除外部脚本:', script.src);
        }
        // 检查内联脚本
        else if (script.innerHTML && (
            script.innerHTML.includes('fbq(') ||
            script.innerHTML.includes('gtag(') ||
            script.getAttribute('data-tracking') === 'custom' ||
            script.getAttribute('data-tracking') === 'meta-pixel'
        )) {
            script.remove();
            console.log('移除内联脚本');
        }
    });
    
    // 移除noscript标签
    const noscripts = document.querySelectorAll('noscript');
    noscripts.forEach(noscript => {
        if (noscript.innerHTML.includes('facebook.com/tr') || 
            noscript.innerHTML.includes('googletagmanager.com')) {
            noscript.remove();
            console.log('移除noscript标签');
        }
    });
    
    // 立即清除所有全局对象，不使用延迟
    // 清除 Meta Pixel 相关的所有全局变量和对象
    if (window.fbq) {
        // 清除事件队列
        if (window.fbq.queue) {
            window.fbq.queue.length = 0;
        }
        // 清除pixelId标记
        if (window.fbq.pixelId) {
            delete window.fbq.pixelId;
        }
        // 清除loaded标记，防止重复激活检测失效
        if (window.fbq.loaded) {
            delete window.fbq.loaded;
        }
        if (window.fbq.isInitialized) {
            delete window.fbq.isInitialized;
        }
        // 完全删除fbq对象
        delete window.fbq;
    }
    if (window._fbq) {
        delete window._fbq;
    }
    
    // 清除Facebook Pixel相关的全局标记和内部状态
    if (window.fbAsyncInit) {
        delete window.fbAsyncInit;
    }
    if (window.fbPixelLoading) {
        delete window.fbPixelLoading;
    }
    
    // 清除Facebook内部状态变量
    const fbGlobals = ['_fbq_gtm', '_fbq_gtm_ids', '_fbq_loaded_pixels', '_fbq_pixel_ids'];
    fbGlobals.forEach(global => {
        if (window[global]) {
            delete window[global];
        }
    });
    
    // 重置全局Meta Pixel状态管理器
    if (window._metaPixelManager) {
        window._metaPixelManager.isLoading = false;
        window._metaPixelManager.loadedPixelId = null;
        window._metaPixelManager.isInitialized = false;
        console.log('Meta Pixel状态管理器已重置');
    }
    
    // 清除我们的全局Pixel标识符
    Object.keys(window).forEach(key => {
        if (key.startsWith('_fbq_pixel_')) {
            delete window[key];
        }
    });
    
    // 强制清除所有可能的Facebook相关DOM属性
    document.querySelectorAll('[data-facebook-pixel-id]').forEach(el => {
        el.removeAttribute('data-facebook-pixel-id');
    });
    
    // 清除可能的Facebook事件监听器
    if (window.removeEventListener) {
        ['beforeunload', 'unload', 'pagehide'].forEach(event => {
            // 移除可能的Facebook事件监听器（虽然我们不知道具体的函数引用）
            // 这里主要是为了清理状态
        });
    }
    
    // 重置当前追踪设置
    currentTrackingSettings = null;
    
    // 清除 Google Analytics
    if (window.gtag) {
        delete window.gtag;
    }
    if (window.ga) {
        delete window.ga;
    }
    if (window.dataLayer) {
        window.dataLayer.length = 0;
    }
    
    console.log('所有追踪代码和全局对象已清除');
    
    console.log('追踪代码清除流程已启动');
}

// 全局变量来跟踪当前设置
let currentTrackingSettings = null;

// 加载追踪代码
async function loadTrackingCodes() {
    // 使用全局状态管理器防止并发加载
    const manager = window._metaPixelManager;
    if (manager && manager.isLoading) {
        console.log('追踪代码正在加载中，跳过重复请求');
        return;
    }
    
    // 标记开始加载
    if (manager) {
        manager.isLoading = true;
    }
    
    try {
        const response = await fetch('/api/tracking/enabled');
        const data = await response.json();
        
        if (data.success && data.data) {
            const trackingCodes = data.data;
            
            // 检查设置是否有变化
            if (currentTrackingSettings && 
                JSON.stringify(currentTrackingSettings) === JSON.stringify(trackingCodes)) {
                console.log('追踪设置未变化，跳过重新加载');
                isTrackingLoading = false;
                return;
            }
            
            // 保存当前设置
            currentTrackingSettings = [...trackingCodes];
            
            // 先清除所有现有的追踪代码
            clearAllTrackingCodes();
            
            if (trackingCodes.length === 0) {
                console.log('没有启用的追踪代码');
                if (manager) {
                    manager.isLoading = false;
                }
                return;
            }
            
            console.log('开始加载', trackingCodes.length, '个启用的追踪代码');
            
            // 遍历所有启用的追踪代码
            trackingCodes.forEach(tracker => {
                switch (tracker.type) {
                    case 'meta_pixel':
                        if (tracker.code_id && tracker.code_id.trim() !== '') {
                            console.log('加载 Meta Pixel:', tracker.code_id);
                            loadMetaPixel(tracker.code_id);
                        }
                        break;
                    case 'google_analytics':
                        if (tracker.code_id && tracker.code_id.trim() !== '') {
                            console.log('加载 Google Analytics:', tracker.code_id);
                            loadGoogleAnalytics(tracker.code_id);
                        }
                        break;
                    case 'google_tag_manager':
                        if (tracker.code_id && tracker.code_id.trim() !== '') {
                            console.log('加载 Google Tag Manager:', tracker.code_id);
                            loadGoogleTagManager(tracker.code_id);
                        }
                        break;
                    case 'custom':
                        if (tracker.custom_code && tracker.custom_code.trim() !== '') {
                            console.log('加载自定义追踪代码');
                            loadCustomTrackingCode(tracker.custom_code);
                        }
                        break;
                    default:
                        console.log('未知的追踪器类型:', tracker.type);
                }
            });
            
            // 标记加载完成（注意：这里只是标记API调用完成，实际脚本可能还在加载中）
            // Meta Pixel的具体加载状态由loadMetaPixelScript函数管理
            console.log('追踪代码加载请求已发送');
        }
    } catch (error) {
        console.error('加载追踪代码失败:', error);
        if (manager) {
            manager.isLoading = false;
        }
    }
}

// 加载 Meta Pixel（统一入口）
function loadMetaPixel(pixelId) {
    console.log('正在加载 Meta Pixel:', pixelId);
    
    // 直接调用统一的加载函数
    loadMetaPixelScript(pixelId);
    
    // 触发自定义事件，通知管理页面Pixel ID已加载
    window.dispatchEvent(new CustomEvent('metaPixelLoaded', { detail: { pixelId } }));
}

// 实际加载Meta Pixel脚本的函数
function loadMetaPixelScript(pixelId) {
    console.log('开始加载Meta Pixel脚本:', pixelId);
    
    // 使用全局状态管理器检查
    const manager = window._metaPixelManager;
    
    // 检查是否已经加载了相同的Pixel ID
    if (manager.loadedPixelId === pixelId && manager.isInitialized) {
        console.log('相同Pixel ID已初始化，跳过重复加载:', pixelId);
        return;
    }
    
    // 检查是否正在加载
    if (manager.isLoading) {
        console.log('Meta Pixel正在加载中，跳过重复请求');
        return;
    }
    
    // 检查是否已经存在相同Pixel ID的脚本标签
    const existingPixelScript = document.querySelector(`script[data-pixel-id="${pixelId}"]`);
    if (existingPixelScript) {
        console.log('发现现有Pixel脚本标签，跳过重复加载:', pixelId);
        manager.loadedPixelId = pixelId;
        manager.isInitialized = true;
        return;
    }
    
    // 检查fbq对象是否已经初始化了相同的Pixel ID
    if (window.fbq && window.fbq.pixelId === pixelId && window.fbq.loaded) {
        console.log('fbq对象已初始化相同Pixel ID，跳过重复加载:', pixelId);
        manager.loadedPixelId = pixelId;
        manager.isInitialized = true;
        return;
    }
    
    // 标记正在加载
    manager.isLoading = true;
    manager.loadedPixelId = pixelId;
    
    // 如果fbq对象不存在，先创建基础结构
    if (!window.fbq) {
        console.log('创建fbq基础对象');
        
        // 直接创建外部脚本标签，不使用内联代码
        const fbScript = document.createElement('script');
        fbScript.async = true;
        fbScript.src = 'https://connect.facebook.net/en_US/fbevents.js';
        fbScript.setAttribute('data-tracking', 'meta-pixel');
        
        // 创建fbq函数
        window.fbq = function() {
            if (window.fbq.callMethod) {
                window.fbq.callMethod.apply(window.fbq, arguments);
            } else {
                window.fbq.queue.push(arguments);
            }
        };
        
        if (!window._fbq) window._fbq = window.fbq;
        window.fbq.push = window.fbq;
        window.fbq.loaded = true;
        window.fbq.version = '2.0';
        window.fbq.queue = [];
        
        // 脚本加载完成后进行初始化
        fbScript.onload = () => {
            console.log('Facebook脚本加载完成，准备初始化Pixel:', pixelId);
            
            // 脚本加载完成后，检查是否需要进行初始化
            if (!window.fbq.pixelId || window.fbq.pixelId !== pixelId) {
                console.log('执行脚本加载路径的初始化:', pixelId);
                window.fbq('init', pixelId);
                window.fbq.pixelId = pixelId;
                
                // 更新全局状态
                manager.isLoading = false;
                manager.isInitialized = true;
                console.log('Meta Pixel初始化完成 (脚本路径):', pixelId);
            } else {
                console.log('Pixel ID已初始化，跳过脚本路径的初始化:', pixelId);
                manager.isLoading = false;
                manager.isInitialized = true;
            }
        };
        
        // 脚本加载失败处理
        fbScript.onerror = () => {
            console.error('Facebook脚本加载失败:', pixelId);
            manager.isLoading = false;
            manager.isInitialized = false;
        };
        
        document.head.appendChild(fbScript);
    } else {
        console.log('fbq对象已存在，直接初始化');
        
        // 如果fbq已存在但未初始化此Pixel ID
        if (!window.fbq.pixelId || window.fbq.pixelId !== pixelId) {
            window.fbq('init', pixelId);
            window.fbq('track', 'PageView');
            window.fbq.pixelId = pixelId;
            
            // 更新全局状态
            manager.isLoading = false;
            manager.isInitialized = true;
            console.log('Meta Pixel初始化完成:', pixelId);
        } else {
            console.log('相同Pixel ID已初始化，跳过:', pixelId);
            manager.isLoading = false;
            manager.isInitialized = true;
        }
    }
    
    // 创建 noscript 标签
    const noscript = document.createElement('noscript');
    const img = document.createElement('img');
    img.height = '1';
    img.width = '1';
    img.style.display = 'none';
    img.src = `https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`;
    noscript.appendChild(img);
    document.head.appendChild(noscript);
    
    // 向父级管理页面发送消息
    if (window.parent) {
        window.parent.postMessage({type: 'metaPixelLoaded', pixelId: pixelId}, '*');
    }
    
    console.log('Meta Pixel 脚本和 noscript 标签已添加到页面');
}

// 加载 Google Analytics
function loadGoogleAnalytics(gaId) {
    // 创建 gtag 脚本
    const script1 = document.createElement('script');
    script1.async = true;
    script1.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
    document.head.appendChild(script1);
    
    // 创建 gtag 配置脚本
    const script2 = document.createElement('script');
    script2.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${gaId}');
    `;
    document.head.appendChild(script2);
}

// 加载 Google Tag Manager
function loadGoogleTagManager(gtmId) {
    // 创建 GTM 脚本
    const script = document.createElement('script');
    script.innerHTML = `
        (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','${gtmId}');
    `;
    script.setAttribute('data-tracking', 'gtm');
    document.head.appendChild(script);
    
    // 创建 GTM noscript 标签
    const noscript = document.createElement('noscript');
    noscript.innerHTML = `<iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`;
    noscript.setAttribute('data-tracking', 'gtm');
    document.body.insertBefore(noscript, document.body.firstChild);
    
    console.log('Google Tag Manager 已加载:', gtmId);
}

// 加载自定义追踪代码
function loadCustomTrackingCode(customCode) {
    try {
        console.log('正在加载自定义追踪代码');
        
        // 检查代码是否包含HTML标签
        if (customCode.includes('<script') || customCode.includes('</script>')) {
            // 如果包含script标签，直接插入HTML
            const div = document.createElement('div');
            div.innerHTML = customCode;
            const scripts = div.querySelectorAll('script');
            
            scripts.forEach(oldScript => {
                const newScript = document.createElement('script');
                newScript.setAttribute('data-tracking', 'custom');
                
                // 复制所有属性
                Array.from(oldScript.attributes).forEach(attr => {
                    if (attr.name !== 'data-tracking') {
                        newScript.setAttribute(attr.name, attr.value);
                    }
                });
                
                // 复制内容
                if (oldScript.src) {
                    newScript.src = oldScript.src;
                } else {
                    newScript.innerHTML = oldScript.innerHTML;
                }
                
                document.head.appendChild(newScript);
            });
        } else {
            // 纯JavaScript代码
            const script = document.createElement('script');
            script.setAttribute('data-tracking', 'custom');
            script.innerHTML = customCode;
            document.head.appendChild(script);
        }
        
        console.log('自定义追踪代码已加载');
    } catch (error) {
        console.error('加载自定义追踪代码失败:', error);
    }
}

// 启动追踪
function startTracking() {
    const sessionId = getSessionId();
    trackVisit(sessionId);
    trackDuration(sessionId);
    initNewScrollTracking(sessionId); // 激活新的滚动深度追踪

}

// 页面会话期间的全局session ID
let currentSessionId = null;

// 获取会话ID
function getSessionId() {
    // 确保页面会话期间使用同一个session_id
    if (!currentSessionId) {
        currentSessionId = generateSessionId();
    }
    return currentSessionId;
}

// 生成会话ID
function generateSessionId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// 收集增强设备指纹信息
async function collectDeviceFingerprint() {
    const fingerprint = {
        // 基础信息
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        languages: navigator.languages ? navigator.languages.join(',') : '',
        
        // 屏幕信息
        screenWidth: screen.width,
        screenHeight: screen.height,
        screenColorDepth: screen.colorDepth,
        screenPixelDepth: screen.pixelDepth,
        availWidth: screen.availWidth,
        availHeight: screen.availHeight,
        
        // 时区信息
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        timezoneOffset: new Date().getTimezoneOffset(),
        
        // 浏览器特征
        cookieEnabled: navigator.cookieEnabled,
        doNotTrack: navigator.doNotTrack,
        hardwareConcurrency: navigator.hardwareConcurrency || 0,
        maxTouchPoints: navigator.maxTouchPoints || 0,
        
        // 设备内存（如果支持）
        deviceMemory: navigator.deviceMemory || 0,
        
        // 网络信息（如果支持）
        connectionType: navigator.connection ? navigator.connection.effectiveType : 'unknown',
        connectionDownlink: navigator.connection ? navigator.connection.downlink : 0,
        
        // 已安装字体检测
        installedFonts: await detectInstalledFonts(),
        
        // Canvas指纹
        canvasFingerprint: generateCanvasFingerprint(),
        
        // WebGL指纹
        webglFingerprint: generateWebGLFingerprint(),
        
        // 音频指纹
        audioFingerprint: await generateAudioFingerprint(),
        
        // 其他特征
        hasLocalStorage: typeof(Storage) !== 'undefined',
        hasSessionStorage: typeof(Storage) !== 'undefined',
        hasIndexedDB: typeof(indexedDB) !== 'undefined',
        hasWebGL: !!window.WebGLRenderingContext,
        hasWebGL2: !!window.WebGL2RenderingContext,
        
        // 时间戳
        timestamp: Date.now()
    };
    
    return fingerprint;
}

// 检测已安装字体
async function detectInstalledFonts() {
    const testFonts = [
        'Arial', 'Helvetica', 'Times New Roman', 'Courier New', 'Verdana',
        'Georgia', 'Palatino', 'Garamond', 'Bookman', 'Comic Sans MS',
        'Trebuchet MS', 'Arial Black', 'Impact', 'Microsoft Sans Serif',
        'Tahoma', 'Lucida Console', 'Lucida Sans Unicode', 'MS Sans Serif',
        'MS Serif', 'Calibri', 'Cambria', 'Consolas', 'Segoe UI',
        'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'SimSun',
        'SimHei', 'KaiTi', 'FangSong', 'STSong', 'STHeiti', 'STKaiti'
    ];
    
    const installedFonts = [];
    const testString = 'mmmmmmmmmmlli';
    const testSize = '72px';
    const baseFonts = ['monospace', 'sans-serif', 'serif'];
    
    // 创建测试元素
    const testElement = document.createElement('span');
    testElement.style.fontSize = testSize;
    testElement.style.position = 'absolute';
    testElement.style.left = '-9999px';
    testElement.style.top = '-9999px';
    testElement.style.visibility = 'hidden';
    testElement.innerHTML = testString;
    document.body.appendChild(testElement);
    
    // 获取基础字体的尺寸
    const baseSizes = {};
    for (const baseFont of baseFonts) {
        testElement.style.fontFamily = baseFont;
        baseSizes[baseFont] = {
            width: testElement.offsetWidth,
            height: testElement.offsetHeight
        };
    }
    
    // 测试每个字体
    for (const font of testFonts) {
        let detected = false;
        for (const baseFont of baseFonts) {
            testElement.style.fontFamily = `"${font}", ${baseFont}`;
            const size = {
                width: testElement.offsetWidth,
                height: testElement.offsetHeight
            };
            
            if (size.width !== baseSizes[baseFont].width || size.height !== baseSizes[baseFont].height) {
                detected = true;
                break;
            }
        }
        
        if (detected) {
            installedFonts.push(font);
        }
    }
    
    // 清理测试元素
    document.body.removeChild(testElement);
    
    return installedFonts;
}

// 生成Canvas指纹
function generateCanvasFingerprint() {
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // 设置canvas尺寸
        canvas.width = 200;
        canvas.height = 50;
        
        // 绘制文本
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillStyle = '#f60';
        ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = '#069';
        ctx.fillText('Canvas fingerprint 🎨', 2, 15);
        ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
        ctx.fillText('Canvas fingerprint 🎨', 4, 17);
        
        // 绘制几何图形
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = 'rgb(255,0,255)';
        ctx.beginPath();
        ctx.arc(50, 50, 50, 0, Math.PI * 2, true);
        ctx.closePath();
        ctx.fill();
        
        return canvas.toDataURL();
    } catch (e) {
        return 'canvas_not_supported';
    }
}

// 生成WebGL指纹
function generateWebGLFingerprint() {
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        
        if (!gl) {
            return 'webgl_not_supported';
        }
        
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        const vendor = debugInfo ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) : 'unknown';
        const renderer = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : 'unknown';
        
        return {
            vendor: vendor,
            renderer: renderer,
            version: gl.getParameter(gl.VERSION),
            shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
            maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
            maxViewportDims: gl.getParameter(gl.MAX_VIEWPORT_DIMS)
        };
    } catch (e) {
        return 'webgl_error';
    }
}

// 生成音频指纹
async function generateAudioFingerprint() {
    // 检查是否支持AudioContext
    if (!window.AudioContext && !window.webkitAudioContext) {
        return 'audio_not_supported';
    }
    
    let audioContext = null;
    let oscillator = null;
    
    try {
        // 创建AudioContext时使用静默模式，避免浏览器警告
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // 如果AudioContext被暂停，尝试恢复（但不强制用户交互）
        if (audioContext.state === 'suspended') {
            // 不强制恢复，直接返回基础指纹
            return 'audio_suspended_' + Date.now().toString(36);
        }
        
        // 检查AudioContext是否可用
        if (audioContext.state === 'closed') {
            return 'audio_closed';
        }
        
        oscillator = audioContext.createOscillator();
        const analyser = audioContext.createAnalyser();
        const gainNode = audioContext.createGain();
        
        // 使用更现代的方式替代已弃用的createScriptProcessor
        let scriptProcessor;
        if (audioContext.createScriptProcessor) {
            scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1);
        } else {
            // 如果不支持，返回基础指纹
            cleanup();
            return 'audio_script_processor_not_supported';
        }
        
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(10000, audioContext.currentTime);
        
        // 设置静音输出，避免任何声音
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        
        oscillator.connect(analyser);
        analyser.connect(scriptProcessor);
        scriptProcessor.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.start(0);
        
        return new Promise((resolve) => {
            let samples = [];
            let isCompleted = false;
            
            scriptProcessor.onaudioprocess = function(bins) {
                if (isCompleted) return;
                
                try {
                    const inputData = bins.inputBuffer.getChannelData(0);
                    for (let i = 0; i < inputData.length; i++) {
                        samples.push(inputData[i]);
                    }
                    
                    if (samples.length >= 4096) {
                        isCompleted = true;
                        cleanup();
                        
                        // 计算音频指纹哈希
                        const hash = samples.slice(0, 4096).reduce((acc, val) => {
                            return acc + Math.abs(val);
                        }, 0);
                        
                        resolve(hash.toString());
                    }
                } catch (e) {
                    if (!isCompleted) {
                        isCompleted = true;
                        cleanup();
                        resolve('audio_processing_error');
                    }
                }
            };
            
            // 清理函数
            function cleanup() {
                try {
                    if (oscillator && oscillator.stop) {
                        oscillator.stop();
                    }
                } catch (e) {
                    // 静默处理清理错误
                }
                
                try {
                    if (scriptProcessor && scriptProcessor.disconnect) {
                        scriptProcessor.disconnect();
                    }
                } catch (e) {
                    // 静默处理清理错误
                }
                
                try {
                    if (audioContext && audioContext.state !== 'closed') {
                        audioContext.close();
                    }
                } catch (e) {
                    // 静默处理清理错误
                }
            }
            
            // 缩短超时时间，减少资源占用
            setTimeout(() => {
                if (!isCompleted) {
                    isCompleted = true;
                    cleanup();
                    resolve('audio_timeout');
                }
            }, 500); // 从1000ms减少到500ms
        });
    } catch (e) {
        // 静默处理错误，不输出警告日志
        
        // 清理资源
        try {
            if (oscillator && oscillator.stop) {
                oscillator.stop();
            }
        } catch (cleanupError) {
            // 忽略清理错误
        }
        
        try {
            if (audioContext && audioContext.state !== 'closed') {
                audioContext.close();
            }
        } catch (cleanupError) {
            // 忽略清理错误
        }
        
        return 'audio_not_supported';
    }
}

// 追踪访问防抖机制
let trackVisitDebounceTimer = null;
let trackVisitLastCall = 0;
const TRACK_VISIT_DEBOUNCE_DELAY = 1000; // 1秒防抖

// 追踪访问
async function trackVisit(sessionId) {
    // 防抖检查
    const now = Date.now();
    if (now - trackVisitLastCall < TRACK_VISIT_DEBOUNCE_DELAY) {
        console.log('trackVisit调用过于频繁，已跳过');
        return { success: false, message: '调用过于频繁' };
    }
    
    trackVisitLastCall = now;
    
    try {
        // 获取URL参数
        const urlParams = new URLSearchParams(window.location.search);
        const utmParameters = {
            source: urlParams.get('utm_source') || null,
            medium: urlParams.get('utm_medium') || null,
            campaign: urlParams.get('utm_campaign') || null,
            term: urlParams.get('utm_term') || null,
            content: urlParams.get('utm_content') || null
        };

        // 收集增强设备指纹信息
        const deviceFingerprint = await collectDeviceFingerprint();
        
        // 准备请求数据（移除IP字段，由后端专业级检测器处理）
        const data = {
            session_id: sessionId,
            userAgent: navigator.userAgent, // 修正字段名
            referrer: document.referrer || null,
            path: window.location.pathname, // 添加路径信息
            utm_parameters: JSON.stringify(utmParameters),
            landing_page_url: window.location.href,
            screen_resolution: `${screen.width}x${screen.height}`, // 添加屏幕分辨率
            language: navigator.language || 'unknown', // 添加语言信息
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown', // 添加时区信息
            device_fingerprint_data: JSON.stringify(deviceFingerprint) // 增强设备指纹数据
        };

        // 发送请求到后端API（通过前端代理）
        const response = await fetch('/api/visit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest' // 添加AJAX标识
            },
            body: JSON.stringify(data)
        });

        // 检查响应状态
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // 解析响应数据
        const result = await response.json();
        
        // 显示IP检测信息（如果有）
        if (result.ipInfo) {
            console.log('IP检测结果:', {
                检测到的IP: result.ipInfo.detectedIP,
                置信度: `${result.ipInfo.confidence}%`,
                检测方法: result.ipInfo.method,
                警告: result.ipInfo.warnings
            });
        }
        
        console.log('访问追踪成功:', result.message || 'Visit tracked successfully');
        
        return result;
    } catch (error) {
        // 错误处理
        console.error('Failed to track visit:', error);
        
        // 可选：实现重试逻辑
        // await retryTrackVisit(sessionId, 3);
        
        return { success: false, error: error.message };
    }
}

// 可选：实现重试逻辑
// async function retryTrackVisit(sessionId, retries = 3) {
//     for (let i = 0; i < retries; i++) {
//         try {
//             // 尝试发送请求
//             const response = await fetch('http://localhost:3001/api/visit', {
//                 method: 'POST',
//                 headers: {
//                     'Content-Type': 'application/json'
//                 },
//                 body: JSON.stringify(data)
//             });
            
//             if (response.ok) {
//                 console.log(`Successfully tracked visit on attempt ${i + 1}`);
//                 return;
//             }
//         } catch (error) {
//             if (i === retries - 1) throw error;
//             await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1))); // 指数退避
//         }
//     }
//     throw new Error('Failed to track visit after multiple retries');
// }

// 追踪停留时长
function trackDuration(sessionId) {
    let startTime = Date.now();

    window.addEventListener('beforeunload', function() {
        const duration = Math.round((Date.now() - startTime) / 1000);
        const data = {
            session_id: sessionId,
            duration: duration
        };

        // Duration tracking not implemented in backend yet
        // fetch('http://localhost:3001/api/track/duration', {
        //     method: 'POST',
        //     headers: {
        //         'Content-Type': 'application/json'
        //     },
        //     body: JSON.stringify(data),
        //     keepalive: true
        // });
    });
}

// 追踪滚动
function trackScroll(sessionId) {
    // 使用新的滚动深度追踪系统
    initScrollDepthTracking(sessionId);
}

// 追踪行为
async function trackAction(sessionId, action) {
    const data = {
        session_id: sessionId,
        action: action
    };

    try {
        await fetch('/api/track/action', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
    } catch (error) {
        console.error('Failed to track action:', error);
    }
}

// 追踪转化
async function trackConversion(sessionId) {
    const data = {
        session_id: sessionId
    };

    try {
        await fetch('/api/track/conversion', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
    } catch (error) {
        console.error('Failed to track conversion:', error);
    }
}

// 加载动态内容
async function loadDynamicContent() {
    try {
        // 首先尝试从静态文件加载
        let data;
        try {
            const timestamp = Date.now();
            const contentResponse = await fetch(`/static/content.json?t=${timestamp}`, { cache: 'no-cache' });
            const commentsResponse = await fetch(`/static/comments.json?t=${timestamp}`, { cache: 'no-cache' });
            
            if (contentResponse.ok && commentsResponse.ok) {
                const contentData = await contentResponse.json();
                const commentsData = await commentsResponse.json();
                data = {
                    ...contentData,
                    comments: commentsData
                };
                console.log('从静态文件加载内容成功');
            } else {
                throw new Error('静态文件不可用');
            }
        } catch (staticError) {
            console.log('静态文件加载失败，尝试从API加载:', staticError);
            // 如果静态文件加载失败，回退到API
            const response = await fetch(`/api/content?t=${timestamp}`, { cache: 'no-cache' });
            data = await response.json();
        }
        
        const titleEl = document.querySelector('h1');
        if (titleEl) {
            if (data.title && data.title.trim() !== '') {
                titleEl.textContent = data.title;
                titleEl.style.display = 'block';
            } else {
                titleEl.textContent = '';
                titleEl.style.display = 'none';
            }
        }
        const subtitleEl = document.querySelector('.text-xl.text-gray-300');
        if (subtitleEl) {
            if (data.subtitle && data.subtitle.trim() !== '') {
                subtitleEl.textContent = data.subtitle;
                subtitleEl.style.display = 'block';
            } else {
                subtitleEl.textContent = '';
                subtitleEl.style.display = 'none';
            }
        }
        const socialProofElement = document.getElementById('social-proof-text');
        if (socialProofElement) {
            if (data.socialProofText && data.socialProofText.trim() !== '') {
                socialProofElement.textContent = data.socialProofText;
                socialProofElement.style.display = 'block';
            } else {
                socialProofElement.textContent = '';
                socialProofElement.style.display = 'none';
            }
        }
        // 处理分段故事内容
        const storyPart1Element = document.getElementById('story-part-1');
        if (storyPart1Element) {
            if (data.storyPart1 && data.storyPart1.trim() !== '') {
                const paragraphs = data.storyPart1.split('\n\n').filter(p => p.trim());
                storyPart1Element.innerHTML = paragraphs.map(p => `<p>${p.trim()}</p>`).join('');
                storyPart1Element.style.display = 'block';
            } else {
                storyPart1Element.innerHTML = '';
                storyPart1Element.style.display = 'none';
            }
        }
        
        const storyPart2Element = document.getElementById('story-part-2');
        if (storyPart2Element) {
            if (data.storyPart2 && data.storyPart2.trim() !== '') {
                const paragraphs = data.storyPart2.split('\n\n').filter(p => p.trim());
                storyPart2Element.innerHTML = paragraphs.map(p => `<p>${p.trim()}</p>`).join('');
                storyPart2Element.style.display = 'block';
            } else {
                storyPart2Element.innerHTML = '';
                storyPart2Element.style.display = 'none';
            }
        }
        
        // 更新图片
        if (data.mainImage) {
            const mainImg = document.getElementById('main-image');
            if (mainImg) {
                mainImg.src = window.webpImageUtils ?
                    window.webpImageUtils.generateImageUrl(data.mainImage) :
                    data.mainImage;
                mainImg.style.display = 'block';
            }
        } else {
            const mainImg = document.getElementById('main-image');
            if (mainImg) {
                mainImg.style.display = 'none';
            }
        }
        // 更新副图（固定位置）
        if (data.secondaryImage) {
            const secondaryImg = document.getElementById('secondary-image');
            if (secondaryImg) {
                secondaryImg.src = window.webpImageUtils ?
                    window.webpImageUtils.generateImageUrl(data.secondaryImage) :
                    data.secondaryImage;
                secondaryImg.style.display = 'block';
            }
        } else {
            const secondaryImg = document.getElementById('secondary-image');
            if (secondaryImg) {
                secondaryImg.style.display = 'none';
            }
        }
        
        // 更新链接
        const whatsappButtons = document.querySelectorAll('[id^="whatsapp-btn"]');
        if (data.whatsappLink && data.whatsappLink.trim() !== '') {
            whatsappButtons.forEach(btn => {
                btn.href = data.whatsappLink;
                btn.style.display = 'block';
            });
        } else {
            whatsappButtons.forEach(btn => {
                btn.style.display = 'none';
            });
        }
        const facebookLink = document.getElementById('facebook-link');
        if (facebookLink) {
            if (data.facebookLink && data.facebookLink.trim() !== '') {
                facebookLink.href = data.facebookLink;
                facebookLink.style.display = 'inline-block';
            } else {
                facebookLink.style.display = 'none';
            }
        }
        const linkedinLink = document.getElementById('linkedin-link');
        if (linkedinLink) {
            if (data.linkedinLink && data.linkedinLink.trim() !== '') {
                linkedinLink.href = data.linkedinLink;
                linkedinLink.style.display = 'inline-block';
            } else {
                linkedinLink.style.display = 'none';
            }
        }
        const twitterLink = document.getElementById('twitter-link');
        if (twitterLink) {
            if (data.twitterLink && data.twitterLink.trim() !== '') {
                twitterLink.href = data.twitterLink;
                twitterLink.style.display = 'inline-block';
            } else {
                twitterLink.style.display = 'none';
            }
        }
        
        // 加载评论
        if (data.comments && data.comments.length > 0) {
            renderComments(data.comments);
        }
    } catch (error) {
        console.error('加载动态内容失败:', error);
        
        // 后端不可用时清除评论区
        const topContainer = document.getElementById('comments-container-top');
        const bottomContainer = document.getElementById('comments-container-bottom');
        if (topContainer) topContainer.innerHTML = '';
        if (bottomContainer) bottomContainer.innerHTML = '';
        
        // 更新评论数量显示
        const commentsCountEl = document.getElementById('comments-count');
        if (commentsCountEl) {
            commentsCountEl.textContent = '0';
        }
    }

    // 内容加载完成后显示页面
    showPageContent();
}

// 显示页面内容并隐藏加载指示器
function showPageContent() {
    // 隐藏加载指示器
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
        loadingOverlay.classList.add('fade-out');
        setTimeout(() => {
            loadingOverlay.style.display = 'none';
        }, 500); // 等待动画完成
    }

    // 显示主要内容
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
        mainContent.classList.add('loaded');
    }
}

// 设置按钮点击跟踪
function setupButtonTracking() {
    // 只追踪WhatsApp按钮
    const buttons = document.querySelectorAll('[id^="whatsapp-btn"]');
    buttons.forEach(button => {
        // 使用唯一标识防止重复绑定
        if (!button.dataset.trackingInitialized) {
            button.dataset.trackingInitialized = 'true';

            button.addEventListener('click', function () {
                // Meta Pixel Contact事件追踪 - 添加更严格的检查
                if (typeof fbq !== 'undefined' && window.fbq && window.fbq.loaded && window.fbq.pixelId) {
                    try {
                        fbq('track', 'Contact');
                        console.log('Meta Pixel Contact事件已发送');
                    } catch (error) {
                        console.warn('Meta Pixel Contact事件发送失败:', error);
                    }
                } else {
                    console.log('Meta Pixel未完全初始化，跳过Contact事件');
                }

                // 获取当前会话ID
                const sessionId = getSessionId();

                // 使用现有的button-click API，并携带会话ID
                fetch('/api/button-click', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ 
                        session_id: sessionId,
                        button_type: 'whatsapp'
                    })
                }).catch(error => {
                    console.error('Failed to track button click:', error);
                });

                // 新增：追踪conversion事件（WhatsApp按钮点击视为重要转化）
                trackConversion(sessionId).catch(error => {
                    console.error('Failed to track conversion:', error);
                });
            });
        }
    });
}

// 渲染评论
function renderComments(comments) {
    const topContainer = document.getElementById('comments-container-top');
    const bottomContainer = document.getElementById('comments-container-bottom');
    
    topContainer.innerHTML = '';
    bottomContainer.innerHTML = '';
    
    // 更新评论数量（如果元素存在）
    const commentsCountEl = document.getElementById('comments-count');
    if (commentsCountEl) {
        commentsCountEl.textContent = comments.length;
    }
    
    // 将评论分为两组：奇数索引的放上行，偶数索引的放下行
    const topComments = comments.filter((_, index) => index % 2 === 0);
    const bottomComments = comments.filter((_, index) => index % 2 === 1);
    
    // 创建评论元素的函数
    const createCommentElement = (comment) => {
        // 图片路径直接从后端获取，应为相对路径
        let avatarSrc = comment.avatar || '/assets/default-avatar.png';

        // 如果WebP工具已经初始化且浏览器支持检测完成，使用优化的URL
        if (window.webpImageUtils && window.webpImageUtils.webpSupported !== null) {
            avatarSrc = window.webpImageUtils.getAvatarUrl(comment.avatar);
        }
        
        const commentEl = document.createElement('div');
         commentEl.className = 'comment-item';
         commentEl.innerHTML = `
             <img alt="${comment.name}" class="rounded-full object-cover" src="${avatarSrc}">
             <div class="content">
                 <h3>${comment.name}</h3>
                 <p>${comment.content}</p>
             </div>
         `;
        return commentEl;
    };
    
    // 为上行添加评论（重复足够次数确保无缝循环）
    const repeatCount = Math.max(5, Math.ceil(20 / Math.max(topComments.length, 1)));
    for (let i = 0; i < repeatCount; i++) {
        topComments.forEach(comment => {
            topContainer.appendChild(createCommentElement(comment));
        });
    }
    
    // 为下行添加评论（重复足够次数确保无缝循环）
    for (let i = 0; i < repeatCount; i++) {
        bottomComments.forEach(comment => {
            bottomContainer.appendChild(createCommentElement(comment));
        });
    }
    
    // 设置双行跑马灯效果
    setupDualMarquee();
}

// 设置双行评论跑马灯
 function setupDualMarquee() {
     const topContainer = document.getElementById('comments-container-top');
     const bottomContainer = document.getElementById('comments-container-bottom');
     
     if (!topContainer || !bottomContainer) return;
     
     // 确保容器有内容才启动动画
     if (topContainer.children.length > 0) {
         topContainer.style.animation = 'marqueeRTL 80s linear infinite';
     }
     
     if (bottomContainer.children.length > 0) {
         bottomContainer.style.animation = 'marqueeLTR 80s linear infinite';
     }
 }

// ==================== 滚动深度追踪功能 (已升级为 IntersectionObserver 和 sendBeacon) ====================

// 新的滚动深度追踪器状态
let newScrollTracker = {
    sessionId: null,
    maxScrollDepth: 0, // 记录精确的最大滚动百分比 (0-100)
    isEffectiveScroll: '否', // 记录是否为有效滚动 ('是'/'否')
    isTrackingActive: false,
    lastSentData: { maxScrollDepth: 0, isEffectiveScroll: '否' } // 记录上次成功发送的数据
};

// 初始化新的滚动深度追踪
function initNewScrollTracking(sessionId) {
    if (!sessionId) {
        console.warn('无法初始化新的滚动深度追踪：缺少会话ID');
        return;
    }

    newScrollTracker.sessionId = sessionId;
    newScrollTracker.isTrackingActive = true;
    newScrollTracker.maxScrollDepth = 0;
    newScrollTracker.isEffectiveScroll = '否';
    newScrollTracker.lastSentData = { maxScrollDepth: 0, isEffectiveScroll: '否' };

    console.log('新的滚动深度追踪已初始化，会话ID:', sessionId);

    // 监听滚动事件，实时更新最大滚动深度
    window.addEventListener('scroll', updateMaxScrollDepth, { passive: true });

    // 页面卸载或隐藏时发送最终数据
    window.addEventListener('beforeunload', sendFinalScrollData);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            sendFinalScrollData();
        }
    });
}

// 实时更新最大滚动深度
function updateMaxScrollDepth() {
    if (!newScrollTracker.isTrackingActive) return;

    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const documentHeight = Math.max(
        document.body.scrollHeight,
        document.body.offsetHeight,
        document.documentElement.clientHeight,
        document.documentElement.scrollHeight,
        document.documentElement.offsetHeight
    ) - window.innerHeight;

    if (documentHeight <= 0) return;

    const currentScrollDepth = Math.min(100, Math.round((scrollTop / documentHeight) * 100));

    if (currentScrollDepth > newScrollTracker.maxScrollDepth) {
        newScrollTracker.maxScrollDepth = currentScrollDepth;
        // 根据新的最大滚动深度更新有效滚动状态
        newScrollTracker.isEffectiveScroll = (newScrollTracker.maxScrollDepth > 10) ? '是' : '否';
        // console.log(`最大滚动深度更新: ${newScrollTracker.maxScrollDepth}%, 有效滚动: ${newScrollTracker.isEffectiveScroll}`);
    }
}

// 发送最终滚动数据到后端
function sendFinalScrollData() {
    if (!newScrollTracker.sessionId || !newScrollTracker.isTrackingActive) {
        return;
    }

    // 只有当数据有变化时才发送，避免重复发送相同数据
    if (newScrollTracker.maxScrollDepth === newScrollTracker.lastSentData.maxScrollDepth &&
        newScrollTracker.isEffectiveScroll === newScrollTracker.lastSentData.isEffectiveScroll) {
        // console.log('滚动数据未变化，跳过发送。');
        return;
    }

    const data = {
        session_id: newScrollTracker.sessionId,
        scroll_depth: newScrollTracker.maxScrollDepth,
        is_effective_scroll: newScrollTracker.isEffectiveScroll
    };

    const jsonData = JSON.stringify(data);
    const blob = new Blob([jsonData], { type: 'application/json' });

    const success = navigator.sendBeacon('/api/scroll-depth', blob);

    if (success) {
        console.log('使用 sendBeacon 发送最终滚动数据成功:', data);
        newScrollTracker.lastSentData = { ...data }; // 更新上次发送的数据
    } else {
        console.warn('使用 sendBeacon 发送最终滚动数据失败，尝试使用 fetch:', data);
        // Fallback to fetch if sendBeacon fails to queue
        fetch('/api/scroll-depth', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: jsonData, // Use the JSON string directly
            keepalive: true
        }).then(response => {
            if (response.ok) {
                console.log('备用 fetch 发送最终滚动数据成功:', data);
                newScrollTracker.lastSentData = { ...data };
            } else {
                console.error('备用 fetch 发送最终滚动数据失败:', response.status);
            }
        }).catch(error => {
            console.error('备用 fetch 发送最终滚动数据时出错:', error);
        });
    }
}
