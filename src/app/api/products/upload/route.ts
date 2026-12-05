import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { uploadImageFile } from '@/lib/cloudinary';
import { apiError, apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const formData = await req.formData();
    const files = [
      ...formData.getAll('images'),
      ...formData.getAll('image'),
      ...formData.getAll('files'),
      ...formData.getAll('file'),
    ].filter((item): item is File => item instanceof File && item.size > 0);

    if (files.length === 0) {
      return apiError('No image files were provided for upload', 400);
    }

    const results = [];
    for (const file of files) {
      const uploaded = await uploadImageFile(file, 'lakhalaj_marble/products');
      results.push(uploaded);
    }

    if (results.length === 1) {
      return apiSuccess(results[0], 'Image uploaded successfully', 201);
    }

    return apiSuccess(results, `${results.length} images uploaded successfully`, 201);
  } catch (err: any) {
    return apiError(err?.message || 'Failed to upload product images', 400);
  }
}
