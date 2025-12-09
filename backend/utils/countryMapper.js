/**
 * 国家名称中英文映射工具类
 * 用于将英文国家名称转换为中文显示
 */
class CountryMapper {
    constructor() {
        // 国家名称中英文映射表
        this.countryMap = {
            // 主要国家和地区
            'China': '中国',
            'United States': '美国',
            'Japan': '日本',
            'South Korea': '韩国',
            'Germany': '德国',
            'France': '法国',
            'United Kingdom': '英国',
            'Italy': '意大利',
            'Spain': '西班牙',
            'Canada': '加拿大',
            'Australia': '澳大利亚',
            'Brazil': '巴西',
            'India': '印度',
            'Russia': '俄罗斯',
            'Mexico': '墨西哥',
            'Netherlands': '荷兰',
            'Switzerland': '瑞士',
            'Sweden': '瑞典',
            'Norway': '挪威',
            'Denmark': '丹麦',
            'Finland': '芬兰',
            'Belgium': '比利时',
            'Austria': '奥地利',
            'Poland': '波兰',
            'Turkey': '土耳其',
            'Thailand': '泰国',
            'Singapore': '新加坡',
            'Malaysia': '马来西亚',
            'Indonesia': '印度尼西亚',
            'Philippines': '菲律宾',
            'Vietnam': '越南',
            'Taiwan': '台湾',
            'Hong Kong': '香港',
            'Macao': '澳门',
            
            // 亚洲其他国家
            'Afghanistan': '阿富汗',
            'Bangladesh': '孟加拉国',
            'Bhutan': '不丹',
            'Brunei': '文莱',
            'Cambodia': '柬埔寨',
            'East Timor': '东帝汶',
            'Georgia': '格鲁吉亚',
            'Iran': '伊朗',
            'Iraq': '伊拉克',
            'Israel': '以色列',
            'Jordan': '约旦',
            'Kazakhstan': '哈萨克斯坦',
            'Kuwait': '科威特',
            'Kyrgyzstan': '吉尔吉斯斯坦',
            'Laos': '老挝',
            'Lebanon': '黎巴嫩',
            'Maldives': '马尔代夫',
            'Mongolia': '蒙古',
            'Myanmar': '缅甸',
            'Nepal': '尼泊尔',
            'North Korea': '朝鲜',
            'Oman': '阿曼',
            'Pakistan': '巴基斯坦',
            'Qatar': '卡塔尔',
            'Saudi Arabia': '沙特阿拉伯',
            'Sri Lanka': '斯里兰卡',
            'Syria': '叙利亚',
            'Tajikistan': '塔吉克斯坦',
            'Turkmenistan': '土库曼斯坦',
            'United Arab Emirates': '阿联酋',
            'Uzbekistan': '乌兹别克斯坦',
            'Yemen': '也门',
            
            // 欧洲其他国家
            'Albania': '阿尔巴尼亚',
            'Andorra': '安道尔',
            'Armenia': '亚美尼亚',
            'Azerbaijan': '阿塞拜疆',
            'Belarus': '白俄罗斯',
            'Bosnia and Herzegovina': '波黑',
            'Bulgaria': '保加利亚',
            'Croatia': '克罗地亚',
            'Cyprus': '塞浦路斯',
            'Czech Republic': '捷克',
            'Estonia': '爱沙尼亚',
            'Greece': '希腊',
            'Hungary': '匈牙利',
            'Iceland': '冰岛',
            'Ireland': '爱尔兰',
            'Latvia': '拉脱维亚',
            'Liechtenstein': '列支敦士登',
            'Lithuania': '立陶宛',
            'Luxembourg': '卢森堡',
            'Malta': '马耳他',
            'Moldova': '摩尔多瓦',
            'Monaco': '摩纳哥',
            'Montenegro': '黑山',
            'North Macedonia': '北马其顿',
            'Portugal': '葡萄牙',
            'Romania': '罗马尼亚',
            'San Marino': '圣马力诺',
            'Serbia': '塞尔维亚',
            'Slovakia': '斯洛伐克',
            'Slovenia': '斯洛文尼亚',
            'Ukraine': '乌克兰',
            'Vatican City': '梵蒂冈',
            
            // 非洲国家
            'Algeria': '阿尔及利亚',
            'Angola': '安哥拉',
            'Benin': '贝宁',
            'Botswana': '博茨瓦纳',
            'Burkina Faso': '布基纳法索',
            'Burundi': '布隆迪',
            'Cameroon': '喀麦隆',
            'Cape Verde': '佛得角',
            'Central African Republic': '中非共和国',
            'Chad': '乍得',
            'Comoros': '科摩罗',
            'Democratic Republic of the Congo': '刚果民主共和国',
            'Republic of the Congo': '刚果共和国',
            'Djibouti': '吉布提',
            'Egypt': '埃及',
            'Equatorial Guinea': '赤道几内亚',
            'Eritrea': '厄立特里亚',
            'Eswatini': '斯威士兰',
            'Ethiopia': '埃塞俄比亚',
            'Gabon': '加蓬',
            'Gambia': '冈比亚',
            'Ghana': '加纳',
            'Guinea': '几内亚',
            'Guinea-Bissau': '几内亚比绍',
            'Ivory Coast': '科特迪瓦',
            'Kenya': '肯尼亚',
            'Lesotho': '莱索托',
            'Liberia': '利比里亚',
            'Libya': '利比亚',
            'Madagascar': '马达加斯加',
            'Malawi': '马拉维',
            'Mali': '马里',
            'Mauritania': '毛里塔尼亚',
            'Mauritius': '毛里求斯',
            'Morocco': '摩洛哥',
            'Mozambique': '莫桑比克',
            'Namibia': '纳米比亚',
            'Niger': '尼日尔',
            'Nigeria': '尼日利亚',
            'Rwanda': '卢旺达',
            'Sao Tome and Principe': '圣多美和普林西比',
            'Senegal': '塞内加尔',
            'Seychelles': '塞舌尔',
            'Sierra Leone': '塞拉利昂',
            'Somalia': '索马里',
            'South Africa': '南非',
            'South Sudan': '南苏丹',
            'Sudan': '苏丹',
            'Tanzania': '坦桑尼亚',
            'Togo': '多哥',
            'Tunisia': '突尼斯',
            'Uganda': '乌干达',
            'Zambia': '赞比亚',
            'Zimbabwe': '津巴布韦',
            
            // 美洲国家
            'Argentina': '阿根廷',
            'Bahamas': '巴哈马',
            'Barbados': '巴巴多斯',
            'Belize': '伯利兹',
            'Bolivia': '玻利维亚',
            'Chile': '智利',
            'Colombia': '哥伦比亚',
            'Costa Rica': '哥斯达黎加',
            'Cuba': '古巴',
            'Dominica': '多米尼克',
            'Dominican Republic': '多米尼加共和国',
            'Ecuador': '厄瓜多尔',
            'El Salvador': '萨尔瓦多',
            'Grenada': '格林纳达',
            'Guatemala': '危地马拉',
            'Guyana': '圭亚那',
            'Haiti': '海地',
            'Honduras': '洪都拉斯',
            'Jamaica': '牙买加',
            'Nicaragua': '尼加拉瓜',
            'Panama': '巴拿马',
            'Paraguay': '巴拉圭',
            'Peru': '秘鲁',
            'Saint Kitts and Nevis': '圣基茨和尼维斯',
            'Saint Lucia': '圣卢西亚',
            'Saint Vincent and the Grenadines': '圣文森特和格林纳丁斯',
            'Suriname': '苏里南',
            'Trinidad and Tobago': '特立尼达和多巴哥',
            'Uruguay': '乌拉圭',
            'Venezuela': '委内瑞拉',
            
            // 大洋洲国家
            'Fiji': '斐济',
            'Kiribati': '基里巴斯',
            'Marshall Islands': '马绍尔群岛',
            'Micronesia': '密克罗尼西亚',
            'Nauru': '瑙鲁',
            'New Zealand': '新西兰',
            'Palau': '帕劳',
            'Papua New Guinea': '巴布亚新几内亚',
            'Samoa': '萨摩亚',
            'Solomon Islands': '所罗门群岛',
            'Tonga': '汤加',
            'Tuvalu': '图瓦卢',
            'Vanuatu': '瓦努阿图'
        };
        
        // 国家代码映射（ISO 3166-1 alpha-2）
        this.countryCodeMap = {
            'AD': '安道尔', 'AE': '阿联酋', 'AF': '阿富汗', 'AG': '安提瓜和巴布达',
            'AI': '安圭拉', 'AL': '阿尔巴尼亚', 'AM': '亚美尼亚', 'AO': '安哥拉',
            'AQ': '南极洲', 'AR': '阿根廷', 'AS': '美属萨摩亚', 'AT': '奥地利',
            'AU': '澳大利亚', 'AW': '阿鲁巴', 'AX': '奥兰群岛', 'AZ': '阿塞拜疆',
            'BA': '波黑', 'BB': '巴巴多斯', 'BD': '孟加拉国', 'BE': '比利时',
            'BF': '布基纳法索', 'BG': '保加利亚', 'BH': '巴林', 'BI': '布隆迪',
            'BJ': '贝宁', 'BL': '圣巴泰勒米', 'BM': '百慕大', 'BN': '文莱',
            'BO': '玻利维亚', 'BQ': '荷兰加勒比区', 'BR': '巴西', 'BS': '巴哈马',
            'BT': '不丹', 'BV': '布韦岛', 'BW': '博茨瓦纳', 'BY': '白俄罗斯',
            'BZ': '伯利兹', 'CA': '加拿大', 'CC': '科科斯群岛', 'CD': '刚果民主共和国',
            'CF': '中非共和国', 'CG': '刚果共和国', 'CH': '瑞士', 'CI': '科特迪瓦',
            'CK': '库克群岛', 'CL': '智利', 'CM': '喀麦隆', 'CN': '中国',
            'CO': '哥伦比亚', 'CR': '哥斯达黎加', 'CU': '古巴', 'CV': '佛得角',
            'CW': '库拉索', 'CX': '圣诞岛', 'CY': '塞浦路斯', 'CZ': '捷克',
            'DE': '德国', 'DJ': '吉布提', 'DK': '丹麦', 'DM': '多米尼克',
            'DO': '多米尼加共和国', 'DZ': '阿尔及利亚', 'EC': '厄瓜多尔', 'EE': '爱沙尼亚',
            'EG': '埃及', 'EH': '西撒哈拉', 'ER': '厄立特里亚', 'ES': '西班牙',
            'ET': '埃塞俄比亚', 'FI': '芬兰', 'FJ': '斐济', 'FK': '福克兰群岛',
            'FM': '密克罗尼西亚', 'FO': '法罗群岛', 'FR': '法国', 'GA': '加蓬',
            'GB': '英国', 'GD': '格林纳达', 'GE': '格鲁吉亚', 'GF': '法属圭亚那',
            'GG': '根西岛', 'GH': '加纳', 'GI': '直布罗陀', 'GL': '格陵兰',
            'GM': '冈比亚', 'GN': '几内亚', 'GP': '瓜德罗普', 'GQ': '赤道几内亚',
            'GR': '希腊', 'GS': '南乔治亚和南桑威奇群岛', 'GT': '危地马拉', 'GU': '关岛',
            'GW': '几内亚比绍', 'GY': '圭亚那', 'HK': '香港', 'HM': '赫德岛和麦克唐纳群岛',
            'HN': '洪都拉斯', 'HR': '克罗地亚', 'HT': '海地', 'HU': '匈牙利',
            'ID': '印度尼西亚', 'IE': '爱尔兰', 'IL': '以色列', 'IM': '马恩岛',
            'IN': '印度', 'IO': '英属印度洋领地', 'IQ': '伊拉克', 'IR': '伊朗',
            'IS': '冰岛', 'IT': '意大利', 'JE': '泽西岛', 'JM': '牙买加',
            'JO': '约旦', 'JP': '日本', 'KE': '肯尼亚', 'KG': '吉尔吉斯斯坦',
            'KH': '柬埔寨', 'KI': '基里巴斯', 'KM': '科摩罗', 'KN': '圣基茨和尼维斯',
            'KP': '朝鲜', 'KR': '韩国', 'KW': '科威特', 'KY': '开曼群岛',
            'KZ': '哈萨克斯坦', 'LA': '老挝', 'LB': '黎巴嫩', 'LC': '圣卢西亚',
            'LI': '列支敦士登', 'LK': '斯里兰卡', 'LR': '利比里亚', 'LS': '莱索托',
            'LT': '立陶宛', 'LU': '卢森堡', 'LV': '拉脱维亚', 'LY': '利比亚',
            'MA': '摩洛哥', 'MC': '摩纳哥', 'MD': '摩尔多瓦', 'ME': '黑山',
            'MF': '法属圣马丁', 'MG': '马达加斯加', 'MH': '马绍尔群岛', 'MK': '北马其顿',
            'ML': '马里', 'MM': '缅甸', 'MN': '蒙古', 'MO': '澳门',
            'MP': '北马里亚纳群岛', 'MQ': '马提尼克', 'MR': '毛里塔尼亚', 'MS': '蒙特塞拉特',
            'MT': '马耳他', 'MU': '毛里求斯', 'MV': '马尔代夫', 'MW': '马拉维',
            'MX': '墨西哥', 'MY': '马来西亚', 'MZ': '莫桑比克', 'NA': '纳米比亚',
            'NC': '新喀里多尼亚', 'NE': '尼日尔', 'NF': '诺福克岛', 'NG': '尼日利亚',
            'NI': '尼加拉瓜', 'NL': '荷兰', 'NO': '挪威', 'NP': '尼泊尔',
            'NR': '瑙鲁', 'NU': '纽埃', 'NZ': '新西兰', 'OM': '阿曼',
            'PA': '巴拿马', 'PE': '秘鲁', 'PF': '法属波利尼西亚', 'PG': '巴布亚新几内亚',
            'PH': '菲律宾', 'PK': '巴基斯坦', 'PL': '波兰', 'PM': '圣皮埃尔和密克隆',
            'PN': '皮特凯恩群岛', 'PR': '波多黎各', 'PS': '巴勒斯坦', 'PT': '葡萄牙',
            'PW': '帕劳', 'PY': '巴拉圭', 'QA': '卡塔尔', 'RE': '留尼汪',
            'RO': '罗马尼亚', 'RS': '塞尔维亚', 'RU': '俄罗斯', 'RW': '卢旺达',
            'SA': '沙特阿拉伯', 'SB': '所罗门群岛', 'SC': '塞舌尔', 'SD': '苏丹',
            'SE': '瑞典', 'SG': '新加坡', 'SH': '圣赫勒拿', 'SI': '斯洛文尼亚',
            'SJ': '斯瓦尔巴和扬马延', 'SK': '斯洛伐克', 'SL': '塞拉利昂', 'SM': '圣马力诺',
            'SN': '塞内加尔', 'SO': '索马里', 'SR': '苏里南', 'SS': '南苏丹',
            'ST': '圣多美和普林西比', 'SV': '萨尔瓦多', 'SX': '荷属圣马丁', 'SY': '叙利亚',
            'SZ': '斯威士兰', 'TC': '特克斯和凯科斯群岛', 'TD': '乍得', 'TF': '法属南部领地',
            'TG': '多哥', 'TH': '泰国', 'TJ': '塔吉克斯坦', 'TK': '托克劳',
            'TL': '东帝汶', 'TM': '土库曼斯坦', 'TN': '突尼斯', 'TO': '汤加',
            'TR': '土耳其', 'TT': '特立尼达和多巴哥', 'TV': '图瓦卢', 'TW': '台湾',
            'TZ': '坦桑尼亚', 'UA': '乌克兰', 'UG': '乌干达', 'UM': '美国本土外小岛屿',
            'US': '美国', 'UY': '乌拉圭', 'UZ': '乌兹别克斯坦', 'VA': '梵蒂冈',
            'VC': '圣文森特和格林纳丁斯', 'VE': '委内瑞拉', 'VG': '英属维尔京群岛', 'VI': '美属维尔京群岛',
            'VN': '越南', 'VU': '瓦努阿图', 'WF': '瓦利斯和富图纳', 'WS': '萨摩亚',
            'YE': '也门', 'YT': '马约特', 'ZA': '南非', 'ZM': '赞比亚', 'ZW': '津巴布韦'
        };
        
        // 常见的英文别名映射
        this.aliasMap = {
            'US': '美国',
            'USA': '美国',
            'UK': '英国',
            'UAE': '阿联酋',
            'South Korea': '韩国',
            'Korea': '韩国',
            'Republic of Korea': '韩国',
            'North Korea': '朝鲜',
            'Democratic People\'s Republic of Korea': '朝鲜',
            'Taiwan Province of China': '台湾',
            'Hong Kong SAR China': '香港',
            'Macao SAR China': '澳门',
            'Russian Federation': '俄罗斯',
            'Iran (Islamic Republic of)': '伊朗',
            'Venezuela (Bolivarian Republic of)': '委内瑞拉',
            'Bolivia (Plurinational State of)': '玻利维亚',
            'Tanzania (United Republic of)': '坦桑尼亚',
            'Congo': '刚果共和国',
            'Congo (Democratic Republic of the)': '刚果民主共和国',
            'Côte d\'Ivoire': '科特迪瓦',
            'Czechia': '捷克',
            'Macedonia': '北马其顿',
            'Myanmar (Burma)': '缅甸',
            'Burma': '缅甸',
            'Swaziland': '斯威士兰',
            // 土耳其国家名称统一化
            'Türkiye': '土耳其',
            'Republic of Turkey': '土耳其',
            'Republic of Türkiye': '土耳其'
        };
    }
    
