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

async function isImageSharedByOtherProducts(url: string, excludeProductId: string): Promise<boolean> {
  const allRes = await DataService.getProducts({ limit: 10000 });
  return allRes.products.some((p: any) => {
    if (p.id === excludeProductId || p._id === excludeProductId) return false;
    if (p.imageUrl === url) return true;
    return Array.isArray(p.images) && p.images.includes(url);
  });
}

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const product = await DataService.getProductById(id);
    if (!product) {
      return apiError('Product not found', 404);
    }
    return apiSuccess(product, 'Product fetched successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to fetch product', 500);
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const existing = await DataService.getProductById(id);
    if (!existing) {
      return apiError('Product not found', 404);
    }

    const contentType = req.headers.get('content-type') || '';
    const updatePayload: Record<string, any> = {};

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      if (formData.has('title')) updatePayload.title = String(formData.get('title') || '').trim();
      if (formData.has('description'))
        updatePayload.description = String(formData.get('description') || '').trim();
      if (formData.has('category'))
        updatePayload.category = String(formData.get('category') || '').trim();
      if (formData.has('categoryName'))
        updatePayload.categoryName = String(formData.get('categoryName') || '').trim();
      if (formData.has('finish'))
        updatePayload.finish = String(formData.get('finish') || '').trim();
      if (formData.has('thickness'))
        updatePayload.thickness = String(formData.get('thickness') || '').trim();
      if (formData.has('origin'))
        updatePayload.origin = String(formData.get('origin') || '').trim();
      if (formData.has('quantity'))
        updatePayload.quantity = String(formData.get('quantity') || '').trim();
      if (formData.has('inStock')) updatePayload.inStock = formData.get('inStock') !== 'false';
      if (formData.has('isFeatured'))
        updatePayload.isFeatured = formData.get('isFeatured') === 'true';

      let currentImages: string[] = Array.isArray(existing.images)
        ? [...existing.images]
        : existing.imageUrl
        ? [existing.imageUrl]
        : [];

      const rawExisting = formData.get('existingImages');
      if (typeof rawExisting === 'string' && rawExisting.trim()) {
        try {
          const parsed = JSON.parse(rawExisting);
          if (Array.isArray(parsed)) {
            currentImages = parsed.filter((u) => typeof u === 'string' && isSafeUrl(u));
          }
        } catch {
          // keep existing
        }
      }

      const newFiles = [
        ...formData.getAll('images'),
        ...formData.getAll('image'),
        ...formData.getAll('files'),
      ].filter((item): item is File => item instanceof File && item.size > 0);

      for (const file of newFiles) {
        const uploaded = await uploadImageFile(file, 'lakhalaj_marble/products');
        currentImages.push(uploaded.url);
      }

      if (currentImages.length > 0) {
        updatePayload.images = currentImages;
        updatePayload.imageUrl = currentImages[0];
      }
    } else {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') {
        return apiError('Invalid product update payload', 400);
      }

      if (body.title !== undefined) updatePayload.title = String(body.title).trim();
      if (body.description !== undefined)
        updatePayload.description = String(body.description).trim();
      if (body.category !== undefined) updatePayload.category = String(body.category).trim();
      if (body.categoryName !== undefined)
        updatePayload.categoryName = String(body.categoryName).trim();
      if (body.finish !== undefined) updatePayload.finish = String(body.finish).trim();
      if (body.thickness !== undefined) updatePayload.thickness = String(body.thickness).trim();
      if (body.origin !== undefined) updatePayload.origin = String(body.origin).trim();
      if (body.quantity !== undefined) updatePayload.quantity = String(body.quantity).trim();
      if (body.inStock !== undefined) updatePayload.inStock = Boolean(body.inStock);
      if (body.isFeatured !== undefined) updatePayload.isFeatured = Boolean(body.isFeatured);
      if (body.cloudinaryPublicId !== undefined)
        updatePayload.cloudinaryPublicId = String(body.cloudinaryPublicId).trim();

      if (Array.isArray(body.images)) {
        const safeImgs = body.images.filter(
          (u: unknown): u is string => typeof u === 'string' && isSafeUrl(u)
        );
        if (safeImgs.length === 0) {
          return apiError('Product must have at least one valid photo', 400);
        }
        updatePayload.images = safeImgs;
        updatePayload.imageUrl =
          typeof body.imageUrl === 'string' && safeImgs.includes(body.imageUrl)
            ? body.imageUrl
            : safeImgs[0];
      } else if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
        if (!isSafeUrl(body.imageUrl)) {
          return apiError('Invalid image URL', 400);
        }
        updatePayload.imageUrl = body.imageUrl.trim();
      }
    }

    const updated = await DataService.updateProduct(id, updatePayload);
    if (!updated) {
      return apiError('Product not found', 404);
    }

    // Clean up any removed images that are not referenced by another product
    if (Array.isArray(updatePayload.images)) {
      const oldImages: string[] = Array.isArray(existing.images)
        ? existing.images
        : existing.imageUrl
        ? [existing.imageUrl]
        : [];
      const removedImages = oldImages.filter((url) => !updatePayload.images.includes(url));
      for (const removedUrl of removedImages) {
        const shared = await isImageSharedByOtherProducts(removedUrl, id);
        if (!shared) {
          await deleteImageAsset(undefined, removedUrl).catch(() => {});
        }
      }
    }

    revalidatePath('/', 'layout');
    return apiSuccess(updated, 'Product updated successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to update product', 400);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const deleted = await DataService.deleteProduct(id);
    if (!deleted) {
      return apiError('Product not found', 404);
    }

    const urlsToClean = new Set<string>();
    if (deleted.imageUrl) urlsToClean.add(deleted.imageUrl);
    if (Array.isArray(deleted.images)) {
      deleted.images.forEach((u: string) => u && urlsToClean.add(u));
    }

    for (const url of urlsToClean) {
      const shared = await isImageSharedByOtherProducts(url, id);
      if (!shared) {
        await deleteImageAsset(
          url === deleted.imageUrl ? deleted.cloudinaryPublicId : undefined,
          url
        ).catch(() => {});
      }
    }

    revalidatePath('/', 'layout');
    return apiSuccess(deleted, 'Product deleted successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to delete product', 400);
  }
}
