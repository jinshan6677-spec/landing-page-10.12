/**
 * 语言翻译工具
 * 将浏览器语言代码翻译成中文显示
 */

class LanguageTranslator {
  constructor() {
    // 语言代码到中文的映射
    this.languageMap = {
      // 主要语言
      'zh': '中文',
      'zh-CN': '中文（简体）',
      'zh-TW': '中文（繁体）',
      'zh-HK': '中文（香港）',
      'en': '英语',
      'en-US': '英语（美国）',
      'en-GB': '英语（英国）',
      'en-AU': '英语（澳大利亚）',
      'en-CA': '英语（加拿大）',
      'ja': '日语',
      'ko': '韩语',
      'fr': '法语',
      'fr-FR': '法语（法国）',
      'fr-CA': '法语（加拿大）',
      'de': '德语',
      'de-DE': '德语（德国）',
      'es': '西班牙语',
      'es-ES': '西班牙语（西班牙）',
      'es-MX': '西班牙语（墨西哥）',
      'pt': '葡萄牙语',
      'pt-BR': '葡萄牙语（巴西）',
      'pt-PT': '葡萄牙语（葡萄牙）',
      'ru': '俄语',
      'it': '意大利语',
      'nl': '荷兰语',
      'sv': '瑞典语',
      'no': '挪威语',
      'da': '丹麦语',
      'fi': '芬兰语',
      'pl': '波兰语',
      'tr': '土耳其语',
      'ar': '阿拉伯语',
      'he': '希伯来语',
      'hi': '印地语',
      'th': '泰语',
      'vi': '越南语',
      'id': '印尼语',
      'ms': '马来语',
      'tl': '菲律宾语',
      'cs': '捷克语',
      'sk': '斯洛伐克语',
      'hu': '匈牙利语',
      'ro': '罗马尼亚语',
      'bg': '保加利亚语',
      'hr': '克罗地亚语',
      'sr': '塞尔维亚语',
      'sl': '斯洛文尼亚语',
      'et': '爱沙尼亚语',
      'lv': '拉脱维亚语',
      'lt': '立陶宛语',
      'uk': '乌克兰语',
      'be': '白俄罗斯语',
      'mk': '马其顿语',
      'sq': '阿尔巴尼亚语',
      'mt': '马耳他语',
      'is': '冰岛语',
      'ga': '爱尔兰语',
      'cy': '威尔士语',
      'eu': '巴斯克语',
      'ca': '加泰罗尼亚语',
      'gl': '加利西亚语',
      'af': '南非荷兰语',
      'sw': '斯瓦希里语',
      'am': '阿姆哈拉语',
      'bn': '孟加拉语',
      'gu': '古吉拉特语',
      'kn': '卡纳达语',
      'ml': '马拉雅拉姆语',
      'mr': '马拉地语',
      'ne': '尼泊尔语',
      'or': '奥里亚语',
      'pa': '旁遮普语',
      'si': '僧伽罗语',
      'ta': '泰米尔语',
      'te': '泰卢固语',
      'ur': '乌尔都语',
      'fa': '波斯语',
      'ps': '普什图语',
      'ku': '库尔德语',
      'az': '阿塞拜疆语',
      'ka': '格鲁吉亚语',
      'hy': '亚美尼亚语',
      'kk': '哈萨克语',
      'ky': '吉尔吉斯语',
      'mn': '蒙古语',
      'my': '缅甸语',
      'km': '高棉语',
      'lo': '老挝语',
      'si': '僧伽罗语',
      'dv': '迪维希语'
    };
  }

  /**
   * 翻译语言代码为中文
   * @param {string} languageCode - 浏览器语言代码
   * @returns {string} 中文语言名称
   */
  translateLanguage(languageCode) {
    if (!languageCode) {
      return '未知语言';
    }

    // 标准化语言代码
    const normalizedCode = languageCode.toLowerCase().trim();
    
    // 直接匹配
    if (this.languageMap[normalizedCode]) {
      return this.languageMap[normalizedCode];
    }

    // 尝试匹配主语言代码（去掉地区后缀）
    const mainLanguage = normalizedCode.split('-')[0];
    if (this.languageMap[mainLanguage]) {
      return this.languageMap[mainLanguage];
    }

    // 尝试匹配下划线分隔的格式
    const underscoreFormat = normalizedCode.replace('_', '-');
    if (this.languageMap[underscoreFormat]) {
      return this.languageMap[underscoreFormat];
    }

    // 特殊处理一些常见格式
    if (normalizedCode.includes('zh')) {
      if (normalizedCode.includes('tw') || normalizedCode.includes('hk') || normalizedCode.includes('mo')) {
        return '中文（繁体）';
      }
      return '中文（简体）';
    }

    if (normalizedCode.includes('en')) {
      return '英语';
    }

    // 如果都不匹配，返回原始代码
    return `未知语言 (${languageCode})`;
  }

  /**
   * 获取所有支持的语言列表
   * @returns {Object} 语言代码到中文名称的映射
   */
  getAllLanguages() {
    return { ...this.languageMap };
  }
}

module.exports = LanguageTranslator;