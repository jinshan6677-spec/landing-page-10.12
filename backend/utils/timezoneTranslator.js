/**
 * 时区翻译工具
 * 将时区信息翻译成中文显示，格式如：越南时间(UTC+7)
 */

class TimezoneTranslator {
  constructor() {
    // 时区到中文名称的映射
    this.timezoneMap = {
      // 亚洲时区
      'Asia/Shanghai': '中国标准时间(UTC+8)',
      'Asia/Beijing': '中国标准时间(UTC+8)',
      'Asia/Chongqing': '中国标准时间(UTC+8)',
      'Asia/Urumqi': '中国标准时间(UTC+8)',
      'Asia/Hong_Kong': '香港时间(UTC+8)',
      'Asia/Macau': '澳门时间(UTC+8)',
      'Asia/Taipei': '台北时间(UTC+8)',
      'Asia/Tokyo': '日本标准时间(UTC+9)',
      'Asia/Seoul': '韩国标准时间(UTC+9)',
      'Asia/Pyongyang': '朝鲜标准时间(UTC+9)',
      'Asia/Singapore': '新加坡时间(UTC+8)',
      'Asia/Kuala_Lumpur': '马来西亚时间(UTC+8)',
      'Asia/Bangkok': '泰国时间(UTC+7)',
      'Asia/Ho_Chi_Minh': '越南时间(UTC+7)',
      'Asia/Jakarta': '印尼西部时间(UTC+7)',
      'Asia/Manila': '菲律宾时间(UTC+8)',
      'Asia/Yangon': '缅甸时间(UTC+6:30)',
      'Asia/Dhaka': '孟加拉国时间(UTC+6)',
      'Asia/Kolkata': '印度标准时间(UTC+5:30)',
      'Asia/Kathmandu': '尼泊尔时间(UTC+5:45)',
      'Asia/Karachi': '巴基斯坦时间(UTC+5)',
      'Asia/Tashkent': '乌兹别克斯坦时间(UTC+5)',
      'Asia/Almaty': '哈萨克斯坦时间(UTC+6)',
      'Asia/Baku': '阿塞拜疆时间(UTC+4)',
      'Asia/Tbilisi': '格鲁吉亚时间(UTC+4)',
      'Asia/Yerevan': '亚美尼亚时间(UTC+4)',
      'Asia/Tehran': '伊朗标准时间(UTC+3:30)',
      'Asia/Dubai': '阿联酋时间(UTC+4)',
      'Asia/Riyadh': '沙特阿拉伯时间(UTC+3)',
      'Asia/Kuwait': '科威特时间(UTC+3)',
      'Asia/Qatar': '卡塔尔时间(UTC+3)',
      'Asia/Bahrain': '巴林时间(UTC+3)',
      'Asia/Baghdad': '伊拉克时间(UTC+3)',
      'Asia/Jerusalem': '以色列时间(UTC+2)',
      'Asia/Damascus': '叙利亚时间(UTC+2)',
      'Asia/Beirut': '黎巴嫩时间(UTC+2)',
      'Asia/Amman': '约旦时间(UTC+2)',

      // 欧洲时区
      'Europe/London': '英国时间(UTC+0)',
      'Europe/Dublin': '爱尔兰时间(UTC+0)',
      'Europe/Paris': '法国时间(UTC+1)',
      'Europe/Berlin': '德国时间(UTC+1)',
      'Europe/Rome': '意大利时间(UTC+1)',
      'Europe/Madrid': '西班牙时间(UTC+1)',
      'Europe/Amsterdam': '荷兰时间(UTC+1)',
      'Europe/Brussels': '比利时时间(UTC+1)',
      'Europe/Vienna': '奥地利时间(UTC+1)',
      'Europe/Zurich': '瑞士时间(UTC+1)',
      'Europe/Prague': '捷克时间(UTC+1)',
      'Europe/Warsaw': '波兰时间(UTC+1)',
      'Europe/Budapest': '匈牙利时间(UTC+1)',
      'Europe/Stockholm': '瑞典时间(UTC+1)',
      'Europe/Oslo': '挪威时间(UTC+1)',
      'Europe/Copenhagen': '丹麦时间(UTC+1)',
      'Europe/Helsinki': '芬兰时间(UTC+2)',
      'Europe/Athens': '希腊时间(UTC+2)',
      'Europe/Istanbul': '土耳其时间(UTC+3)',
      'Europe/Moscow': '莫斯科时间(UTC+3)',
      'Europe/Kiev': '乌克兰时间(UTC+2)',
      'Europe/Bucharest': '罗马尼亚时间(UTC+2)',
      'Europe/Sofia': '保加利亚时间(UTC+2)',
      'Europe/Belgrade': '塞尔维亚时间(UTC+1)',
      'Europe/Zagreb': '克罗地亚时间(UTC+1)',
      'Europe/Ljubljana': '斯洛文尼亚时间(UTC+1)',
      'Europe/Sarajevo': '波黑时间(UTC+1)',
      'Europe/Skopje': '北马其顿时间(UTC+1)',
      'Europe/Podgorica': '黑山时间(UTC+1)',
      'Europe/Tirana': '阿尔巴尼亚时间(UTC+1)',

      // 北美时区
      'America/New_York': '美国东部时间(UTC-5)',
      'America/Chicago': '美国中部时间(UTC-6)',
      'America/Denver': '美国山地时间(UTC-7)',
      'America/Los_Angeles': '美国太平洋时间(UTC-8)',
      'America/Anchorage': '阿拉斯加时间(UTC-9)',
      'Pacific/Honolulu': '夏威夷时间(UTC-10)',
      'America/Toronto': '加拿大东部时间(UTC-5)',
      'America/Vancouver': '加拿大太平洋时间(UTC-8)',
      'America/Mexico_City': '墨西哥时间(UTC-6)',

      // 南美时区
      'America/Sao_Paulo': '巴西时间(UTC-3)',
      'America/Argentina/Buenos_Aires': '阿根廷时间(UTC-3)',
      'America/Santiago': '智利时间(UTC-4)',
      'America/Lima': '秘鲁时间(UTC-5)',
      'America/Bogota': '哥伦比亚时间(UTC-5)',
      'America/Caracas': '委内瑞拉时间(UTC-4)',

      // 大洋洲时区
      'Australia/Sydney': '澳大利亚东部时间(UTC+10)',
      'Australia/Melbourne': '澳大利亚东部时间(UTC+10)',
      'Australia/Brisbane': '澳大利亚东部时间(UTC+10)',
      'Australia/Perth': '澳大利亚西部时间(UTC+8)',
      'Australia/Adelaide': '澳大利亚中部时间(UTC+9:30)',
      'Australia/Darwin': '澳大利亚中部时间(UTC+9:30)',
      'Pacific/Auckland': '新西兰时间(UTC+12)',
      'Pacific/Fiji': '斐济时间(UTC+12)',

      // 非洲时区
      'Africa/Cairo': '埃及时间(UTC+2)',
      'Africa/Johannesburg': '南非时间(UTC+2)',
      'Africa/Lagos': '尼日利亚时间(UTC+1)',
      'Africa/Nairobi': '肯尼亚时间(UTC+3)',
      'Africa/Casablanca': '摩洛哥时间(UTC+0)',
      'Africa/Algiers': '阿尔及利亚时间(UTC+1)',
      'Africa/Tunis': '突尼斯时间(UTC+1)',

      // UTC标准时区
      'UTC': '协调世界时(UTC+0)',
      'GMT': '格林威治标准时间(UTC+0)'
    };

    // UTC偏移量到中文描述的映射
    this.utcOffsetMap = {
      '-12': '国际日期变更线西(UTC-12)',
      '-11': '萨摩亚标准时间(UTC-11)',
      '-10': '夏威夷标准时间(UTC-10)',
      '-9': '阿拉斯加标准时间(UTC-9)',
      '-8': '太平洋标准时间(UTC-8)',
      '-7': '山地标准时间(UTC-7)',
      '-6': '中部标准时间(UTC-6)',
      '-5': '东部标准时间(UTC-5)',
      '-4': '大西洋标准时间(UTC-4)',
      '-3': '巴西标准时间(UTC-3)',
      '-2': '中大西洋时间(UTC-2)',
      '-1': '亚速尔群岛时间(UTC-1)',
      '0': '格林威治标准时间(UTC+0)',
      '+1': '中欧时间(UTC+1)',
      '+2': '东欧时间(UTC+2)',
      '+3': '莫斯科时间(UTC+3)',
      '+3.5': '伊朗标准时间(UTC+3:30)',
      '+4': '海湾标准时间(UTC+4)',
      '+4.5': '阿富汗时间(UTC+4:30)',
      '+5': '巴基斯坦标准时间(UTC+5)',
      '+5.5': '印度标准时间(UTC+5:30)',
      '+5.75': '尼泊尔时间(UTC+5:45)',
      '+6': '孟加拉国标准时间(UTC+6)',
      '+6.5': '缅甸时间(UTC+6:30)',
      '+7': '印支时间(UTC+7)',
      '+8': '中国标准时间(UTC+8)',
      '+9': '日本标准时间(UTC+9)',
      '+9.5': '澳大利亚中部时间(UTC+9:30)',
      '+10': '澳大利亚东部时间(UTC+10)',
      '+11': '所罗门群岛时间(UTC+11)',
      '+12': '新西兰标准时间(UTC+12)'
    };
  }

