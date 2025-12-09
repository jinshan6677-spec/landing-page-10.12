/**
 * 国家标准化测试脚本
 * 测试国家名称标准化功能和数据一致性
 */

const CountryMapper = require('../utils/countryMapper');

describe('Country Name Standardization', () => {
  let countryMapper;

  beforeEach(() => {
    countryMapper = new CountryMapper();
  });

  describe('Turkish Country Name Standardization', () => {
    test('should standardize Türkiye to Turkey', () => {
      const result = countryMapper.standardizeCountryName('Türkiye');
      expect(result).toBe('Turkey');
    });

    test('should standardize Republic of Turkey to Turkey', () => {
      const result = countryMapper.standardizeCountryName('Republic of Turkey');
      expect(result).toBe('Turkey');
    });

    test('should standardize Republic of Türkiye to Turkey', () => {
      const result = countryMapper.standardizeCountryName('Republic of Türkiye');
      expect(result).toBe('Turkey');
    });

    test('should keep Turkey as Turkey', () => {
      const result = countryMapper.standardizeCountryName('Turkey');
      expect(result).toBe('Turkey');
    });
  });

  describe('Turkish Country Name Translation to Chinese', () => {
    test('should translate Turkey to 土耳其', () => {
      const result = countryMapper.toChineseName('Turkey');
      expect(result).toBe('土耳其');
    });

    test('should translate Türkiye to 土耳其 (via standardization)', () => {
      const result = countryMapper.toChineseName('Türkiye');
      expect(result).toBe('土耳其');
    });

    test('should translate Republic of Turkey to 土耳其 (via standardization)', () => {
      const result = countryMapper.toChineseName('Republic of Turkey');
      expect(result).toBe('土耳其');
    });

    test('should translate Republic of Türkiye to 土耳其 (via standardization)', () => {
      const result = countryMapper.toChineseName('Republic of Türkiye');
      expect(result).toBe('土耳其');
    });
  });

  describe('General Country Name Standardization', () => {
    const testCases = [
      { input: 'USA', expected: 'United States' },
      { input: 'US', expected: 'United States' },
      { input: 'UK', expected: 'United Kingdom' },
      { input: 'UAE', expected: 'United Arab Emirates' },
      { input: 'Korea', expected: 'South Korea' },
      { input: 'Republic of Korea', expected: 'South Korea' },
      { input: 'Russian Federation', expected: 'Russia' },
      { input: 'Czechia', expected: 'Czech Republic' },
      { input: 'Myanmar (Burma)', expected: 'Myanmar' },
      { input: 'Burma', expected: 'Myanmar' }
    ];

    testCases.forEach(({ input, expected }) => {
      test(`should standardize ${input} to ${expected}`, () => {
        const result = countryMapper.standardizeCountryName(input);
        expect(result).toBe(expected);
      });
    });
  });

  describe('Invalid Input Handling', () => {
    test('should return null for empty string', () => {
      const result = countryMapper.standardizeCountryName('');
      expect(result).toBeNull();
    });

    test('should return null for null input', () => {
      const result = countryMapper.standardizeCountryName(null);
      expect(result).toBeNull();
    });

    test('should return null for undefined input', () => {
      const result = countryMapper.standardizeCountryName(undefined);
      expect(result).toBeNull();
    });

    test('should return null for unknown keyword', () => {
      const result = countryMapper.standardizeCountryName('unknown');
      expect(result).toBeNull();
    });

    test('should return null for dash', () => {
      const result = countryMapper.standardizeCountryName('-');
      expect(result).toBeNull();
    });

    test('should return 未知地区 for invalid input in Chinese translation', () => {
      const result = countryMapper.toChineseName('');
      expect(result).toBe('未知地区');
    });
  });

  describe('Whitespace Handling', () => {
    test('should handle leading and trailing whitespace', () => {
      const result = countryMapper.standardizeCountryName('  Türkiye  ');
      expect(result).toBe('Turkey');
    });

    test('should handle tabs and newlines', () => {
      const result = countryMapper.standardizeCountryName('\t\nTürkiye\t\n');
      expect(result).toBe('Turkey');
    });
  });

  describe('Case Sensitivity', () => {
    test('should handle different cases correctly', () => {
      // Note: The current implementation is case-sensitive for the standardization step
      // but the toChineseName method has case-insensitive fallback
      const testCases = [
        'Turkey',
        'turkey', // should work via case-insensitive fallback in toChineseName
        'TURKEY', // should work via case-insensitive fallback in toChineseName
        'Türkiye'
      ];

      testCases.forEach(input => {
        const chineseName = countryMapper.toChineseName(input);
        expect(chineseName).toBe('土耳其');
      });
    });
  });

  describe('Data Consistency', () => {
    test('should ensure all Turkish variants map to the same Chinese name', () => {
      const variants = [
        'Turkey',
        'Türkiye',
        'Republic of Turkey',
        'Republic of Türkiye'
      ];

      const chineseNames = variants.map(variant => countryMapper.toChineseName(variant));
      const uniqueNames = [...new Set(chineseNames)];

      expect(uniqueNames).toHaveLength(1);
      expect(uniqueNames[0]).toBe('土耳其');
    });

    test('should ensure standardization is idempotent', () => {
      const countries = ['Türkiye', 'Turkey', 'Republic of Turkey'];

      countries.forEach(country => {
        const standardized = countryMapper.standardizeCountryName(country);
        const reStandardized = countryMapper.standardizeCountryName(standardized);
        expect(standardized).toBe(reStandardized);
      });
    });
  });

  describe('Batch Processing', () => {
    test('should handle batch conversion correctly', () => {
      const countries = ['Turkey', 'Türkiye', 'United States', 'China'];
      const chineseNames = countryMapper.batchConvert(countries);

      expect(chineseNames).toEqual(['土耳其', '土耳其', '美国', '中国']);
    });

    test('should handle empty array in batch conversion', () => {
      const result = countryMapper.batchConvert([]);
      expect(result).toEqual([]);
    });

    test('should handle invalid input in batch conversion', () => {
      const result = countryMapper.batchConvert(null);
      expect(result).toEqual([]);
    });
  });

  describe('Support Detection', () => {
    test('should correctly identify supported countries', () => {
      expect(countryMapper.isSupported('Turkey')).toBe(true);
      expect(countryMapper.isSupported('Türkiye')).toBe(true);
      expect(countryMapper.isSupported('China')).toBe(true);
      expect(countryMapper.isSupported('United States')).toBe(true);
    });

    test('should correctly identify unsupported countries', () => {
      expect(countryMapper.isSupported('NonExistentCountry')).toBe(false);
      expect(countryMapper.isSupported('')).toBe(false);
      expect(countryMapper.isSupported(null)).toBe(false);
    });
  });
});

