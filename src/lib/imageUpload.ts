import api, { CloudinarySignatureResponse } from '@/api/client';

export interface UploadedImageInfo {
  url: string;
  publicId?: string;
  fileName: string;
}

export interface BatchUploadProgress {
  completed: number;
  total: number;
  failed: number;
  currentFileName: string;
}

export interface BatchUploadResult {
  uploaded: UploadedImageInfo[];
  failed: Array<{ fileName: string; reason: string }>;
}

const DEFAULT_MAX_DIMENSION = 1920;
const DEFAULT_QUALITY = 0.84;
const SKIP_COMPRESS_UNDER_BYTES = 350 * 1024; // 350 KB
const SERVER_FALLBACK_MAX_BYTES = 3.6 * 1024 * 1024; // Stay safely under Vercel's 4.5MB limit

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    } catch {
      resolve(null);
    }
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

/**
 * Compresses & resizes large phone/camera images in the browser while preserving aspect ratio.
 * Keeps crisp showroom detail (up to 1920px longest edge) while shrinking 6–15MB photos to ~200–600KB.
 */
export async function compressImageForUpload(
  file: File,
  options: { maxDimension?: number; quality?: number; maxBytes?: number } = {}
): Promise<File> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) {
    return file;
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const targetQuality = options.quality ?? DEFAULT_QUALITY;
  const maxBytes = options.maxBytes ?? SERVER_FALLBACK_MAX_BYTES;

  // Already small standard web image — no need to re-encode
  const isWebNative =
    file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';
  if (isWebNative && file.size <= SKIP_COMPRESS_UNDER_BYTES) {
    return file;
  }

  try {
    const img = await loadImageElement(file);
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH) return file;

    let scale = 1;
    const longest = Math.max(origW, origH);
    if (longest > maxDimension) {
      scale = maxDimension / longest;
    }

    let width = Math.max(1, Math.round(origW * scale));
    let height = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    // Prefer WebP if supported (smallest size + high sharpness), fallback to JPEG
    const preferredType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';

    let quality = targetQuality;
    let bestBlob: Blob | null = null;
    let bestType = preferredType;

    for (let attempt = 0; attempt < 4; attempt++) {
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      let blob = await canvasToBlob(canvas, preferredType, quality);
      if (!blob || (preferredType === 'image/webp' && blob.type !== 'image/webp')) {
        blob = await canvasToBlob(canvas, 'image/jpeg', quality);
        bestType = 'image/jpeg';
      } else {
        bestType = preferredType;
      }

      if (!blob) break;
      bestBlob = blob;

      if (blob.size <= maxBytes) {
        break;
      }

      // Still large — step down quality and dimensions gently
      quality = Math.max(0.55, quality - 0.12);
      width = Math.max(800, Math.round(width * 0.8));
      height = Math.max(800, Math.round(height * 0.8));
    }

    if (!bestBlob) return file;

    // Only keep compressed version if it actually reduced size or original was non-web/oversized
    if (bestBlob.size >= file.size && isWebNative && file.size <= maxBytes) {
      return file;
    }

    const ext = bestType === 'image/webp' ? 'webp' : 'jpg';
    return new File([bestBlob], `${baseName}.${ext}`, {
      type: bestType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

async function uploadDirectToCloudinary(
  file: File,
  sig: CloudinarySignatureResponse
): Promise<{ url: string; publicId?: string }> {
  if (!sig.cloudName || !sig.apiKey || !sig.timestamp || !sig.signature || !sig.folder) {
    throw new Error('Incomplete Cloudinary signature');
  }

  const fd = new FormData();
  fd.append('file', file);
  fd.append('api_key', sig.apiKey);
  fd.append('timestamp', String(sig.timestamp));
  fd.append('signature', sig.signature);
  fd.append('folder', sig.folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`;
  const res = await fetch(endpoint, {
    method: 'POST',
    body: fd,
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.secure_url) {
    const msg = json?.error?.message || `Cloudinary upload failed (${res.status})`;
    throw new Error(msg);
  }

  return {
    url: String(json.secure_url),
    publicId: json.public_id ? String(json.public_id) : undefined,
  };
}

async function uploadViaServerFallback(
  file: File,
  fallbackTarget: 'category' | 'product'
): Promise<{ url: string; publicId?: string }> {
  const fd = new FormData();
  fd.append('image', file);

  if (fallbackTarget === 'product') {
    const res = await api.uploadImages(fd);
    const first = Array.isArray(res) ? res[0] : res;
    if (!first?.url) throw new Error('Server upload did not return an image URL');
    return first;
  }

  const res = await api.uploadCategoryCover(fd);
  if (!res?.url) throw new Error('Server upload did not return an image URL');
  return res;
}

async function withOneRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    // Don't retry explicit validation / auth errors
    if (msg.includes('invalid file') || msg.includes('unauthorized') || msg.includes('401')) {
      throw err;
    }
    await new Promise((r) => setTimeout(r, 600));
    return await fn();
  }
}

/**
 * Uploads a single image using:
 * 1. Client-side compression (1920px max, ~200-600KB)
 * 2. Direct signed browser -> Cloudinary upload when configured (bypasses Vercel 4.5MB limit!)
 * 3. Automatic single-file server fallback for local dev without Cloudinary
 */
export async function uploadSingleImageSmart(
  file: File,
  options: {
    folder?: string;
    fallbackTarget?: 'category' | 'product';
    signature?: CloudinarySignatureResponse;
  } = {}
): Promise<UploadedImageInfo> {
  const folder = options.folder || 'lakhalaj_marble';
  const fallbackTarget = options.fallbackTarget || 'category';

  const sig =
    options.signature ??
    (await api.getCloudinarySignature(folder).catch(
      (): CloudinarySignatureResponse => ({ configured: false })
    ));

  const optimizedFile = await compressImageForUpload(file, {
    maxDimension: 1920,
    quality: 0.84,
    // Keep even tighter when falling back through Next.js API route
    maxBytes: sig.configured ? 8 * 1024 * 1024 : SERVER_FALLBACK_MAX_BYTES,
  });

  const uploaded = await withOneRetry(() =>
    sig.configured
      ? uploadDirectToCloudinary(optimizedFile, sig)
      : uploadViaServerFallback(optimizedFile, fallbackTarget)
  );

  return {
    url: uploaded.url,
    publicId: uploaded.publicId,
    fileName: file.name,
  };
}

/**
 * Uploads multiple images concurrently (up to `concurrency` at a time),
 * reporting live progress and preserving all successful uploads even if one file fails.
 */
export async function uploadImagesBatch(
  files: File[],
  options: {
    folder?: string;
    fallbackTarget?: 'category' | 'product';
    concurrency?: number;
    onProgress?: (progress: BatchUploadProgress) => void;
  } = {}
): Promise<BatchUploadResult> {
  if (files.length === 0) {
    return { uploaded: [], failed: [] };
  }

  const folder = options.folder || 'lakhalaj_marble';
  const fallbackTarget = options.fallbackTarget || 'category';
  const concurrency = Math.max(1, Math.min(4, options.concurrency ?? 3));

  // Fetch one shared signed upload token for the batch (valid 1 hour on Cloudinary)
  const signature = await api
    .getCloudinarySignature(folder)
    .catch((): CloudinarySignatureResponse => ({ configured: false }));

  const results: Array<UploadedImageInfo | null> = new Array(files.length).fill(null);
  const failed: Array<{ fileName: string; reason: string }> = [];
  let nextIndex = 0;
  let completed = 0;

  const worker = async () => {
    while (nextIndex < files.length) {
      const idx = nextIndex++;
      const file = files[idx];
      options.onProgress?.({
        completed,
        total: files.length,
        failed: failed.length,
        currentFileName: file.name,
      });

      try {
        const info = await uploadSingleImageSmart(file, {
          folder,
          fallbackTarget,
          signature,
        });
        results[idx] = info;
      } catch (err: any) {
        failed.push({
          fileName: file.name,
          reason: err?.message || 'Upload failed',
        });
      } finally {
        completed++;
        options.onProgress?.({
          completed,
          total: files.length,
          failed: failed.length,
          currentFileName: file.name,
        });
      }
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, files.length) }, () => worker());
  await Promise.all(workers);

  return {
    uploaded: results.filter((item): item is UploadedImageInfo => item !== null),
    failed,
  };
}
