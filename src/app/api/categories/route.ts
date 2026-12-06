import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import DataService from '@/lib/dataService';
import { requireAdmin } from '@/lib/auth';
import { uploadImageFile } from '@/lib/cloudinary';
import { apiError, apiSuccess, isSafeUrl } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  try {
    const categories = await DataService.getCategories();
    return apiSuccess(categories, 'Categories fetched successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to load categories', 500);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const contentType = req.headers.get('content-type') || '';
    let name = '';
    let nameHi = '';
    let description = '';
    let coverImage = '';
    let cloudinaryPublicId = '';
    let order = 0;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      name = String(formData.get('name') || '').trim();
      nameHi = String(formData.get('nameHi') || '').trim();
      description = String(formData.get('description') || '').trim();
      order = Number(formData.get('order') || 0);
      coverImage = String(formData.get('coverImage') || '').trim();

      const coverFile = formData.get('coverImageFile') || formData.get('image');
      if (coverFile instanceof File && coverFile.size > 0) {
        const uploaded = await uploadImageFile(coverFile, 'lakhalaj_marble/categories');
        coverImage = uploaded.url;
        cloudinaryPublicId = uploaded.publicId || '';
      }
    } else {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') {
        return apiError('Invalid request payload', 400);
      }
      name = typeof body.name === 'string' ? body.name.trim() : '';
      nameHi = typeof body.nameHi === 'string' ? body.nameHi.trim() : '';
      description = typeof body.description === 'string' ? body.description.trim() : '';
      coverImage = typeof body.coverImage === 'string' ? body.coverImage.trim() : '';
      cloudinaryPublicId =
        typeof body.cloudinaryPublicId === 'string' ? body.cloudinaryPublicId.trim() : '';
      order = Number(body.order) || 0;
    }

    if (!name) {
      return apiError('Category name is required', 400);
    }
    if (coverImage && !isSafeUrl(coverImage)) {
      return apiError('Invalid cover image URL', 400);
    }

    const created = await DataService.createCategory({
      name,
      nameHi,
      description,
      coverImage,
      cloudinaryPublicId,
      order,
    });

    revalidatePath('/', 'layout');
    if (created?.slug) {
      revalidatePath(`/categories/${created.slug}`);
    }

    return apiSuccess(created, 'Category created successfully', 201);
  } catch (err: any) {
    const status = err?.message?.toLowerCase().includes('already exists') ? 409 : 400;
    return apiError(err?.message || 'Failed to create category', status);
  }
}
