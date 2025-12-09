const db = require('../models/database');
const fs = require('fs');
const path = require('path');

console.log('🔧 开始修复头像路径...\n');

// 获取所有评论
db.all('SELECT id, name, avatar FROM comments WHERE avatar IS NOT NULL', async (err, comments) => {
  if (err) {
    console.error('❌ 获取评论失败:', err);
    process.exit(1);
  }

  console.log(`📋 找到 ${comments.length} 个包含头像的评论\n`);

  let fixedCount = 0;
  let skippedCount = 0;

  for (const comment of comments) {
    const { id, name, avatar } = comment;

    // 跳过已经是webp格式的头像
    if (avatar.endsWith('.webp')) {
      console.log(`⏭️  跳过已是WebP格式: ID ${id} (${name}) - ${avatar}`);
      skippedCount++;
      continue;
    }

    // 构建WebP路径
    const webpPath = avatar.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp');
    const webpFilePath = path.join(__dirname, '../', webpPath);

    // 检查WebP文件是否存在
    if (fs.existsSync(webpFilePath)) {
      // 更新数据库中的路径
      await new Promise((resolve, reject) => {
        db.run('UPDATE comments SET avatar = ? WHERE id = ?', [webpPath, id], function(updateErr) {
          if (updateErr) {
            console.error(`❌ 更新失败 ID ${id}:`, updateErr);
            reject(updateErr);
          } else {
            console.log(`✅ 更新成功: ID ${id} (${name})`);
            console.log(`   ${avatar} -> ${webpPath}`);
            fixedCount++;
            resolve();
          }
        });
      });
    } else {
      console.log(`⚠️  WebP文件不存在: ID ${id} (${name}) - ${webpFilePath}`);

      // 检查是否有原始文件，如果有就重新优化
      const originalPath = path.join(__dirname, '../', avatar);
      if (fs.existsSync(originalPath)) {
        console.log(`🔄 发现原始文件，可能需要重新优化: ${originalPath}`);
      } else {
        console.log(`❌ 原始文件也不存在: ${originalPath}`);
        console.log(`   建议使用默认头像或重新上传`);
      }
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log('📊 修复完成统计');
  console.log('='.repeat(50));
  console.log(`📁 总评论数: ${comments.length}`);
  console.log(`✅ 成功修复: ${fixedCount}`);
  console.log(`⏭️  已是WebP: ${skippedCount}`);
  console.log(`⚠️  需要处理: ${comments.length - fixedCount - skippedCount}`);

  if (fixedCount > 0) {
    console.log('\n🔄 重新生成静态文件...');
    const { generateStaticFiles } = require('../utils/fileUtils');
    generateStaticFiles();
    console.log('✅ 静态文件生成完成');
  }

  console.log('\n🎉 头像路径修复任务完成！');
  process.exit(0);
});