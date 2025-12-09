# 国家名称标准化文档

## 概述

本文档描述了地域分布统计模块中国家名称标准化功能的实现和使用方法。该功能主要解决了"Türkiye"和"土耳其"重复统计的问题，确保所有土耳其相关的访问数据能够正确合并统计。

## 问题背景

在地域分布统计中，发现了以下问题：
1. "Türkiye"（土耳其官方英文名称）和"Turkey"（传统英文名称）被识别为不同国家
2. 在最终统计报表中出现重复的国家条目
3. 导致图表显示多个土耳其相关的图标，影响数据准确性

## 解决方案

### 1. 数据预处理阶段

在数据存储之前，对地理位置信息进行标准化处理：

```javascript
// 地理位置数据预处理：标准化国家名称
let standardizedCountry = null;
let originalCountry = null;

if (geoInfo && geoInfo.country) {
  originalCountry = geoInfo.country;
  standardizedCountry = countryMapper.standardizeCountryName(originalCountry);

  // 记录数据标准化日志
  if (originalCountry !== standardizedCountry) {
    console.log(`国家名称标准化: "${originalCountry}" -> "${standardizedCountry}"`);
  }
}
```

### 2. 统计计算优化

在地域分布统计计算中，实现了多层次的数据处理：

```javascript
// 步骤1：使用CountryMapper进行国家名称标准化
const standardizedEnglishName = countryMapper.standardizeCountryName(originalCountry);

// 步骤2：将标准化后的英文名称转换为中文显示名称
const chineseCountry = countryMapper.toChineseName(standardizedEnglishName);

// 步骤3：合并相同中文国家名称的统计数据
if (standardizedCountryStats.has(chineseCountry)) {
  const existingCount = standardizedCountryStats.get(chineseCountry);
  standardizedCountryStats.set(chineseCountry, existingCount + row.visitorCount);
} else {
  standardizedCountryStats.set(chineseCountry, row.visitorCount);
}
```

### 3. 报表输出统一

确保在所有报表输出中只显示统一后的国家名称"土耳其"。

## 核心功能

### CountryMapper.standardizeCountryName()

新增的标准化方法，处理国家名称的统一化：

```javascript
/**
 * 标准化国家名称，处理特殊情况
 * @param {string} countryName - 原始国家名称
 * @returns {string} 标准化后的国家名称
 */
standardizeCountryName(countryName) {
  // 特殊处理：土耳其国家名称统一化
  if (normalizedName === 'Türkiye' ||
      normalizedName === 'Republic of Türkiye' ||
      normalizedName === 'Republic of Turkey') {
    return 'Turkey';
  }

  // 处理其他已知的别名映射...
}
```

### 支持的土耳其名称变体

以下所有变体都会被统一标准化为"Turkey"：

- `Türkiye` → `Turkey`
- `Republic of Turkey` → `Turkey`
- `Republic of Türkiye` → `Turkey`
- `Turkey` → `Turkey`（保持不变）

### 中文显示名称

所有土耳其变体最终都会显示为："土耳其"

## 数据迁移

### 查看需要标准化的数据

```bash
cd backend
node scripts/standardize-country-names.js preview
```

### 执行标准化操作

```bash
cd backend
node scripts/standardize-country-names.js execute
```

### 迁移脚本功能

- **预览模式**：显示所有需要标准化的国家名称，不修改数据
- **执行模式**：实际更新数据库中的国家名称
- **结果验证**：自动验证标准化操作的完整性
- **详细日志**：记录所有标准化操作的详细信息

## 测试覆盖

提供了全面的测试用例，覆盖以下场景：

### 土耳其名称标准化测试
- `Türkiye` → `Turkey`
- `Republic of Turkey` → `Turkey`
- `Republic of Türkiye` → `Turkey`
- `Turkey` → `Turkey`

### 中文翻译测试
- 所有土耳其变体 → `土耳其`

### 边界情况测试
- 空值处理
- 无效输入处理
- 空白字符处理
- 大小写敏感性

### 数据一致性测试
- 批处理转换
- 幂等性验证
- 集成测试

## 运行测试

```bash
cd backend
npm test tests/country-standardization.test.js
```

## 日志和监控

### 标准化日志

系统会自动记录所有国家名称标准化操作：

```
国家名称标准化: "Türkiye" -> "Turkey"
地域分布数据预处理日志:
  原始: "Türkiye" -> 标准化: "Turkey" (访客数: 5)
```

### 开发模式信息

在开发环境下，API响应会包含额外的预处理信息：

```json
{
  "success": true,
  "data": { ... },
  "preprocessing": {
    "totalOriginalCountries": 25,
    "totalStandardizedCountries": 23,
    "standardizationChanges": 2
  }
}
```

## 数据追溯性

### 变更记录

所有标准化操作都会在以下地方留下记录：
1. 控制台日志
2. 迁移脚本输出
3. 开发模式API响应

### 回滚支持

如果需要回滚标准化操作，可以：
1. 查看迁移脚本的详细输出日志
2. 手动执行反向更新SQL语句
3. 恢复数据库备份

## 配置选项

### 环境变量

- `NODE_ENV=development`：启用详细的预处理日志输出

### 自定义配置

可以通过修改 `CountryMapper` 类中的映射表来添加更多国家名称标准化规则：

```javascript
const countryAliases = {
  'USA': 'United States',
  'US': 'United States',
  'UK': 'United Kingdom',
  // 添加新的映射规则...
};
```

## 最佳实践

### 1. 数据质量保证
- 定期运行预览脚本检查数据质量
- 监控标准化日志中的异常情况
- 在生产环境部署前先在测试环境验证

### 2. 性能优化
- 标准化操作在数据存储时进行，避免查询时的重复计算
- 使用Map数据结构进行高效的数据合并
- 批量处理避免频繁的数据库操作

### 3. 扩展性考虑
- 新增国家名称变体时，优先添加到别名映射表
- 保持标准化逻辑的一致性和可预测性
- 确保所有修改都有对应的测试用例

## 常见问题

### Q: 如何添加新的国家名称标准化规则？

A: 在 `CountryMapper` 类的 `standardizeCountryName` 方法中添加新的映射规则，或者在 `aliasMap` 中添加别名映射。

### Q: 标准化操作是否会影响历史数据？

A: 新的标准化逻辑只影响新写入的数据。历史数据需要通过迁移脚本进行更新。

### Q: 如何验证标准化操作的正确性？

A: 使用提供的测试套件和迁移脚本的预览模式来验证标准化规则的正确性。

### Q: 是否支持其他语言的国家名称？

A: 当前主要支持英文国家名称的标准化。其他语言的支持可以通过扩展映射表来实现。

## 更新历史

- **v1.0** (2025-09-27): 初始实现，支持土耳其国家名称统一化
- 修复了"Türkiye"和"土耳其"重复统计的问题
- 实现了数据预处理阶段的国家名称标准化
- 添加了完整的测试覆盖和迁移工具