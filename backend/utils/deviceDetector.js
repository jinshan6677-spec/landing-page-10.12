const crypto = require('crypto');

/**
 * 增强设备指纹检测器
 * 结合User-Agent解析和设备特征提取，生成更准确的设备指纹
 */
class DeviceDetector {
    constructor() {
        // 设备品牌识别模式
        this.devicePatterns = {
            // iPhone设备
            iphone: {
                pattern: /iPhone(\d+,\d+)|iPhone\s*(\d+)\s*(Pro|Plus|mini)?/i,
                models: {
                    // iPhone 16 系列 (2024)
                    'iPhone17,3': 'iPhone 16 Pro Max',
                    'iPhone17,2': 'iPhone 16 Pro',
                    'iPhone17,1': 'iPhone 16 Plus',
                    'iPhone17,4': 'iPhone 16',
                    // iPhone 15 系列 (2023)
                    'iPhone16,2': 'iPhone 15 Pro Max',
                    'iPhone16,1': 'iPhone 15 Pro',
                    'iPhone15,5': 'iPhone 15 Plus',
                    'iPhone15,4': 'iPhone 15',
                    // iPhone 14 系列 (2022)
                    'iPhone15,3': 'iPhone 14 Pro Max',
                    'iPhone15,2': 'iPhone 14 Pro',
                    'iPhone14,8': 'iPhone 14 Plus',
                    'iPhone14,7': 'iPhone 14',
                    // iPhone 13 系列 (2021)
                    'iPhone14,3': 'iPhone 13 Pro Max',
                    'iPhone14,2': 'iPhone 13 Pro',
                    'iPhone14,5': 'iPhone 13',
                    'iPhone14,4': 'iPhone 13 mini'
                }
            },
            // Android设备（扩展品牌）
            android: {
                pattern: /(\w+)\s+([\w\s\-]+);\s+wv\)|Build\/(\w+)/i,
                brands: ['Samsung', 'Xiaomi', 'OnePlus', 'Google', 'Sony', 'Motorola', 'Oppo', 'Vivo', 'Realme', 'Honor', 'Nothing', 'Fairphone', 'Asus', 'Redmi', 'POCO']
            },
            // 桌面设备
            desktop: {
                windows: /Windows NT (\d+\.\d+)/i,
                mac: /Mac OS X (\d+[_\.]\d+[_\.]?\d*)/i,
                linux: /Linux/i
            }
        };
        
        // 处理器信息模式（2024年更新）
        this.processorPatterns = {
            apple: {
                'A18 Pro': /iPhone17/,
                'A18': /iPhone17/,
                'A17 Pro': /iPhone16/,
                'A16 Bionic': /iPhone15/,
                'A15 Bionic': /iPhone14/,
                'M4': /Mac.*M4/,
                'M3': /Mac.*M3/,
                'M2': /Mac.*M2/,
                'M1': /Mac.*M1/
            },
            intel: /Intel.*Core.*i[3579]/i,
            amd: /AMD.*Ryzen/i,
            snapdragon: /Snapdragon\s*(\d+)/i,
            mediatek: /MediaTek/i,
            dimensity: /Dimensity\s*(\d+)/i,
            exynos: /Exynos\s*(\d+)/i,
            kirin: /Kirin\s*(\d+)/i
        };

