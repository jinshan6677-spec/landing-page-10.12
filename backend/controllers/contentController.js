const db = require('../models/database');
const path = require('path');
const fs = require('fs');
const { generateStaticFiles } = require('../utils/fileUtils');
const { upload } = require('../middlewares/uploadMiddleware');
const { Logger } = require('../utils/logger');

// 获取页面内容
exports.getContent = async (req, res) => {
  try {
    Logger.database('SELECT', 'content', { 
      operation: '获取页面内容',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    // 获取内容数据
    const contentRow = await new Promise((resolve, reject) => {
      db.get("SELECT * FROM content LIMIT 1", (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    // 获取评论数据
    const commentRows = await new Promise((resolve, reject) => {
      db.all("SELECT * FROM comments ORDER BY id DESC", (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    const responseData = {
      title: contentRow?.title || '',
      subtitle: contentRow?.subtitle || '',
      socialProofText: contentRow?.social_proof_text || '',
      story: contentRow?.story || '',
      storyPart1: contentRow?.story_part_1 || '',
      storyPart2: contentRow?.story_part_2 || '',
      mainImage: contentRow?.main_image || '',
      secondaryImage: contentRow?.secondary_image || '',
      whatsappLink: contentRow?.whatsapp_link || '',
      facebookLink: contentRow?.facebook_link || '',
      linkedinLink: contentRow?.linkedin_link || '',
      twitterLink: contentRow?.twitter_link || '',
      comments: commentRows || []
    };

    Logger.info('页面内容获取成功', {
      commentsCount: commentRows?.length || 0,
      hasContent: !!contentRow,
      ip: req.ip
    });

    res.json({
      success: true,
      data: responseData,
      message: '页面内容获取成功'
    });
  } catch (err) {
    Logger.error('获取页面内容失败', {
      error: err.message,
      stack: err.stack,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(500).json({ 
      success: false,
      message: '获取页面内容失败',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

// 更新页面内容
exports.updateContent = (req, res) => {
  const { title, subtitle, socialProofText, story, storyPart1, storyPart2, whatsappLink, facebookLink, linkedinLink, twitterLink } = req.body;

  let updateFields = [];
  let params = [];
  
  if (title !== undefined) {
    updateFields.push('title = ?');
    params.push(title);
  }
  if (subtitle !== undefined) {
    updateFields.push('subtitle = ?');
    params.push(subtitle);
  }
  if (socialProofText !== undefined) {
    updateFields.push('social_proof_text = ?');
    params.push(socialProofText);
  }
  if (story !== undefined) {
    updateFields.push('story = ?');
    params.push(story);
  }
  if (storyPart1 !== undefined) {
    updateFields.push('story_part_1 = ?');
    params.push(storyPart1);
  }
  if (storyPart2 !== undefined) {
    updateFields.push('story_part_2 = ?');
    params.push(storyPart2);
  }
  if (whatsappLink !== undefined) {
    updateFields.push('whatsapp_link = ?');
    params.push(whatsappLink);
  }
  if (facebookLink !== undefined) {
    updateFields.push('facebook_link = ?');
    params.push(facebookLink);
  }
  if (linkedinLink !== undefined) {
    updateFields.push('linkedin_link = ?');
    params.push(linkedinLink);
  }
  if (twitterLink !== undefined) {
    updateFields.push('twitter_link = ?');
    params.push(twitterLink);
  }

  if (updateFields.length === 0) {
    return res.status(400).json({ error: '没有提供任何更新字段' });
  }

  db.get('SELECT id FROM content WHERE id = 1', (checkErr, row) => {
    if (checkErr) {
      return res.status(500).json({ error: checkErr.message });
    }
    if (row) {
      const sql = `UPDATE content SET ${updateFields.join(', ')} WHERE id = 1`;
      db.run(sql, params, function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        generateStaticFiles();
        res.json({ success: true, message: '内容更新成功' });
      });
    } else {
      const insertCols = [];
      const insertVals = [];
      const insertParams = [];
      if (title !== undefined) { insertCols.push('title'); insertVals.push('?'); insertParams.push(title); }
      if (subtitle !== undefined) { insertCols.push('subtitle'); insertVals.push('?'); insertParams.push(subtitle); }
      if (socialProofText !== undefined) { insertCols.push('social_proof_text'); insertVals.push('?'); insertParams.push(socialProofText); }
      if (story !== undefined) { insertCols.push('story'); insertVals.push('?'); insertParams.push(story); }
      if (storyPart1 !== undefined) { insertCols.push('story_part_1'); insertVals.push('?'); insertParams.push(storyPart1); }
      if (storyPart2 !== undefined) { insertCols.push('story_part_2'); insertVals.push('?'); insertParams.push(storyPart2); }
      if (whatsappLink !== undefined) { insertCols.push('whatsapp_link'); insertVals.push('?'); insertParams.push(whatsappLink); }
      if (facebookLink !== undefined) { insertCols.push('facebook_link'); insertVals.push('?'); insertParams.push(facebookLink); }
      if (linkedinLink !== undefined) { insertCols.push('linkedin_link'); insertVals.push('?'); insertParams.push(linkedinLink); }
      if (twitterLink !== undefined) { insertCols.push('twitter_link'); insertVals.push('?'); insertParams.push(twitterLink); }
      insertCols.unshift('id');
      insertVals.unshift('1');
      const insertSql = `INSERT INTO content (${insertCols.join(', ')}) VALUES (${insertVals.join(', ')})`;
      db.run(insertSql, insertParams, function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        generateStaticFiles();
        res.json({ success: true, message: '内容创建成功' });
      });
    }
  });
};

// 上传图片
exports.uploadImage = (req, res) => {
  try {
    Logger.info('开始处理图片上传', {
      imageType: req.body?.imageType,
      hasFile: !!req.file,
      fileName: req.file?.filename,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    if (!req.file) {
      Logger.warn('上传失败：没有文件', {
        ip: req.ip,
        body: req.body
      });
      return res.status(400).json({ 
        success: false,
        error: '没有上传文件' 
      });
    }

    const { imageType } = req.body;
    if (!imageType || !['main', 'secondary'].includes(imageType)) {
      Logger.warn('上传失败：无效的图片类型', {
        imageType,
        ip: req.ip
      });
      return res.status(400).json({ 
        success: false,
        error: '无效的图片类型' 
      });
    }

    const imagePath = '/uploads/' + req.file.filename;
    const field = imageType === 'main' ? 'main_image' : 'secondary_image';
    
    Logger.database('UPDATE', 'content', {
      operation: '更新图片路径',
      field,
      imagePath,
      ip: req.ip
    });
    
    db.get('SELECT id FROM content WHERE id = 1', (checkErr, row) => {
      if (checkErr) {
        Logger.error('数据库查询错误', { error: checkErr.message, stack: checkErr.stack, ip: req.ip });
        return res.status(500).json({ success: false, error: '数据库查询失败' });
      }
      if (row) {
        db.run(`UPDATE content SET ${field} = ? WHERE id = 1`, [imagePath], function(err) {
          if (err) {
            Logger.error('数据库更新错误', {
              error: err.message,
              stack: err.stack,
              field,
              imagePath,
              ip: req.ip
            });
            return res.status(500).json({ 
              success: false,
              error: '数据库更新失败' 
            });
          }
          try {
            const staticImagesDir = path.join(__dirname, '../../frontend/static/images');
            const destPath = path.join(staticImagesDir, req.file.filename);
            fs.copyFileSync(req.file.path, destPath);
            generateStaticFiles();
            Logger.info('图片上传成功', { imageType, imagePath, fileName: req.file.filename, ip: req.ip });
            res.json({ success: true, message: `${imageType === 'main' ? '主图' : '副图'}更新成功`, imagePath });
          } catch (fileErr) {
            Logger.error('文件操作失败', { error: fileErr.message, stack: fileErr.stack, fileName: req.file.filename, ip: req.ip });
            res.status(500).json({ success: false, error: '文件处理失败' });
          }
        });
      } else {
        const insertSql = `INSERT INTO content (id, ${field}) VALUES (1, ?)`;
        db.run(insertSql, [imagePath], function(err) {
          if (err) {
            Logger.error('数据库插入错误', { error: err.message, stack: err.stack, field, imagePath, ip: req.ip });
            return res.status(500).json({ success: false, error: '数据库插入失败' });
          }
          try {
            const staticImagesDir = path.join(__dirname, '../../frontend/static/images');
            const destPath = path.join(staticImagesDir, req.file.filename);
            fs.copyFileSync(req.file.path, destPath);
            generateStaticFiles();
            Logger.info('图片上传成功', { imageType, imagePath, fileName: req.file.filename, ip: req.ip });
            res.json({ success: true, message: `${imageType === 'main' ? '主图' : '副图'}创建成功`, imagePath });
          } catch (fileErr) {
            Logger.error('文件操作失败', { error: fileErr.message, stack: fileErr.stack, fileName: req.file.filename, ip: req.ip });
            res.status(500).json({ success: false, error: '文件处理失败' });
          }
        });
      }
    });
  } catch (err) {
    Logger.error('图片上传处理失败', {
      error: err.message,
      stack: err.stack,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
};

// 删除内容
exports.deleteContent = async (req, res) => {
  try {
    const existing = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM content WHERE id = 1', (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (existing) {
      const imagesToRemove = [];
      if (existing.main_image && existing.main_image.startsWith('/uploads/')) {
        imagesToRemove.push(path.join(__dirname, '../../', existing.main_image));
        const webpPath = path.join(__dirname, '../../', existing.main_image.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp'));
        imagesToRemove.push(webpPath);
      }
      if (existing.secondary_image && existing.secondary_image.startsWith('/uploads/')) {
        imagesToRemove.push(path.join(__dirname, '../../', existing.secondary_image));
        const webpPath2 = path.join(__dirname, '../../', existing.secondary_image.replace(/\.(jpg|jpeg|png|gif)$/i, '.webp'));
        imagesToRemove.push(webpPath2);
      }
      imagesToRemove.forEach(p => {
        try {
          if (fs.existsSync(p)) fs.unlinkSync(p);
        } catch (e) {}
      });
    }

    await new Promise((resolve, reject) => {
      db.run('DELETE FROM content', function(err) {
        if (err) reject(err);
        else resolve();
      });
    });

    generateStaticFiles();

    res.json({ success: true, message: '内容已彻底删除' });
  } catch (err) {
    res.status(500).json({ success: false, error: '内容删除失败' });
  }
};