/**
 * 集成测试：模拟地域分布数据处理
 */
describe('Geographical Distribution Integration', () => {
  let countryMapper;

  beforeEach(() => {
    countryMapper = new CountryMapper();
  });

  test('should process geographical data with Turkish country variants correctly', () => {
    // 模拟数据库查询结果，包含土耳其的不同变体
    const mockDatabaseResults = [
      { geo_country: 'Turkey', visitorCount: 10 },
      { geo_country: 'Türkiye', visitorCount: 5 },
      { geo_country: 'Republic of Turkey', visitorCount: 3 },
      { geo_country: 'China', visitorCount: 20 },
      { geo_country: 'United States', visitorCount: 15 }
    ];

    // 模拟地域分布数据处理逻辑
    const countryStats = new Map();

    mockDatabaseResults.forEach((row) => {
      const originalCountry = row.geo_country;
      const standardizedEnglishName = countryMapper.standardizeCountryName(originalCountry);

      if (!standardizedEnglishName) {
        return;
      }

      const chineseCountry = countryMapper.toChineseName(standardizedEnglishName);

      if (countryStats.has(chineseCountry)) {
        const existingCount = countryStats.get(chineseCountry);
        countryStats.set(chineseCountry, existingCount + row.visitorCount);
      } else {
        countryStats.set(chineseCountry, row.visitorCount);
      }
    });

    // 验证结果
    expect(countryStats.get('土耳其')).toBe(18); // 10 + 5 + 3
    expect(countryStats.get('中国')).toBe(20);
    expect(countryStats.get('美国')).toBe(15);
    expect(countryStats.size).toBe(3); // 只有3个不同的国家

    // 确保没有重复的土耳其条目
    const turkishEntries = Array.from(countryStats.keys()).filter(key => key.includes('土耳其'));
    expect(turkishEntries).toHaveLength(1);
    expect(turkishEntries[0]).toBe('土耳其');
  });

  test('should handle edge cases in geographical data processing', () => {
    const mockDatabaseResults = [
      { geo_country: '', visitorCount: 1 },
      { geo_country: null, visitorCount: 2 },
      { geo_country: 'unknown', visitorCount: 3 },
      { geo_country: '-', visitorCount: 4 },
      { geo_country: 'Turkey', visitorCount: 10 }
    ];

    const countryStats = new Map();

    mockDatabaseResults.forEach((row) => {
      const originalCountry = row.geo_country;

      if (!originalCountry || originalCountry.trim() === '') {
        return;
      }

      const standardizedEnglishName = countryMapper.standardizeCountryName(originalCountry);

      if (!standardizedEnglishName) {
        return;
      }

      const chineseCountry = countryMapper.toChineseName(standardizedEnglishName);

      if (countryStats.has(chineseCountry)) {
        const existingCount = countryStats.get(chineseCountry);
        countryStats.set(chineseCountry, existingCount + row.visitorCount);
      } else {
        countryStats.set(chineseCountry, row.visitorCount);
      }
    });

    // 只有有效的土耳其数据应该被处理
    expect(countryStats.get('土耳其')).toBe(10);
    expect(countryStats.size).toBe(1);
  });
});

// 导出测试用例，以便在其他地方使用
module.exports = {
  CountryMapper
};