        // 新增：设备性能等级映射
        this.performanceTiers = {
            flagship: ['A18 Pro', 'A18', 'A17 Pro', 'Snapdragon 8', 'M4', 'M3', 'M2', 'M1', 'Dimensity 9'],
            premium: ['A16 Bionic', 'A15 Bionic', 'Snapdragon 7', 'Dimensity 8'],
            midrange: ['Snapdragon 6', 'Snapdragon 4', 'Dimensity 7', 'Dimensity 6'],
            entry: ['Snapdragon 2', 'MediaTek', 'Unisoc']
        };
    }
    
    /**
     * 生成增强设备指纹（升级版）
     * @param {Object} req - Express请求对象
     * @param {string} realIP - 真实IP地址
     * @returns {Object} 设备指纹信息
     */
    generateEnhancedFingerprint(req, realIP) {
        const userAgent = req.get('User-Agent') || '';
        const acceptLanguage = req.get('Accept-Language') || '';
        const acceptEncoding = req.get('Accept-Encoding') || '';
        const dnt = req.get('DNT') || '';
        const connection = req.get('Connection') || '';
        
        // 解析前端发送的增强设备指纹数据
        let enhancedData = {};
        if (req.body && req.body.device_fingerprint_data) {
            try {
                enhancedData = typeof req.body.device_fingerprint_data === 'string' 
                    ? JSON.parse(req.body.device_fingerprint_data)
                    : req.body.device_fingerprint_data;
            } catch (e) {
                console.warn('解析设备指纹数据失败:', e.message);
            }
        }
        
        // 解析设备详细信息
        const deviceInfo = this.parseDeviceInfo(userAgent);
        
        // 生成基础指纹
        const baseFingerprint = crypto.createHash('sha256')
            .update(realIP + userAgent + acceptLanguage + acceptEncoding + dnt + connection)
            .digest('hex');
        
        // 生成设备特征指纹
        const deviceFingerprint = crypto.createHash('md5')
            .update(deviceInfo.deviceModel + deviceInfo.osVersion + deviceInfo.browserInfo)
            .digest('hex');
        
        // 生成增强设备指纹
        const enhancedFingerprint = this.generateAdvancedFingerprint(enhancedData);
        
        // 新增：扩展设备信息
        const extendedDeviceInfo = this.extractExtendedDeviceInfo(enhancedData, deviceInfo);

        return {
            baseFingerprint,
            deviceFingerprint,
            enhancedFingerprint,
            deviceInfo: {
                ...deviceInfo,
                ...extendedDeviceInfo  // 合并扩展信息
            },
            enhancedData,
            confidence: this.calculateConfidence(deviceInfo, userAgent),
            timestamp: new Date().toISOString()
        };
    }
    
    /**
     * 生成高级设备指纹
     * @param {Object} enhancedData - 前端发送的增强设备指纹数据
     * @returns {string} 增强设备指纹
     */
    generateAdvancedFingerprint(enhancedData) {
        if (!enhancedData || typeof enhancedData !== 'object') {
            return 'no_enhanced_data';
        }
        
        // 核心识别特征
        const coreFeatures = [
            // 用户代理字符串
            enhancedData.userAgent || '',
            enhancedData.platform || '',
            
            // 屏幕分辨率和色深
            `${enhancedData.screenWidth}x${enhancedData.screenHeight}`,
            `color:${enhancedData.screenColorDepth}`,
            `pixel:${enhancedData.screenPixelDepth}`,
            `avail:${enhancedData.availWidth}x${enhancedData.availHeight}`,
            
            // 时区设置
            enhancedData.timezone || '',
            `offset:${enhancedData.timezoneOffset}`,
            
            // 语言偏好
            enhancedData.language || '',
            enhancedData.languages || '',
            
            // 硬件特征
            `cores:${enhancedData.hardwareConcurrency}`,
            `memory:${enhancedData.deviceMemory}`,
            `touch:${enhancedData.maxTouchPoints}`,
            
            // 网络特征
            enhancedData.connectionType || '',
            `downlink:${enhancedData.connectionDownlink}`,
            
            // 浏览器能力
            `cookie:${enhancedData.cookieEnabled}`,
            `dnt:${enhancedData.doNotTrack}`,
            `storage:${enhancedData.hasLocalStorage}${enhancedData.hasSessionStorage}${enhancedData.hasIndexedDB}`,
            `webgl:${enhancedData.hasWebGL}${enhancedData.hasWebGL2}`
        ];
        
        // 已安装字体指纹
        const fontFingerprint = this.generateFontFingerprint(enhancedData.installedFonts);
        
        // Canvas指纹
        const canvasFingerprint = this.generateCanvasHash(enhancedData.canvasFingerprint);
        
        // WebGL指纹
        const webglFingerprint = this.generateWebGLHash(enhancedData.webglFingerprint);
        
        // 音频指纹
        const audioFingerprint = enhancedData.audioFingerprint || 'no_audio';
        
        // 组合所有特征
        const allFeatures = [
            ...coreFeatures,
            fontFingerprint,
            canvasFingerprint,
            webglFingerprint,
            audioFingerprint
        ].join('|');
        
        // 生成哈希
        return crypto.createHash('md5')
            .update(allFeatures)
            .digest('hex')
            .substring(0, 16);
    }
    
    /**
     * 生成字体指纹
     * @param {Array} installedFonts - 已安装字体列表
     * @returns {string} 字体指纹
     */
    generateFontFingerprint(installedFonts) {
        if (!Array.isArray(installedFonts) || installedFonts.length === 0) {
            return 'no_fonts';
        }
        
        // 对字体列表排序并生成哈希
        const sortedFonts = installedFonts.sort().join(',');
        return crypto.createHash('md5')
            .update(sortedFonts)
            .digest('hex')
            .substring(0, 8);
    }
    
    /**
     * 生成Canvas指纹哈希
     * @param {string} canvasData - Canvas指纹数据
     * @returns {string} Canvas指纹哈希
     */
    generateCanvasHash(canvasData) {
        if (!canvasData || canvasData === 'canvas_not_supported') {
            return 'no_canvas';
        }
        
        return crypto.createHash('md5')
            .update(canvasData)
            .digest('hex')
            .substring(0, 8);
    }
    
    /**
     * 生成WebGL指纹哈希
     * @param {Object|string} webglData - WebGL指纹数据
     * @returns {string} WebGL指纹哈希
     */
    generateWebGLHash(webglData) {
        if (!webglData || webglData === 'webgl_not_supported' || webglData === 'webgl_error') {
            return 'no_webgl';
        }
        
        if (typeof webglData === 'object') {
            const webglString = [
                webglData.vendor || '',
                webglData.renderer || '',
                webglData.version || '',
                webglData.shadingLanguageVersion || '',
                webglData.maxTextureSize || '',
                Array.isArray(webglData.maxViewportDims) ? webglData.maxViewportDims.join('x') : ''
            ].join('|');
            
            return crypto.createHash('md5')
                .update(webglString)
                .digest('hex')
                .substring(0, 8);
        }
        
        return 'webgl_invalid';
    }

    /**
     * 提取扩展设备信息（新增方法）
     * @param {Object} enhancedData - 前端发送的增强设备指纹数据
     * @param {Object} deviceInfo - 基础设备信息
     * @returns {Object} 扩展设备信息
     */
    extractExtendedDeviceInfo(enhancedData, deviceInfo) {
        const extended = {};

        if (!enhancedData || typeof enhancedData !== 'object') {
            return extended;
        }

        // 屏幕信息扩展
        if (enhancedData.screenWidth && enhancedData.screenHeight) {
            extended.screenResolution = `${enhancedData.screenWidth}x${enhancedData.screenHeight}`;
            extended.screenSize = this.calculateScreenSize(enhancedData.screenWidth, enhancedData.screenHeight);
        }

        // 颜色深度和像素密度
        extended.colorDepth = enhancedData.screenColorDepth || null;
        extended.pixelDepth = enhancedData.screenPixelDepth || null;
        extended.devicePixelRatio = enhancedData.devicePixelRatio || null;

        // 触控支持
        extended.touchSupport = (enhancedData.maxTouchPoints && enhancedData.maxTouchPoints > 0) ? '是' : '否';
        extended.maxTouchPoints = enhancedData.maxTouchPoints || 0;

        // 硬件信息
        extended.hardwareConcurrency = enhancedData.hardwareConcurrency || null;
        extended.deviceMemory = enhancedData.deviceMemory ? `${enhancedData.deviceMemory}GB` : null;

        // 网络信息
        if (enhancedData.connectionType) {
            extended.connectionType = enhancedData.connectionType;
        }
        if (enhancedData.connectionDownlink) {
            extended.connectionSpeed = `${enhancedData.connectionDownlink}Mbps`;
        }

        // GPU信息增强
        if (enhancedData.webglFingerprint && typeof enhancedData.webglFingerprint === 'object') {
            const webgl = enhancedData.webglFingerprint;
            extended.gpuVendor = webgl.vendor || null;
            extended.gpuRenderer = webgl.renderer || null;
            extended.maxTextureSize = webgl.maxTextureSize || null;
        }

        // 移动设备特征
        if (deviceInfo.deviceType === 'mobile' || deviceInfo.deviceType === 'tablet') {
            extended.orientation = enhancedData.orientation || null;
            extended.vibrationSupport = enhancedData.vibrationSupport ? '是' : '否';
            extended.bluetoothSupport = enhancedData.bluetoothSupport ? '是' : '否';
        }

        // 性能等级评估
        extended.performanceTier = this.assessPerformanceTier(deviceInfo.processor, extended);

        // 浏览器能力扩展
        extended.cookieEnabled = enhancedData.cookieEnabled ? '是' : '否';
        extended.localStorageEnabled = enhancedData.hasLocalStorage ? '是' : '否';
        extended.sessionStorageEnabled = enhancedData.hasSessionStorage ? '是' : '否';
        extended.indexedDBEnabled = enhancedData.hasIndexedDB ? '是' : '否';
        extended.webGLEnabled = enhancedData.hasWebGL ? '是' : '否';
        extended.webGL2Enabled = enhancedData.hasWebGL2 ? '是' : '否';

        // 时区和语言信息
        extended.timezone = enhancedData.timezone || null;
        extended.timezoneOffset = enhancedData.timezoneOffset || null;
        extended.language = enhancedData.language || null;
        extended.languages = Array.isArray(enhancedData.languages) ? enhancedData.languages.join(', ') : enhancedData.languages;

        return extended;
    }

    /**
     * 计算屏幕尺寸类别
     * @param {number} width - 屏幕宽度
     * @param {number} height - 屏幕高度
     * @returns {string} 屏幕尺寸类别
     */
    calculateScreenSize(width, height) {
        const diagonal = Math.sqrt(width * width + height * height);

        if (diagonal < 800) return '小屏';
        if (diagonal < 1200) return '中屏';
        if (diagonal < 1800) return '大屏';
        return '超大屏';
    }

    /**
     * 评估设备性能等级
     * @param {string} processor - 处理器信息
     * @param {Object} extended - 扩展信息
     * @returns {string} 性能等级
     */
    assessPerformanceTier(processor, extended) {
        if (!processor) return '未知';

        const processorLower = processor.toLowerCase();

        // 检查旗舰级处理器
        if (this.performanceTiers.flagship.some(chip => processorLower.includes(chip.toLowerCase()))) {
            return '旗舰级';
        }

        // 检查高端处理器
        if (this.performanceTiers.premium.some(chip => processorLower.includes(chip.toLowerCase()))) {
            return '高端';
        }

        // 检查中端处理器
        if (this.performanceTiers.midrange.some(chip => processorLower.includes(chip.toLowerCase()))) {
            return '中端';
        }

        // 检查入门级处理器
        if (this.performanceTiers.entry.some(chip => processorLower.includes(chip.toLowerCase()))) {
            return '入门级';
        }

        return '未分类';
    }

    /**
     * 解析设备详细信息
     * @param {string} userAgent - User-Agent字符串
     * @returns {Object} 设备信息
     */
    parseDeviceInfo(userAgent) {
        const deviceInfo = {
            deviceType: 'unknown',
            deviceBrand: 'unknown',
            deviceModel: 'unknown',
            processor: 'unknown',
            osName: 'unknown',
            osVersion: 'unknown',
            browserName: 'unknown',
            browserVersion: 'unknown',
            browserInfo: userAgent,
            displayFormat: 'unknown'
        };
        
        // 检测iPad设备
        if (userAgent.includes('iPad')) {
            deviceInfo.deviceType = 'tablet';
            deviceInfo.deviceBrand = 'Apple';
            deviceInfo.deviceModel = 'iPad';
            deviceInfo.osName = 'iPadOS';
            
            // 提取iPadOS版本
            const iosMatch = userAgent.match(/OS (\d+_\d+(?:_\d+)?)/i);
            if (iosMatch) {
                deviceInfo.osVersion = iosMatch[1].replace(/_/g, '.');
            }
            
            // 检测iPad型号
            if (userAgent.includes('iPad Pro') || userAgent.includes('iPad13') || userAgent.includes('iPad14')) {
                deviceInfo.deviceModel = 'iPad Pro';
                deviceInfo.processor = 'M1/M2';
            } else if (userAgent.includes('iPad Air')) {
                deviceInfo.deviceModel = 'iPad Air';
            } else if (userAgent.includes('iPad mini')) {
                deviceInfo.deviceModel = 'iPad mini';
            }
            
            // 生成显示格式
            if (deviceInfo.deviceModel !== 'unknown' && deviceInfo.processor !== 'unknown') {
                deviceInfo.displayFormat = `${deviceInfo.deviceModel} (${deviceInfo.processor})`;
            } else if (deviceInfo.deviceModel !== 'unknown') {
                deviceInfo.displayFormat = deviceInfo.deviceModel;
            }
        }
        // 检测iPhone设备
        else if (userAgent.includes('iPhone')) {
            deviceInfo.deviceType = 'mobile';
            deviceInfo.deviceBrand = 'Apple';
            deviceInfo.osName = 'iOS';
            
            // 提取iPhone型号
            const iPhoneMatch = userAgent.match(/iPhone(\d+,\d+)/i);
            if (iPhoneMatch) {
                const modelCode = iPhoneMatch[1];
                deviceInfo.deviceModel = this.devicePatterns.iphone.models[`iPhone${modelCode}`] || `iPhone (${modelCode})`;
                
                // 根据型号推断处理器（2024更新）
                if (modelCode.startsWith('17')) {
                    deviceInfo.processor = modelCode.includes('17,3') || modelCode.includes('17,2') ? 'A18 Pro' : 'A18';
                } else if (modelCode.startsWith('16')) {
                    deviceInfo.processor = 'A17 Pro';
                } else if (modelCode.startsWith('15')) {
                    deviceInfo.processor = 'A16 Bionic';
                } else if (modelCode.startsWith('14')) {
                    deviceInfo.processor = 'A15 Bionic';
                }
            } else {
                // 如果没有找到具体型号，尝试从iOS版本推断
                const iosMatch = userAgent.match(/OS (\d+)_/i);
                if (iosMatch) {
                    const iosVersion = parseInt(iosMatch[1]);
                    if (iosVersion >= 18) {
                        deviceInfo.deviceModel = 'iPhone 16 系列';
                        deviceInfo.processor = 'A18/A18 Pro';
                    } else if (iosVersion >= 17) {
                        deviceInfo.deviceModel = 'iPhone 15 系列';
                        deviceInfo.processor = 'A16/A17 Pro';
                    } else if (iosVersion >= 16) {
                        deviceInfo.deviceModel = 'iPhone 14 系列';
                        deviceInfo.processor = 'A15/A16 Bionic';
                    } else if (iosVersion >= 15) {
                        deviceInfo.deviceModel = 'iPhone 13 系列';
                        deviceInfo.processor = 'A15 Bionic';
                    } else if (iosVersion >= 14) {
                        deviceInfo.deviceModel = 'iPhone 12 系列';
                        deviceInfo.processor = 'A14 Bionic';
                    } else {
                        deviceInfo.deviceModel = 'iPhone 系列';
                        deviceInfo.processor = 'A系列芯片';
                    }
                } else {
                    // 如果无法检测iOS版本，设置默认值
                    deviceInfo.deviceModel = 'iPhone 系列';
                    deviceInfo.processor = 'A系列芯片';
                }
            }
            
            // 提取iOS版本
            const iosMatch = userAgent.match(/OS (\d+_\d+(?:_\d+)?)/i);
            if (iosMatch) {
                deviceInfo.osVersion = iosMatch[1].replace(/_/g, '.');
            }
            
            // 生成显示格式
            if (deviceInfo.deviceModel !== 'unknown' && deviceInfo.processor !== 'unknown') {
                deviceInfo.displayFormat = `${deviceInfo.deviceModel} (${deviceInfo.processor})`;
            } else if (deviceInfo.deviceModel !== 'unknown') {
                deviceInfo.displayFormat = deviceInfo.deviceModel;
            }
        }
        // 检测Android设备
        else if (userAgent.includes('Android')) {
            deviceInfo.deviceType = 'mobile';
            deviceInfo.osName = 'Android';
            
            // 提取Android版本
            const androidMatch = userAgent.match(/Android\s([\d\.]+)/i);
            if (androidMatch) {
                deviceInfo.osVersion = androidMatch[1];
            }
            
            // 提取设备品牌和型号（增强版）
            const deviceMatch = userAgent.match(/;\s*([^;)]+)\s*(?:Build|\))/i);
            if (deviceMatch) {
                const deviceString = deviceMatch[1].trim();

                // 识别品牌（增强版）
                const brandMatches = {
                    'Samsung': /SM-[A-Z]\d+|Galaxy/i,
                    'Xiaomi': /M\d+|Redmi|POCO/i,
                    'OnePlus': /OnePlus|OP\d+/i,
                    'Google': /Pixel/i,
                    'Huawei': /HW-|EML-|VOG-|SEA-/i,
                    'Honor': /Honor|BMH-|JSN-/i,
                    'Oppo': /CPH\d+|PDHM/i,
                    'Vivo': /V\d+|X\d+|Y\d+/i,
                    'Realme': /RMX\d+/i,
                    'Nothing': /A\d+|Phone/i
                };

                // 先尝试模式匹配
                for (const [brand, pattern] of Object.entries(brandMatches)) {
                    if (pattern.test(deviceString)) {
                        deviceInfo.deviceBrand = brand;
                        deviceInfo.deviceModel = this.formatAndroidDeviceName(deviceString, brand);
                        break;
                    }
                }

                // 如果模式匹配失败，使用原有逻辑
                if (deviceInfo.deviceBrand === 'unknown') {
                    for (const brand of this.devicePatterns.android.brands) {
                        if (deviceString.toLowerCase().includes(brand.toLowerCase())) {
                            deviceInfo.deviceBrand = brand;
                            deviceInfo.deviceModel = this.formatAndroidDeviceName(deviceString, brand);
                            break;
                        }
                    }
                }

                if (deviceInfo.deviceBrand === 'unknown') {
                    deviceInfo.deviceModel = deviceString;
                }
            }
            
            // 检测处理器（增强版）
            this.detectAndroidProcessor(userAgent, deviceInfo);
            
            // 生成显示格式
            if (deviceInfo.deviceModel !== 'unknown' && deviceInfo.processor !== 'unknown') {
                deviceInfo.displayFormat = `${deviceInfo.deviceModel} (${deviceInfo.processor})`;
            } else if (deviceInfo.deviceModel !== 'unknown') {
                deviceInfo.displayFormat = deviceInfo.deviceModel;
            }
        }
        // 检测桌面设备
        else {
            deviceInfo.deviceType = 'desktop';
            
            // Windows检测
            if (userAgent.includes('Windows')) {
                deviceInfo.osName = 'Windows';
                deviceInfo.deviceBrand = 'PC';
                
                const winMatch = userAgent.match(/Windows NT (\d+\.\d+)/i);
                if (winMatch) {
                    const version = winMatch[1];
                    const winVersions = {
                        '10.0': 'Windows 10/11',
                        '6.3': 'Windows 8.1',
                        '6.2': 'Windows 8',
                        '6.1': 'Windows 7'
                    };
                    deviceInfo.osVersion = winVersions[version] || `Windows NT ${version}`;
                }
                
                deviceInfo.deviceModel = 'Windows PC';
            }
            // macOS检测
            else if (userAgent.includes('Mac')) {
                deviceInfo.osName = 'macOS';
                deviceInfo.deviceBrand = 'Apple';
                
                const macMatch = userAgent.match(/Mac OS X (\d+[_\.]\d+[_\.]?\d*)/i);
                if (macMatch) {
                    deviceInfo.osVersion = macMatch[1].replace(/_/g, '.');
                }
                
                // 检测Apple Silicon
                if (userAgent.includes('M1')) {
                    deviceInfo.processor = 'Apple M1';
                    deviceInfo.deviceModel = 'Mac (Apple Silicon)';
                } else if (userAgent.includes('M2')) {
                    deviceInfo.processor = 'Apple M2';
                    deviceInfo.deviceModel = 'Mac (Apple Silicon)';
                } else if (userAgent.includes('M3')) {
                    deviceInfo.processor = 'Apple M3';
                    deviceInfo.deviceModel = 'Mac (Apple Silicon)';
                } else {
                    deviceInfo.deviceModel = 'Mac (Intel)';
                }
            }
            // Linux检测
            else if (userAgent.includes('Linux')) {
                deviceInfo.osName = 'Linux';
                deviceInfo.deviceBrand = 'PC';
                deviceInfo.deviceModel = 'Linux PC';
            }
            
            // 生成桌面设备显示格式
            if (deviceInfo.deviceModel !== 'unknown' && deviceInfo.processor !== 'unknown') {
                deviceInfo.displayFormat = `${deviceInfo.deviceModel} (${deviceInfo.processor})`;
            } else if (deviceInfo.deviceModel !== 'unknown') {
                deviceInfo.displayFormat = deviceInfo.deviceModel;
            }
        }
        
        // 检测浏览器
        this.detectBrowser(userAgent, deviceInfo);
        
        return deviceInfo;
    }
    
    /**
     * 格式化Android设备名称
     * @param {string} deviceString - 原始设备字符串
     * @param {string} brand - 设备品牌
     * @returns {string} 格式化的设备名称
     */
    formatAndroidDeviceName(deviceString, brand) {
        // 根据品牌进行特定格式化
        const brandFormatters = {
            'Samsung': (str) => {
                if (str.includes('SM-')) {
                    // Samsung型号映射
                    const samsungModels = {
                        'SM-S921': 'Galaxy S24',
                        'SM-S926': 'Galaxy S24+',
                        'SM-S928': 'Galaxy S24 Ultra',
                        'SM-G781': 'Galaxy S20 FE',
                        'SM-G991': 'Galaxy S21',
                        'SM-G996': 'Galaxy S21+',
                        'SM-G998': 'Galaxy S21 Ultra'
                    };

                    for (const [code, model] of Object.entries(samsungModels)) {
                        if (str.includes(code)) {
                            return model;
                        }
                    }
                }
                return str;
            },
            'Xiaomi': (str) => {
                // Xiaomi设备名称清理
                return str.replace(/^(Xiaomi\s+)?/, 'Xiaomi ');
            },
            'OnePlus': (str) => {
                return str.replace(/^(OnePlus\s+)?/, 'OnePlus ');
            },
            'Google': (str) => {
                return str.replace(/^(Google\s+)?/, 'Google ');
            }
        };

        const formatter = brandFormatters[brand];
        return formatter ? formatter(deviceString) : deviceString;
    }

    /**
     * 检测Android处理器
     * @param {string} userAgent - User-Agent字符串
     * @param {Object} deviceInfo - 设备信息对象
     */
    detectAndroidProcessor(userAgent, deviceInfo) {
        const processorPatterns = [
            { pattern: /Snapdragon\s*(\d+)/i, format: (match) => `Snapdragon ${match[1]}` },
            { pattern: /Dimensity\s*(\d+)/i, format: (match) => `Dimensity ${match[1]}` },
            { pattern: /Exynos\s*(\d+)/i, format: (match) => `Exynos ${match[1]}` },
            { pattern: /Kirin\s*(\d+)/i, format: (match) => `Kirin ${match[1]}` },
            { pattern: /Unisoc\s*(\w+)/i, format: (match) => `Unisoc ${match[1]}` },
            { pattern: /MediaTek/i, format: () => 'MediaTek' }
        ];

        for (const { pattern, format } of processorPatterns) {
            const match = userAgent.match(pattern);
            if (match) {
                deviceInfo.processor = format(match);
                break;
            }
        }

        // 基于设备品牌推测处理器（当UA中没有明确信息时）
        if (deviceInfo.processor === 'unknown' && deviceInfo.deviceBrand !== 'unknown') {
            const brandProcessors = {
                'Samsung': 'Exynos/Snapdragon',
                'Xiaomi': 'Snapdragon/Dimensity',
                'OnePlus': 'Snapdragon',
                'Google': 'Google Tensor',
                'Huawei': 'Kirin',
                'Honor': 'Snapdragon/Kirin'
            };

            if (brandProcessors[deviceInfo.deviceBrand]) {
                deviceInfo.processor = brandProcessors[deviceInfo.deviceBrand];
            }
        }
    }

    /**
     * 检测浏览器信息
     * @param {string} userAgent - User-Agent字符串
     * @param {Object} deviceInfo - 设备信息对象
     */
    detectBrowser(userAgent, deviceInfo) {
        // Safari检测
        if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
            deviceInfo.browserName = 'Safari';
            const safariMatch = userAgent.match(/Version\/(\d+\.\d+)/i);
            if (safariMatch) {
                deviceInfo.browserVersion = safariMatch[1];
            }
        }
        // Chrome检测
        else if (userAgent.includes('Chrome')) {
            deviceInfo.browserName = 'Chrome';
            const chromeMatch = userAgent.match(/Chrome\/(\d+\.\d+)/i);
            if (chromeMatch) {
                deviceInfo.browserVersion = chromeMatch[1];
            }
        }
        // Firefox检测
        else if (userAgent.includes('Firefox')) {
            deviceInfo.browserName = 'Firefox';
            const firefoxMatch = userAgent.match(/Firefox\/(\d+\.\d+)/i);
            if (firefoxMatch) {
                deviceInfo.browserVersion = firefoxMatch[1];
            }
        }
        // Edge检测
        else if (userAgent.includes('Edg')) {
            deviceInfo.browserName = 'Edge';
            const edgeMatch = userAgent.match(/Edg\/(\d+\.\d+)/i);
            if (edgeMatch) {
                deviceInfo.browserVersion = edgeMatch[1];
            }
        }
    }
    
    /**
     * 计算设备信息置信度
     * @param {Object} deviceInfo - 设备信息
     * @param {string} userAgent - User-Agent字符串
     * @returns {number} 置信度分数 (0-100)
     */
    calculateConfidence(deviceInfo, userAgent) {
        let confidence = 0;
        
        // 基础分数
        if (deviceInfo.deviceType !== 'unknown') confidence += 20;
        if (deviceInfo.deviceBrand !== 'unknown') confidence += 15;
        if (deviceInfo.deviceModel !== 'unknown') confidence += 15;
        if (deviceInfo.osName !== 'unknown') confidence += 15;
        if (deviceInfo.osVersion !== 'unknown') confidence += 10;
        if (deviceInfo.browserName !== 'unknown') confidence += 10;
        if (deviceInfo.browserVersion !== 'unknown') confidence += 5;
        if (deviceInfo.processor !== 'unknown') confidence += 10;
        
        // User-Agent完整性检查
        if (userAgent.length > 50) confidence += 5;
        if (userAgent.includes('Mobile') || userAgent.includes('Desktop')) confidence += 5;
        
        return Math.min(confidence, 100);
    }
    
    /**
     * 格式化设备显示信息
     * @param {Object} deviceInfo - 设备信息
     * @param {string} userAgent - User-Agent字符串
     * @param {string} deviceFingerprint - 设备指纹（可选，不使用）
     * @returns {string} 格式化的设备信息
     */
    formatDeviceDisplay(deviceInfo, userAgent, deviceFingerprint = null) {
        // 最近访问记录专用的简化设备信息显示逻辑：
        // 显示格式：设备品牌+型号+处理器信息（简化版）
        
        let displayInfo = '';
        
        // 第一优先级：完整的设备型号
        if (deviceInfo.deviceModel !== 'unknown' && deviceInfo.deviceModel !== '未知设备') {
            // 检查是否已经是完整的型号信息（如"iPhone 13"、"Samsung Galaxy S21"等）
            if (deviceInfo.deviceModel.includes('iPhone') || 
                deviceInfo.deviceModel.includes('iPad') ||
                deviceInfo.deviceModel.includes('Galaxy') ||
                deviceInfo.deviceModel.includes('Pixel') ||
                deviceInfo.deviceModel.includes('OnePlus') ||
                deviceInfo.deviceModel.includes('Xiaomi') ||
                deviceInfo.deviceModel.includes('Huawei') ||
                deviceInfo.deviceModel.includes('Mac') ||
                deviceInfo.deviceModel.includes('Windows') ||
                deviceInfo.deviceModel.includes('Linux')) {
                displayInfo = deviceInfo.deviceModel;
            } else {
                // 如果型号信息不完整，尝试组合品牌和型号
                if (deviceInfo.deviceBrand !== 'unknown' && deviceInfo.deviceBrand !== '未知设备') {
                    displayInfo = `${deviceInfo.deviceBrand} ${deviceInfo.deviceModel}`;
                } else {
                    displayInfo = deviceInfo.deviceModel;
                }
            }
        }
        // 第二优先级：设备品牌
        else if (deviceInfo.deviceBrand !== 'unknown' && deviceInfo.deviceBrand !== '未知设备') {
            // 根据设备类型补充品牌信息
            if (deviceInfo.deviceType !== 'unknown' && deviceInfo.deviceType !== '未知设备') {
                if (deviceInfo.deviceType === 'mobile') {
                    displayInfo = `${deviceInfo.deviceBrand}手机`;
                } else if (deviceInfo.deviceType === 'tablet') {
                    displayInfo = `${deviceInfo.deviceBrand}平板`;
                } else if (deviceInfo.deviceType === 'desktop') {
                    displayInfo = `${deviceInfo.deviceBrand}电脑`;
                } else {
                    displayInfo = `${deviceInfo.deviceBrand}设备`;
                }
            } else {
                displayInfo = deviceInfo.deviceBrand;
            }
        }
        // 第三优先级：设备类型
        else if (deviceInfo.deviceType !== 'unknown' && deviceInfo.deviceType !== '未知设备') {
            if (deviceInfo.deviceType === 'mobile') {
                displayInfo = '移动设备';
            } else if (deviceInfo.deviceType === 'tablet') {
                displayInfo = '平板设备';
            } else if (deviceInfo.deviceType === 'desktop') {
                displayInfo = '桌面设备';
            } else {
                displayInfo = deviceInfo.deviceType;
            }
        }
        // 最后的fallback
        else {
            displayInfo = '未知设备';
        }
        
        // 添加处理器信息（如果有的话）
        if (deviceInfo.processor !== 'unknown' && deviceInfo.processor !== '未知设备') {
            // 只对移动设备和Mac显示处理器信息，因为这些比较有意义
            if (displayInfo.includes('iPhone') || displayInfo.includes('iPad') || 
                displayInfo.includes('Mac') || displayInfo.includes('Apple')) {
                displayInfo += ` (${deviceInfo.processor})`;
            }
        }
        
        return displayInfo;
    }
    
    /**
     * 访客详情专用的完整设备信息显示方法
     * 显示格式：设备品牌+型号+处理器信息 + 完整User-Agent
     * @param {Object} deviceInfo - 设备信息对象
     * @param {string} userAgent - User-Agent字符串
     * @param {Object} deviceFingerprint - 设备指纹信息（可选）
     * @returns {string} 格式化后的完整设备信息
     */
    formatDeviceDisplayDetailed(deviceInfo, userAgent, deviceFingerprint = null) {
        // 先获取基础的设备信息（使用简化格式）
        let displayInfo = this.formatDeviceDisplay(deviceInfo, userAgent, deviceFingerprint);
        
        // 添加完整的User-Agent信息（访客详情专用）
        if (userAgent && userAgent.trim()) {
            displayInfo += `  ${userAgent}`;
        }
        
        return displayInfo;
    }
    
    /**
     * 生成设备指纹报告
     * @param {Object} fingerprintResult - 指纹生成结果
     * @returns {string} 格式化报告
     */
    generateReport(fingerprintResult) {
        const { deviceInfo, confidence } = fingerprintResult;
        
        return [
            '=== 设备指纹检测报告 ===',
            `设备类型: ${deviceInfo.deviceType}`,
            `设备品牌: ${deviceInfo.deviceBrand}`,
            `设备型号: ${deviceInfo.deviceModel}`,
            `处理器: ${deviceInfo.processor}`,
            `操作系统: ${deviceInfo.osName} ${deviceInfo.osVersion}`,
            `浏览器: ${deviceInfo.browserName} ${deviceInfo.browserVersion}`,
            `置信度: ${confidence}%`,
            `检测时间: ${fingerprintResult.timestamp}`,
            '========================'
        ].join('\n');
    }
}

module.exports = DeviceDetector;