    /**
     * 标准化国家名称，处理特殊情况
     * @param {string} countryName - 原始国家名称
     * @returns {string} 标准化后的国家名称
     */
    standardizeCountryName(countryName) {
        if (!countryName || typeof countryName !== 'string') {
            return null;
        }

        const normalizedName = countryName.trim();

        // 如果为空或者是常见的未知标识，返回null
        if (!normalizedName ||
            normalizedName.toLowerCase() === 'unknown' ||
            normalizedName.toLowerCase() === 'null' ||
            normalizedName === '-') {
            return null;
        }

        // 特殊处理：土耳其国家名称统一化
        if (normalizedName === 'Türkiye' ||
            normalizedName === 'Republic of Türkiye' ||
            normalizedName === 'Republic of Turkey') {
            return 'Turkey';
        }

        // 处理其他已知的别名映射，但返回英文标准名称
        const countryAliases = {
            'USA': 'United States',
            'US': 'United States',
            'UK': 'United Kingdom',
            'UAE': 'United Arab Emirates',
            'Korea': 'South Korea',
            'Republic of Korea': 'South Korea',
            'Russian Federation': 'Russia',
            'Czechia': 'Czech Republic',
            'Myanmar (Burma)': 'Myanmar',
            'Burma': 'Myanmar'
        };

        // 检查是否需要标准化
        if (countryAliases[normalizedName]) {
            return countryAliases[normalizedName];
        }

        return normalizedName;
    }

