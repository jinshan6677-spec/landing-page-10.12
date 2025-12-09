const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 数据库连接
const db = new sqlite3.Database('./database.db');

/**
 * 添加滚动深度字段到visits表
 * 滚动深度统计逻辑：
 * 1. 只统计独立访客的滚动深度
 * 2. 如果同一个访客多次访问，统计滚动最深的一次
 */
function addScrollDepthField() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            try {
                console.log('开始添加滚动深度字段...');
                
                // 添加滚动深度字段
                db.run(`ALTER TABLE visits ADD COLUMN scroll_depth INTEGER DEFAULT 0`, (err) => {
                    if (err && !err.message.includes('duplicate column name')) {
                        console.error('添加scroll_depth字段失败:', err.message);
                        reject(err);
                        return;
                    }
                    console.log('✓ scroll_depth字段添加成功');
                });

                // 添加最大滚动深度字段（用于记录该访客的最大滚动深度）
                db.run(`ALTER TABLE visits ADD COLUMN max_scroll_depth INTEGER DEFAULT 0`, (err) => {
                    if (err && !err.message.includes('duplicate column name')) {
                        console.error('添加max_scroll_depth字段失败:', err.message);
                        reject(err);
                        return;
                    }
                    console.log('✓ max_scroll_depth字段添加成功');
                });

                // 添加滚动深度更新时间字段
                db.run(`ALTER TABLE visits ADD COLUMN scroll_depth_updated_at DATETIME`, (err) => {
                    if (err && !err.message.includes('duplicate column name')) {
                        console.error('添加scroll_depth_updated_at字段失败:', err.message);
                        reject(err);
                        return;
                    }
                    console.log('✓ scroll_depth_updated_at字段添加成功');
                });

                console.log('滚动深度字段添加完成！');
                resolve();
            } catch (error) {
                console.error('添加滚动深度字段时发生错误:', error);
                reject(error);
            }
        });
    });
}

// 验证字段是否添加成功
function verifyScrollDepthFields() {
    return new Promise((resolve, reject) => {
        db.all("PRAGMA table_info(visits)", (err, rows) => {
            if (err) {
                reject(err);
                return;
            }
            
            const fieldNames = rows.map(row => row.name);
            const requiredFields = ['scroll_depth', 'max_scroll_depth', 'scroll_depth_updated_at'];
            const missingFields = requiredFields.filter(field => !fieldNames.includes(field));
            
            if (missingFields.length > 0) {
                console.error('缺少字段:', missingFields);
                reject(new Error(`缺少字段: ${missingFields.join(', ')}`));
            } else {
                console.log('✓ 所有滚动深度字段验证成功');
                console.log('当前visits表字段:', fieldNames.join(', '));
                resolve();
            }
        });
    });
}

// 执行迁移
async function runMigration() {
    try {
        await addScrollDepthField();
        await verifyScrollDepthFields();
        console.log('🎉 滚动深度字段迁移完成！');
    } catch (error) {
        console.error('❌ 迁移失败:', error);
    } finally {
        db.close();
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    runMigration();
}

module.exports = {
    addScrollDepthField,
    verifyScrollDepthFields
};