  /**
   * HTML解码函数
   * @param {string} str - 需要解码的字符串
   * @returns {string} 解码后的字符串
   */
  decodeHtmlEntities(str) {
    if (!str) return str;
    
    const htmlEntities = {
      '&#x2F;': '/',
      '&#47;': '/',
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#39;': "'",
      '&#x27;': "'",
      '&#x60;': '`'
    };
    
    return str.replace(/&#?\w+;/g, (entity) => {
      return htmlEntities[entity] || entity;
    });
  }

  /**
   * 翻译时区为中文
   * @param {string} timezone - 时区字符串
   * @returns {string} 中文时区名称
   */
  translateTimezone(timezone) {
    if (!timezone) {
      return '未知时区';
    }

    // 先进行HTML解码，然后去除空格
    const normalizedTimezone = this.decodeHtmlEntities(timezone).trim();

    // 直接匹配时区名称
    if (this.timezoneMap[normalizedTimezone]) {
      return this.timezoneMap[normalizedTimezone];
    }

    // 尝试解析UTC偏移量格式
    const utcMatch = normalizedTimezone.match(/UTC([+-]?\d+(?:\.\d+)?)/i);
    if (utcMatch) {
      const offset = utcMatch[1];
      if (this.utcOffsetMap[offset]) {
        return this.utcOffsetMap[offset];
      }
      return `UTC偏移时间(UTC${offset})`;
    }

    // 尝试解析GMT偏移量格式
    const gmtMatch = normalizedTimezone.match(/GMT([+-]?\d+(?:\.\d+)?)/i);
    if (gmtMatch) {
      const offset = gmtMatch[1];
      if (this.utcOffsetMap[offset]) {
        return this.utcOffsetMap[offset];
      }
      return `GMT偏移时间(GMT${offset})`;
    }

    // 尝试解析数字偏移量格式
    const offsetMatch = normalizedTimezone.match(/^([+-]?\d+(?:\.\d+)?)$/);
    if (offsetMatch) {
      const offset = offsetMatch[1];
      if (this.utcOffsetMap[offset]) {
        return this.utcOffsetMap[offset];
      }
      return `时区偏移(UTC${offset >= 0 ? '+' : ''}${offset})`;
    }

    // 特殊处理一些常见格式
    if (normalizedTimezone.toLowerCase().includes('china') || 
        normalizedTimezone.toLowerCase().includes('beijing') ||
        normalizedTimezone.toLowerCase().includes('shanghai')) {
      return '中国标准时间(UTC+8)';
    }

    if (normalizedTimezone.toLowerCase().includes('japan') ||
        normalizedTimezone.toLowerCase().includes('tokyo')) {
      return '日本标准时间(UTC+9)';
    }

    if (normalizedTimezone.toLowerCase().includes('korea') ||
        normalizedTimezone.toLowerCase().includes('seoul')) {
      return '韩国标准时间(UTC+9)';
    }

    // 如果都不匹配，返回原始时区信息
    return `未知时区 (${timezone})`;
  }

  /**
   * 根据UTC偏移量获取时区描述
   * @param {number} offsetMinutes - UTC偏移分钟数
   * @returns {string} 中文时区描述
   */
  getTimezoneByOffset(offsetMinutes) {
    if (typeof offsetMinutes !== 'number') {
      return '未知时区';
    }

    const offsetHours = offsetMinutes / 60;
    const offsetString = offsetHours >= 0 ? `+${offsetHours}` : `${offsetHours}`;
    
    if (this.utcOffsetMap[offsetString]) {
      return this.utcOffsetMap[offsetString];
    }

    // 处理半小时和15分钟偏移
    if (offsetMinutes % 60 === 30) {
      const hours = Math.floor(Math.abs(offsetHours));
      const sign = offsetHours >= 0 ? '+' : '-';
      return `时区偏移(UTC${sign}${hours}:30)`;
    }

    if (offsetMinutes % 60 === 45) {
      const hours = Math.floor(Math.abs(offsetHours));
      const sign = offsetHours >= 0 ? '+' : '-';
      return `时区偏移(UTC${sign}${hours}:45)`;
    }

    return `时区偏移(UTC${offsetString})`;
  }

  /**
   * 获取所有支持的时区列表
   * @returns {Object} 时区到中文名称的映射
   */
  getAllTimezones() {
    return { ...this.timezoneMap };
  }
}

module.exports = TimezoneTranslator;