    /**
     * 将英文国家名称转换为中文
     * @param {string} englishName - 英文国家名称
     * @returns {string} 中文国家名称
     */
    toChineseName(englishName) {
        if (!englishName || typeof englishName !== 'string') {
            return '未知地区';
        }

        // 先进行国家名称标准化
        const standardizedName = this.standardizeCountryName(englishName);

        if (!standardizedName) {
            return '未知地区';
        }

        // 首先检查直接映射
        if (this.countryMap[standardizedName]) {
            return this.countryMap[standardizedName];
        }

        // 检查国家代码映射
        if (this.countryCodeMap[standardizedName]) {
            return this.countryCodeMap[standardizedName];
        }

        // 检查别名映射
        if (this.aliasMap[standardizedName]) {
            return this.aliasMap[standardizedName];
        }

        // 尝试不区分大小写的匹配
        const lowerName = standardizedName.toLowerCase();
        for (const [english, chinese] of Object.entries(this.countryMap)) {
            if (english.toLowerCase() === lowerName) {
                return chinese;
            }
        }

        // 尝试国家代码的不区分大小写匹配
        for (const [code, chinese] of Object.entries(this.countryCodeMap)) {
            if (code.toLowerCase() === lowerName) {
                return chinese;
            }
        }

        // 尝试别名的不区分大小写匹配
        for (const [alias, chinese] of Object.entries(this.aliasMap)) {
            if (alias.toLowerCase() === lowerName) {
                return chinese;
            }
        }

        // 如果都没有匹配到，返回标准化后的名称（保持英文）
        return standardizedName;
    }
    
