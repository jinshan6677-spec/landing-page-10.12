const fs = require('fs').promises;
const path = require('path');
const imageOptimizer = require('../utils/imageOptimizer');

class BatchImageOptimizer {
    constructor() {
        this.uploadsDir = path.join(__dirname, '../uploads');
        this.frontendImagesDir = path.join(__dirname, '../../frontend/static/images');
        this.supportedExtensions = ['.jpg', '.jpeg', '.png', '.gif'];
        this.stats = {
            processed: 0,
            optimized: 0,
            failed: 0,
            totalOriginalSize: 0,
            totalOptimizedSize: 0,
            errors: []
        };
    }

    async optimizeDirectory(dirPath, imageType = 'main') {
        try {
            console.log(`\n🔍 扫描目录: ${dirPath}`);

            const files = await fs.readdir(dirPath);
            const imageFiles = files.filter(file => {
                const ext = path.extname(file).toLowerCase();
                return this.supportedExtensions.includes(ext);
            });

            console.log(`📂 找到 ${imageFiles.length} 个图片文件`);

            for (const file of imageFiles) {
                const inputPath = path.join(dirPath, file);
                const parsed = path.parse(file);
                const webpPath = path.join(dirPath, `${parsed.name}.webp`);

                // 跳过已存在的WebP文件
                try {
                    await fs.access(webpPath);
                    console.log(`⏭️  跳过已存在的WebP文件: ${file}`);
                    continue;
                } catch (e) {
                    // 文件不存在，继续处理
                }

                console.log(`🖼️  正在优化: ${file}`);
                this.stats.processed++;

                try {
                    // 获取原始文件大小
                    const originalStats = await fs.stat(inputPath);
                    this.stats.totalOriginalSize += originalStats.size;

                    let result;
                    if (imageType === 'avatar') {
                        result = await imageOptimizer.optimizeAvatar(inputPath, webpPath);
                    } else {
                        result = await imageOptimizer.optimizeMainImage(inputPath, webpPath);
                    }

                    if (result.success) {
                        this.stats.optimized++;
                        this.stats.totalOptimizedSize += result.size;

                        const compressionRatio = ((originalStats.size - result.size) / originalStats.size * 100).toFixed(1);
                        console.log(`✅ 优化成功: ${file} -> ${path.basename(result.optimizedPath)}`);
                        console.log(`   原大小: ${this.formatBytes(originalStats.size)} -> 新大小: ${this.formatBytes(result.size)}`);
                        console.log(`   压缩率: ${compressionRatio}%`);

                        // 可选：删除原始文件
                        if (process.env.DELETE_ORIGINAL === 'true') {
                            await fs.unlink(inputPath);
                            console.log(`🗑️  删除原始文件: ${file}`);
                        }
                    } else {
                        this.stats.failed++;
                        this.stats.errors.push({
                            file: file,
                            error: result.error
                        });
                        console.log(`❌ 优化失败: ${file} - ${result.error}`);
                    }
                } catch (error) {
                    this.stats.failed++;
                    this.stats.errors.push({
                        file: file,
                        error: error.message
                    });
                    console.log(`❌ 处理失败: ${file} - ${error.message}`);
                }
            }
        } catch (error) {
            console.error(`❌ 目录扫描失败: ${dirPath} - ${error.message}`);
        }
    }

    async optimizeAll() {
        console.log('🚀 开始批量优化现有图片...\n');

        const startTime = Date.now();

        // 优化后端上传的图片
        console.log('1️⃣ 优化后端上传图片...');
        await this.optimizeDirectory(this.uploadsDir, 'main');

        // 优化前端静态图片
        console.log('\n2️⃣ 优化前端静态图片...');
        try {
            await fs.access(this.frontendImagesDir);
            await this.optimizeDirectory(this.frontendImagesDir, 'main');
        } catch (e) {
            console.log('📁 前端静态图片目录不存在，跳过...');
        }

        const endTime = Date.now();
        const duration = ((endTime - startTime) / 1000).toFixed(2);

        this.printSummary(duration);
    }

    printSummary(duration) {
        console.log('\n' + '='.repeat(50));
        console.log('📊 批量优化完成统计');
        console.log('='.repeat(50));
        console.log(`⏱️  总耗时: ${duration}秒`);
        console.log(`📁 处理文件: ${this.stats.processed}个`);
        console.log(`✅ 优化成功: ${this.stats.optimized}个`);
        console.log(`❌ 优化失败: ${this.stats.failed}个`);

        if (this.stats.totalOriginalSize > 0) {
            const totalSavings = this.stats.totalOriginalSize - this.stats.totalOptimizedSize;
            const savingsPercentage = (totalSavings / this.stats.totalOriginalSize * 100).toFixed(1);

            console.log(`💾 原始大小: ${this.formatBytes(this.stats.totalOriginalSize)}`);
            console.log(`💾 优化后大小: ${this.formatBytes(this.stats.totalOptimizedSize)}`);
            console.log(`💰 节省空间: ${this.formatBytes(totalSavings)} (${savingsPercentage}%)`);
        }

        if (this.stats.errors.length > 0) {
            console.log('\n❌ 错误详情:');
            this.stats.errors.forEach(error => {
                console.log(`   - ${error.file}: ${error.error}`);
            });
        }

        console.log('\n🎉 批量优化任务完成！');
    }

    formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';

        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    async createResponsiveVariants(inputDir) {
        console.log('\n📱 创建响应式图片变体...');

        try {
            const files = await fs.readdir(inputDir);
            const webpFiles = files.filter(file =>
                path.extname(file).toLowerCase() === '.webp'
            );

            const responsiveDir = path.join(inputDir, 'responsive');
            await fs.mkdir(responsiveDir, { recursive: true });

            for (const file of webpFiles) {
                const inputPath = path.join(inputDir, file);
                console.log(`📐 创建响应式变体: ${file}`);

                await imageOptimizer.generateResponsiveImages(
                    inputPath,
                    responsiveDir,
                    [400, 800, 1200]
                );
            }

            console.log(`✅ 响应式变体创建完成，保存至: ${responsiveDir}`);
        } catch (error) {
            console.error(`❌ 创建响应式变体失败: ${error.message}`);
        }
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    const optimizer = new BatchImageOptimizer();

    (async () => {
        try {
            await optimizer.optimizeAll();

            // 可选：创建响应式图片变体
            if (process.env.CREATE_RESPONSIVE === 'true') {
                await optimizer.createResponsiveVariants(optimizer.uploadsDir);
                await optimizer.createResponsiveVariants(optimizer.frontendImagesDir);
            }
        } catch (error) {
            console.error('❌ 批量优化过程中发生错误:', error);
            process.exit(1);
        }
    })();
}

module.exports = BatchImageOptimizer;