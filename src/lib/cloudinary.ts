import crypto from 'crypto';
import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

export interface UploadResult {
  url: string;
  publicId?: string;
  format?: string;
  size?: number;
}

export interface SignedUploadParams {
  configured: boolean;
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder?: string;
}

interface ResolvedCloudinaryCreds {
  cloud_name: string;
  api_key: string;
  api_secret: string;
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

const CLOUDINARY_URL_REGEX = /^cloudinary:\/\/([^:@/\s]+):([^@/\s]+)@([^/\s?#]+)/;

let cachedClient: any = null;
let configured = false;

function resolveCloudinaryCredentials(): ResolvedCloudinaryCreds | null {
  let cloud_name = (process.env.CLOUDINARY_CLOUD_NAME || '').trim().replace(/^['"]|['"]$/g, '');
  let api_key = (process.env.CLOUDINARY_API_KEY || '').trim().replace(/^['"]|['"]$/g, '');
  let api_secret = (process.env.CLOUDINARY_API_SECRET || '').trim().replace(/^['"]|['"]$/g, '');
  const rawUrl = (process.env.CLOUDINARY_URL || '').trim().replace(/^['"]|['"]$/g, '');

  if (rawUrl) {
    const match = rawUrl.match(CLOUDINARY_URL_REGEX);
    if (match) {
      api_key = api_key || decodeURIComponent(match[1]);
      api_secret = api_secret || decodeURIComponent(match[2]);
      cloud_name = cloud_name || decodeURIComponent(match[3]);
    }
  }

  if (cloud_name && api_key && api_secret) {
    return { cloud_name, api_key, api_secret };
  }

  return null;
}

function getCloudinaryClient(): any | null {
  const creds = resolveCloudinaryCredentials();
  if (!creds) return null;

  if (cachedClient && configured) {
    return cachedClient;
  }

  try {
    // Guard against malformed CLOUDINARY_URL crashing the cloudinary SDK on require()
    const rawUrl = process.env.CLOUDINARY_URL;
    const isValidUrl = typeof rawUrl === 'string' && CLOUDINARY_URL_REGEX.test(rawUrl.trim());
    if (rawUrl && !isValidUrl) {
      delete process.env.CLOUDINARY_URL;
    }

    const req = createRequire(import.meta.url);
    const mod = req('cloudinary');
    const v2 = mod?.v2;
    if (!v2) return null;

    v2.config({
      cloud_name: creds.cloud_name,
      api_key: creds.api_key,
      api_secret: creds.api_secret,
      secure: true,
    });

    cachedClient = v2;
    configured = true;
    return v2;
  } catch (err: any) {
    console.warn('Cloudinary SDK initialization skipped:', err?.message);
    return null;
  }
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(resolveCloudinaryCredentials());
}

export function sanitizeCloudinaryFolder(rawFolder?: string): string {
  const cleaned = String(rawFolder || 'lakhalaj_marble')
    .trim()
    .replace(/[^a-zA-Z0-9/_-]/g, '')
    .replace(/\/+/g, '/')
    .replace(/^\/|\/$/g, '');
  if (!cleaned.startsWith('lakhalaj_marble')) {
    return 'lakhalaj_marble';
  }
  return cleaned.slice(0, 120);
}

/**
 * Generates a short-lived signed upload payload so the authenticated admin browser
 * can upload images directly to Cloudinary, bypassing Vercel's 4.5MB serverless body limit.
 */
export function createSignedUploadParams(rawFolder?: string): SignedUploadParams {
  const creds = resolveCloudinaryCredentials();
  if (!creds) {
    return { configured: false };
  }

  const folder = sanitizeCloudinaryFolder(rawFolder);
  const timestamp = Math.floor(Date.now() / 1000);

  // Cloudinary standard SHA-1 signature over alphabetically sorted params + api_secret
  const toSign = `folder=${folder}&timestamp=${timestamp}${creds.api_secret}`;
  const signature = crypto.createHash('sha1').update(toSign).digest('hex');

  return {
    configured: true,
    cloudName: creds.cloud_name,
    apiKey: creds.api_key,
    timestamp,
    signature,
    folder,
  };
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

  const client = getCloudinaryClient();
  if (client) {
    return new Promise((resolve, reject) => {
      const uploadStream = client.uploader.upload_stream(
        {
          folder: sanitizeCloudinaryFolder(folder),
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff'],
          quality: 'auto:good',
          fetch_format: 'auto',
        },
        (error: any, result: any) => {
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
      'Cloudinary is not configured. Please set CLOUDINARY_URL (or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) in Vercel Environment Variables.'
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

    const client = getCloudinaryClient();
    if (resolvedPublicId && !resolvedPublicId.startsWith('local_') && client) {
      const result = await client.uploader.destroy(resolvedPublicId);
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
