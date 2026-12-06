import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import DataService from '@/lib/dataService';
import { requireAdmin } from '@/lib/auth';
import { deleteImageAsset, uploadImageFile } from '@/lib/cloudinary';
import { apiError, apiSuccess, isSafeUrl } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const category = await DataService.getCategoryById(id);
    if (!category) {
      return apiError('Category not found', 404);
    }
    return apiSuccess(category, 'Category fetched successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to fetch category', 500);
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const existing = await DataService.getCategoryById(id);
    if (!existing) {
      return apiError('Category not found', 404);
    }

    const contentType = req.headers.get('content-type') || '';
    const updatePayload: Record<string, any> = {};

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      if (formData.has('name')) updatePayload.name = String(formData.get('name') || '').trim();
      if (formData.has('nameHi')) updatePayload.nameHi = String(formData.get('nameHi') || '').trim();
      if (formData.has('description'))
        updatePayload.description = String(formData.get('description') || '').trim();
      if (formData.has('order')) updatePayload.order = Number(formData.get('order') || 0);
      if (formData.has('coverImage'))
        updatePayload.coverImage = String(formData.get('coverImage') || '').trim();

      const coverFile = formData.get('coverImageFile') || formData.get('image');
      if (coverFile instanceof File && coverFile.size > 0) {
        const uploaded = await uploadImageFile(coverFile, 'lakhalaj_marble/categories');
        updatePayload.coverImage = uploaded.url;
        updatePayload.cloudinaryPublicId = uploaded.publicId || '';
      }
    } else {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') {
        return apiError('Invalid request payload', 400);
      }
      if (body.name !== undefined) updatePayload.name = String(body.name).trim();
      if (body.nameHi !== undefined) updatePayload.nameHi = String(body.nameHi).trim();
      if (body.description !== undefined)
        updatePayload.description = String(body.description).trim();
      if (body.coverImage !== undefined) updatePayload.coverImage = String(body.coverImage).trim();
      if (body.cloudinaryPublicId !== undefined)
        updatePayload.cloudinaryPublicId = String(body.cloudinaryPublicId).trim();
      if (body.order !== undefined) updatePayload.order = Number(body.order) || 0;
      if (body.isActive !== undefined) updatePayload.isActive = Boolean(body.isActive);
    }

    if (updatePayload.coverImage && !isSafeUrl(updatePayload.coverImage)) {
      return apiError('Invalid cover image URL', 400);
    }

    const updated = await DataService.updateCategory(id, updatePayload);
    if (!updated) {
      return apiError('Category not found', 404);
    }

    if (
      updatePayload.coverImage &&
      existing.coverImage &&
      updatePayload.coverImage !== existing.coverImage
    ) {
      await deleteImageAsset(existing.cloudinaryPublicId, existing.coverImage).catch(() => {});
    }

    revalidatePath('/', 'layout');
    if (existing?.slug) revalidatePath(`/categories/${existing.slug}`);
    if (updated?.slug) revalidatePath(`/categories/${updated.slug}`);

    return apiSuccess(updated, 'Category updated successfully');
  } catch (err: any) {
    const status = err?.message?.toLowerCase().includes('already exists') ? 409 : 400;
    return apiError(err?.message || 'Failed to update category', status);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const existing = await DataService.getCategoryById(id);
    if (!existing) {
      return apiError('Category not found', 404);
    }

    const body = await req.json().catch(() => ({}));
    const photoAction: 'move' | 'delete' =
      body && body.photoAction === 'delete' ? 'delete' : 'move';
    const targetCategoryId =
      body && typeof body.targetCategoryId === 'string' ? body.targetCategoryId.trim() : '';

    const result = await DataService.deleteCategory(id, { photoAction, targetCategoryId });

    if (existing.coverImage) {
      await deleteImageAsset(existing.cloudinaryPublicId, existing.coverImage).catch(() => {});
    }
    if (photoAction === 'delete' && Array.isArray(result.removedUrls)) {
      for (const url of result.removedUrls) {
        await deleteImageAsset(undefined, url).catch(() => {});
      }
    }

    revalidatePath('/', 'layout');
    if (existing?.slug) revalidatePath(`/categories/${existing.slug}`);

    return apiSuccess(
      {
        success: result.success,
        reallocatedCount: result.reallocatedCount,
        deletedPhotosCount: result.deletedPhotosCount,
      },
      'Category deleted successfully'
    );
  } catch (err: any) {
    return apiError(err?.message || 'Failed to delete category', 400);
  }
}
