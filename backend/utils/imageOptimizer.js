const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

class ImageOptimizer {
    constructor() {
        this.supportedFormats = ['jpg', 'jpeg', 'png', 'gif'];
        this.webpQuality = 80;
        this.avatarSize = { width: 150, height: 150 };
        this.mainImageMaxWidth = 1200;
    }

    async optimizeImage(inputPath, outputPath = null, options = {}) {
        try {
            const {
                format = 'webp',
                quality = this.webpQuality,
                resize = null,
                maintainAspectRatio = true
            } = options;

            if (!outputPath) {
                const parsed = path.parse(inputPath);
                outputPath = path.join(parsed.dir, `${parsed.name}.webp`);
            }

            let sharpInstance = sharp(inputPath);

            if (resize) {
                if (maintainAspectRatio) {
                    sharpInstance = sharpInstance.resize(resize.width, resize.height, {
                        fit: 'inside',
                        withoutEnlargement: true
                    });
                } else {
                    sharpInstance = sharpInstance.resize(resize.width, resize.height);
                }
            }

            const buffer = await sharpInstance
                .webp({ quality })
                .toBuffer();

            await fs.writeFile(outputPath, buffer);

            const stats = await fs.stat(outputPath);

            return {
                success: true,
                originalPath: inputPath,
                optimizedPath: outputPath,
                size: stats.size,
                format: 'webp'
            };
        } catch (error) {
            console.error('Image optimization error:', error);
            return {
                success: false,
                error: error.message,
                originalPath: inputPath
            };
        }
    }

    async optimizeAvatar(inputPath, outputPath = null) {
        return await this.optimizeImage(inputPath, outputPath, {
            resize: this.avatarSize,
            quality: 85,
            maintainAspectRatio: false
        });
    }

    async optimizeMainImage(inputPath, outputPath = null) {
        return await this.optimizeImage(inputPath, outputPath, {
            resize: { width: this.mainImageMaxWidth },
            quality: this.webpQuality,
            maintainAspectRatio: true
        });
    }

    async batchOptimize(inputDir, outputDir = null, imageType = 'main') {
        try {
            const files = await fs.readdir(inputDir);
            const results = [];

            for (const file of files) {
                const ext = path.extname(file).toLowerCase().slice(1);

                if (this.supportedFormats.includes(ext)) {
                    const inputPath = path.join(inputDir, file);
                    const outputFile = `${path.parse(file).name}.webp`;
                    const outputPath = outputDir ?
                        path.join(outputDir, outputFile) :
                        path.join(inputDir, outputFile);

                    let result;
                    if (imageType === 'avatar') {
                        result = await this.optimizeAvatar(inputPath, outputPath);
                    } else {
                        result = await this.optimizeMainImage(inputPath, outputPath);
                    }

                    results.push(result);
                }
            }

            return results;
        } catch (error) {
            console.error('Batch optimization error:', error);
            return [{
                success: false,
                error: error.message
            }];
        }
    }

    async getImageInfo(imagePath) {
        try {
            const metadata = await sharp(imagePath).metadata();
            const stats = await fs.stat(imagePath);

            return {
                width: metadata.width,
                height: metadata.height,
                format: metadata.format,
                size: stats.size,
                density: metadata.density
            };
        } catch (error) {
            console.error('Get image info error:', error);
            return null;
        }
    }

    generateResponsiveImages(inputPath, outputDir, sizes = [400, 800, 1200]) {
        return Promise.all(sizes.map(async (width) => {
            const parsed = path.parse(inputPath);
            const outputPath = path.join(outputDir, `${parsed.name}_${width}w.webp`);

            return await this.optimizeImage(inputPath, outputPath, {
                resize: { width },
                quality: this.webpQuality,
                maintainAspectRatio: true
            });
        }));
    }
}

module.exports = new ImageOptimizer();