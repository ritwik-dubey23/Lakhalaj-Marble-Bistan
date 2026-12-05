import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';

export interface UploadResult {
  url: string;
  publicId?: string;
  format?: string;
  size?: number;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/tiff',
]);

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20MB per image

let configured = false;

function ensureCloudinaryConfig(): boolean {
  if (configured) {
    const cfg = cloudinary.config();
    return !!(cfg.cloud_name && cfg.api_key && cfg.api_secret);
  }

  let cloud_name = process.env.CLOUDINARY_CLOUD_NAME || '';
  let api_key = process.env.CLOUDINARY_API_KEY || '';
  let api_secret = process.env.CLOUDINARY_API_SECRET || '';
  const cloudinaryUrl = process.env.CLOUDINARY_URL || '';

  if (cloudinaryUrl) {
    const match = cloudinaryUrl.match(/^cloudinary:\/\/([^:]+):([^@]+)@([^/\s?#]+)/);
    if (match) {
      api_key = api_key || match[1];
      api_secret = api_secret || match[2];
      cloud_name = cloud_name || match[3];
    }
  }

  if (cloud_name && api_key && api_secret) {
    cloudinary.config({
      cloud_name,
      api_key,
      api_secret,
      secure: true,
    });
    configured = true;
    return true;
  }

  return false;
}

export function isCloudinaryConfigured(): boolean {
  return ensureCloudinaryConfig();
}

export function validateImageFile(file: File): void {
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error(
      'Invalid file type. Only JPEG, PNG, WEBP, AVIF, and TIFF images are permitted.'
    );
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size exceeds the 20MB limit.');
  }
}

export async function uploadImageFile(
  file: File,
  folder: string = 'lakhalaj_marble'
): Promise<UploadResult> {
  validateImageFile(file);

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (ensureCloudinaryConfig()) {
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
        reject(new Error(streamErr?.message || 'Cloudinary upload stream failed'));
      });

      uploadStream.end(buffer);
    });
  }

  // On Vercel without Cloudinary configured, fail loudly rather than writing to ephemeral disk
  if (process.env.VERCEL) {
    throw new Error(
      'Cloudinary is not configured. Please set CLOUDINARY_URL in Vercel Environment Variables.'
    );
  }

  // Local dev fallback with strict path confinement
  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const timestamp = Date.now();
  const baseName = path.basename(file.name || 'image.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
  const filename = `${timestamp}_${baseName}`;
  const targetPath = path.resolve(uploadsDir, filename);

  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    throw new Error('Invalid upload filename');
  }

  await fs.promises.writeFile(targetPath, buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: `local_${filename}`,
    format: path.extname(filename).replace('.', ''),
    size: file.size,
  };
}

export async function deleteImageAsset(publicId?: string, url?: string): Promise<boolean> {
  if (!publicId && !url) return false;

  try {
    if (url && (url.includes('googleusercontent.com') || url.includes('unsplash.com'))) {
      return false;
    }

    let resolvedPublicId = publicId;
    if (!resolvedPublicId && url && url.includes('res.cloudinary.com')) {
      const match = url.match(/\/upload\/(?:v\d+\/)?([^.]+)/);
      if (match) {
        resolvedPublicId = match[1];
      }
    }

    if (resolvedPublicId && !resolvedPublicId.startsWith('local_') && ensureCloudinaryConfig()) {
      const result = await cloudinary.uploader.destroy(resolvedPublicId);
      return result.result === 'ok';
    }

    // Local file cleanup (strictly confined inside public/uploads)
    if (!process.env.VERCEL) {
      const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
      const rawName = resolvedPublicId?.startsWith('local_')
        ? resolvedPublicId.replace('local_', '')
        : url && url.startsWith('/uploads/')
        ? path.basename(url)
        : null;

      if (rawName) {
        const safeName = path.basename(rawName);
        const localPath = path.resolve(uploadsDir, safeName);
        if (localPath.startsWith(uploadsDir + path.sep) && fs.existsSync(localPath)) {
          await fs.promises.unlink(localPath);
          return true;
        }
      }
    }

    return false;
  } catch (err: any) {
    console.warn(`Could not delete asset (${publicId || url}):`, err?.message);
    return false;
  }
}
