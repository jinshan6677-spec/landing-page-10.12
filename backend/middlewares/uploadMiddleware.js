const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const imageOptimizer = require('../utils/imageOptimizer');

// 文件上传配置
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, './uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

// 文件上传中间件
const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    // 只允许图片文件
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('只允许上传图片文件'));
    }
    cb(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 限制5MB
  }
});

// 图片优化中间件
const optimizeImages = async (req, res, next) => {
  if (!req.files && !req.file) {
    return next();
  }

  try {
    const files = req.files || (req.file ? [req.file] : []);
    const optimizedFiles = [];

    for (const file of files) {
      if (file.mimetype.startsWith('image/')) {
        const originalPath = file.path;
        const originalSize = file.size; // 保存原始文件大小
        const parsed = path.parse(originalPath);
        const webpPath = path.join(parsed.dir, `${parsed.name}.webp`);

        // 判断是否为头像（基于字段名或路径）
        const isAvatar = file.fieldname === 'avatar' || originalPath.includes('avatar');

        let result;
        if (isAvatar) {
          result = await imageOptimizer.optimizeAvatar(originalPath, webpPath);
        } else {
          result = await imageOptimizer.optimizeMainImage(originalPath, webpPath);
        }

        if (result.success) {
          // 删除原始文件
          await fs.unlink(originalPath);

          // 更新文件信息
          file.path = result.optimizedPath;
          file.filename = path.basename(result.optimizedPath);
          file.mimetype = 'image/webp';
          file.size = result.size;

          optimizedFiles.push({
            ...file,
            originalSize: originalSize,
            compressionRatio: originalSize ? (result.size / originalSize) : 1
          });
        } else {
          optimizedFiles.push(file);
        }
      } else {
        optimizedFiles.push(file);
      }
    }

    if (req.files) {
      req.files = optimizedFiles;
    } else if (req.file) {
      req.file = optimizedFiles[0];
    }

    next();
  } catch (error) {
    console.error('Image optimization middleware error:', error);
    next();
  }
};

// 错误处理中间件
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    // Multer错误
    return res.status(400).json({
      error: err.code === 'LIMIT_FILE_SIZE'
        ? '文件大小超过5MB限制'
        : '文件上传错误'
    });
  } else if (err) {
    // 其他错误
    return res.status(500).json({ error: err.message });
  }
  next();
};

module.exports = {
  upload,
  optimizeImages,
  handleUploadError
};