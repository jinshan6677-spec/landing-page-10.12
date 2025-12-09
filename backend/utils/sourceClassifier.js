/**
 * 来源分类工具
 * 按照规范将访问来源分类为9种类型
 */

class SourceClassifier {
  constructor() {
    // 来源分类规则
    this.sourceRules = {
      'Google': ['google.com', 'google.', 'googleusercontent.com'],
      'YouTube': ['youtube.com', 'youtu.be', 'm.youtube.com'],
      'Twitter/X': ['twitter.com', 'x.com', 't.co'],
      'Facebook': ['facebook.com', 'fb.com', 'm.facebook.com'],
      'TikTok': ['tiktok.com', 'tiktok.', 'bytedance.com'],
      'LinkedIn': ['linkedin.com', 'lnkd.in'],
      'Instagram': ['instagram.com', 'instagr.am']
    };
  }

  /**
   * 分类访问来源
   * @param {string} referrer - 来源URL
   * @param {string} utmSource - UTM来源参数
   * @returns {string} 分类后的来源名称
   */
  classifySource(referrer, utmSource) {
    // 优先使用UTM来源参数
    if (utmSource) {
      const normalizedUtm = utmSource.toLowerCase();
      
      // 检查UTM来源是否匹配已知平台
      for (const [platform, domains] of Object.entries(this.sourceRules)) {
        if (domains.some(domain => normalizedUtm.includes(domain.replace('.com', '').replace('.', '')))) {
          return platform;
        }
      }
      
      // 直接匹配UTM来源名称
      if (normalizedUtm.includes('google')) return 'Google';
      if (normalizedUtm.includes('youtube')) return 'YouTube';
      if (normalizedUtm.includes('twitter') || normalizedUtm.includes('x.com')) return 'Twitter/X';
      if (normalizedUtm.includes('facebook')) return 'Facebook';
      if (normalizedUtm.includes('tiktok')) return 'TikTok';
      if (normalizedUtm.includes('linkedin')) return 'LinkedIn';
      if (normalizedUtm.includes('instagram')) return 'Instagram';
    }

    // 如果没有UTM参数或不匹配，检查referrer
    if (referrer && referrer !== '' && referrer !== 'direct') {
      const normalizedReferrer = referrer.toLowerCase();
      
      // 检查referrer是否匹配已知平台
      for (const [platform, domains] of Object.entries(this.sourceRules)) {
        if (domains.some(domain => normalizedReferrer.includes(domain))) {
          return platform;
        }
      }
      
      // 如果有referrer但不匹配已知平台，归类为其他来源
      return '其他来源';
    }

    // 没有referrer或为空，归类为直接访问
    return '直接访问';
  }

  /**
   * 获取所有支持的来源分类
   * @returns {Array} 来源分类列表
   */
  getAllSourceCategories() {
    return [
      '其他来源',
      'Google', 
      '直接访问', 
      'YouTube', 
      'Twitter/X', 
      'Facebook', 
      'TikTok', 
      'LinkedIn', 
      'Instagram'
    ];
  }
}

module.exports = SourceClassifier;