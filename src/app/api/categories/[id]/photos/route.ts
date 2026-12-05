import { NextRequest } from 'next/server';
import DataService from '@/lib/dataService';
import { requireAdmin } from '@/lib/auth';
import { deleteImageAsset, uploadImageFile } from '@/lib/cloudinary';
import { apiError, apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const data = await DataService.getCategoryPhotos(id);
    if (!data) {
      return apiError('Category not found', 404);
    }
    return apiSuccess(data, 'Category photos fetched successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to fetch category photos', 500);
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const category = await DataService.getCategoryById(id);
    if (!category) {
      return apiError('Category not found', 404);
    }

    const formData = await req.formData();
    const files = [
      ...formData.getAll('images'),
      ...formData.getAll('files'),
      ...formData.getAll('image'),
      ...formData.getAll('file'),
    ].filter((item): item is File => item instanceof File && item.size > 0);

    if (files.length === 0) {
      return apiError('Please select at least one image to upload', 400);
    }

    const safeSlug = String(category.slug || 'gallery').replace(/[^a-z0-9_-]/gi, '');
    const folder = `lakhalaj_marble/categories/${safeSlug || 'gallery'}`;

    const uploadedUrls: string[] = [];
    for (const file of files) {
      const uploaded = await uploadImageFile(file, folder);
      if (uploaded.url) {
        uploadedUrls.push(uploaded.url);
      }
    }

    if (uploadedUrls.length === 0) {
      return apiError('No valid images were uploaded', 400);
    }

    await DataService.addCategoryImages(category.id, uploadedUrls);
    const updatedData = await DataService.getCategoryPhotos(category.id);

    return apiSuccess(
      {
        category: updatedData?.category || category,
        photos: updatedData?.photos || [],
        uploadedUrls,
      },
      `${uploadedUrls.length} photo${uploadedUrls.length > 1 ? 's' : ''} uploaded to ${category.name}`,
      201
    );
  } catch (err: any) {
    return apiError(err?.message || 'Failed to upload category photos', 400);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const imageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : '';

    if (!imageUrl) {
      return apiError('imageUrl is required', 400);
    }

    const category = await DataService.getCategoryById(id);
    if (!category) {
      return apiError('Category not found', 404);
    }

    await DataService.removeCategoryImage(category.id, imageUrl);
    await deleteImageAsset(undefined, imageUrl).catch(() => {});

    const updatedData = await DataService.getCategoryPhotos(category.id);
    return apiSuccess(
      {
        category: updatedData?.category || category,
        photos: updatedData?.photos || [],
      },
      'Photo removed from category'
    );
  } catch (err: any) {
    return apiError(err?.message || 'Failed to delete category photo', 400);
  }
}
