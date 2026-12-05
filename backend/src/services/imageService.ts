import fs from 'fs';
import path from 'path';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

export interface UploadResult {
  url: string;
  publicId?: string;
  format?: string;
  size?: number;
}

const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export class ImageService {
  /**
   * Upload image buffer or file path
   */
  static async uploadImage(
    file: Express.Multer.File,
    folder: string = 'lakhalaj_marble'
  ): Promise<UploadResult> {
    if (!file) {
      throw new Error('No file provided for upload');
    }

    // If Cloudinary is configured with valid credentials, upload directly to Cloudinary
    if (isCloudinaryConfigured()) {
      return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: 'image',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff'],
          },
          (error, result) => {
            if (error || !result) {
              return reject(new Error(error?.message || 'Cloudinary upload failed'));
            }
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              format: result.format,
              size: result.bytes,
            });
          }
        );

        uploadStream.on('error', (streamErr: any) => {
          reject(new Error(streamErr?.message || 'Cloudinary upload stream encountered an error'));
        });

        uploadStream.end(file.buffer);
      });
    }

    // Local file storage fallback when Cloudinary is not configured
    const timestamp = Date.now();
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    const filename = `${timestamp}_${cleanName}`;
    const targetPath = path.join(UPLOADS_DIR, filename);

    await fs.promises.writeFile(targetPath, file.buffer);

    return {
      url: `/uploads/${filename}`,
      publicId: `local_${filename}`,
      format: path.extname(filename).replace('.', ''),
      size: file.size,
    };
  }

  /**
   * Delete image from Cloudinary or local file system
   */
  static async deleteImage(publicId?: string, url?: string): Promise<boolean> {
    if (!publicId && !url) return false;

    try {
      // Don't delete sample/placeholder images or Google hosted images
      if (url && (url.includes('googleusercontent.com') || url.includes('unsplash.com'))) {
        return false;
      }

      let resolvedPublicId = publicId;
      if (!resolvedPublicId && url && url.includes('res.cloudinary.com')) {
        const match = url.match(/\/upload\/(?:v\d+\/)?([^\.]+)/);
        if (match) {
          resolvedPublicId = match[1];
        }
      }

      if (resolvedPublicId && !resolvedPublicId.startsWith('local_') && isCloudinaryConfigured()) {
        const result = await cloudinary.uploader.destroy(resolvedPublicId);
        return result.result === 'ok';
      }

      // Check if local file
      const filename = resolvedPublicId?.startsWith('local_')
        ? resolvedPublicId.replace('local_', '')
        : url ? path.basename(url) : null;

      if (filename) {
        const localPath = path.join(UPLOADS_DIR, filename);
        if (fs.existsSync(localPath)) {
          await fs.promises.unlink(localPath);
          return true;
        }
      }
      return false;
    } catch (err: any) {
      console.warn(`Could not delete asset (${publicId || url}):`, err.message);
      return false;
    }
  }
}

export default ImageService;
