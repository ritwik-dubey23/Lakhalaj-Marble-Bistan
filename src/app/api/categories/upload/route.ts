import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { uploadImageFile } from '@/lib/cloudinary';
import { apiError, apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get('image') || formData.get('coverImage') || formData.get('file');

    if (!(file instanceof File) || file.size === 0) {
      return apiError('No image file uploaded', 400);
    }

    const result = await uploadImageFile(file, 'lakhalaj_marble/categories');
    return apiSuccess(result, 'Category image uploaded successfully', 201);
  } catch (err: any) {
    return apiError(err?.message || 'Failed to upload category image', 400);
  }
}