    /**
     * 批量转换国家名称
     * @param {Array} countries - 英文国家名称数组
     * @returns {Array} 中文国家名称数组
     */
    batchConvert(countries) {
        if (!Array.isArray(countries)) {
            return [];
        }
        
        return countries.map(country => this.toChineseName(country));
    }
    
    /**
     * 获取所有支持的国家映射
     * @returns {Object} 完整的国家映射表
     */
    getAllMappings() {
        return { ...this.countryMap, ...this.aliasMap };
    }
    
    /**
     * 检查是否支持某个国家名称的转换
     * @param {string} englishName - 英文国家名称
     * @returns {boolean} 是否支持转换
     */
    isSupported(englishName) {
        if (!englishName || typeof englishName !== 'string') {
            return false;
        }
        
        const normalizedName = englishName.trim();
        const lowerName = normalizedName.toLowerCase();
        
        // 检查直接映射
        if (this.countryMap[normalizedName] || this.countryCodeMap[normalizedName] || this.aliasMap[normalizedName]) {
            return true;
        }
        
        // 检查不区分大小写的映射
        for (const english of Object.keys(this.countryMap)) {
            if (english.toLowerCase() === lowerName) {
                return true;
            }
        }
        
        for (const code of Object.keys(this.countryCodeMap)) {
            if (code.toLowerCase() === lowerName) {
                return true;
            }
        }
        
        for (const alias of Object.keys(this.aliasMap)) {
            if (alias.toLowerCase() === lowerName) {
                return true;
            }
        }
        
        return false;
    }
}

module.exports = CountryMapper;