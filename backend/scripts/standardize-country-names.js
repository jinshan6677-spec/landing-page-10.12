/**
 * 数据库国家名称标准化脚本
 * 用于将现有数据库中的国家名称标准化，特别是将"Türkiye"和其他变体统一为"Turkey"
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const CountryMapper = require('../utils/countryMapper');

// 初始化数据库连接
const dbPath = path.join(__dirname, '..', 'database.db');
const db = new sqlite3.Database(dbPath);
const countryMapper = new CountryMapper();

/**
 * 获取所有需要标准化的国家记录
 */
function getAllCountryRecords() {
  return new Promise((resolve, reject) => {
    db.all(`
      SELECT DISTINCT geo_country, COUNT(*) as count
      FROM visits
      WHERE geo_country IS NOT NULL AND geo_country != ''
      GROUP BY geo_country
      ORDER BY count DESC
    `, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

/**
 * 更新特定国家名称的所有记录
 */
function updateCountryName(originalName, standardizedName) {
  return new Promise((resolve, reject) => {
    db.run(`
      UPDATE visits
      SET geo_country = ?
      WHERE geo_country = ?
    `, [standardizedName, originalName], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.changes);
      }
    });
  });
}

/**
 * 主要的数据标准化函数
 */
async function standardizeCountryNames() {
  try {
    console.log('开始国家名称标准化过程...');
    console.log('=============================================');

    // 获取所有现有的国家记录
    const countryRecords = await getAllCountryRecords();
    console.log(`发现 ${countryRecords.length} 个不同的国家名称`);

    const standardizationResults = [];
    let totalChanges = 0;

    // 处理每个国家名称
    for (const record of countryRecords) {
      const originalName = record.geo_country;
      const standardizedName = countryMapper.standardizeCountryName(originalName);

      // 如果标准化后的名称不同，则需要更新
      if (originalName !== standardizedName) {
        console.log(`需要标准化: "${originalName}" -> "${standardizedName}" (${record.count} 条记录)`);

        try {
          const changesCount = await updateCountryName(originalName, standardizedName);
          totalChanges += changesCount;

          standardizationResults.push({
            original: originalName,
            standardized: standardizedName,
            recordCount: record.count,
            changesApplied: changesCount
          });

          console.log(`✓ 成功更新 ${changesCount} 条记录`);
        } catch (updateError) {
          console.error(`✗ 更新失败: ${originalName} -> ${standardizedName}`, updateError.message);
        }
      } else {
        console.log(`无需标准化: "${originalName}" (${record.count} 条记录)`);
      }
    }

    console.log('=============================================');
    console.log('标准化结果总结:');
    console.log(`总共处理了 ${countryRecords.length} 个不同的国家名称`);
    console.log(`需要标准化的国家名称: ${standardizationResults.length} 个`);
    console.log(`总共更新的记录数: ${totalChanges} 条`);

    if (standardizationResults.length > 0) {
      console.log('\n详细标准化结果:');
      standardizationResults.forEach((result, index) => {
        console.log(`${index + 1}. "${result.original}" -> "${result.standardized}"`);
        console.log(`   记录数: ${result.recordCount}, 更新数: ${result.changesApplied}`);
      });
    }

    // 验证结果：检查是否还有未标准化的记录
    console.log('\n验证标准化结果...');
    const updatedRecords = await getAllCountryRecords();
    const stillNeedsStandardization = updatedRecords.filter(record => {
      const standardized = countryMapper.standardizeCountryName(record.geo_country);
      return record.geo_country !== standardized;
    });

    if (stillNeedsStandardization.length === 0) {
      console.log('✓ 所有国家名称已成功标准化');
    } else {
      console.log(`⚠ 仍有 ${stillNeedsStandardization.length} 个国家名称需要手动处理:`);
      stillNeedsStandardization.forEach(record => {
        console.log(`  - "${record.geo_country}" (${record.count} 条记录)`);
      });
    }

    console.log('\n国家名称标准化完成！');

  } catch (error) {
    console.error('标准化过程中发生错误:', error);
  } finally {
    db.close((err) => {
      if (err) {
        console.error('关闭数据库连接时发生错误:', err.message);
      } else {
        console.log('数据库连接已关闭');
      }
    });
  }
}

/**
 * 仅预览需要标准化的国家名称，不实际更新
 */
async function previewStandardization() {
  try {
    console.log('预览国家名称标准化...');
    console.log('=============================================');

    const countryRecords = await getAllCountryRecords();
    console.log(`发现 ${countryRecords.length} 个不同的国家名称\n`);

    const needsStandardization = [];

    countryRecords.forEach(record => {
      const originalName = record.geo_country;
      const standardizedName = countryMapper.standardizeCountryName(originalName);
      const chineseName = countryMapper.toChineseName(standardizedName);

      if (originalName !== standardizedName) {
        needsStandardization.push({
          original: originalName,
          standardized: standardizedName,
          chinese: chineseName,
          count: record.count
        });
      }
    });

    if (needsStandardization.length > 0) {
      console.log(`需要标准化的国家名称 (${needsStandardization.length} 个):`);
      needsStandardization.forEach((item, index) => {
        console.log(`${index + 1}. "${item.original}" -> "${item.standardized}" (${item.chinese})`);
        console.log(`   影响记录数: ${item.count}`);
      });

      const totalAffected = needsStandardization.reduce((sum, item) => sum + item.count, 0);
      console.log(`\n总共将影响 ${totalAffected} 条记录`);
    } else {
      console.log('✓ 所有国家名称已经是标准化的');
    }

    console.log('\n当前所有国家名称及其中文对应:');
    countryRecords.forEach(record => {
      const standardizedName = countryMapper.standardizeCountryName(record.geo_country);
      const chineseName = countryMapper.toChineseName(standardizedName);
      const status = record.geo_country === standardizedName ? '✓' : '⚠';
      console.log(`${status} "${record.geo_country}" -> ${chineseName} (${record.count} 条记录)`);
    });

  } catch (error) {
    console.error('预览过程中发生错误:', error);
  } finally {
    db.close();
  }
}

// 命令行参数处理
const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case 'preview':
    previewStandardization();
    break;
  case 'execute':
    standardizeCountryNames();
    break;
  default:
    console.log('用法:');
    console.log('  node standardize-country-names.js preview  - 预览需要标准化的数据');
    console.log('  node standardize-country-names.js execute  - 执行标准化操作');
    process.exit(1);
}