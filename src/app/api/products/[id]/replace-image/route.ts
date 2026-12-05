import { NextRequest } from 'next/server';
import DataService from '@/lib/dataService';
import { requireAdmin } from '@/lib/auth';
import { deleteImageAsset, uploadImageFile } from '@/lib/cloudinary';
import { apiError, apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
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

    const formData = await req.formData();
    const file = formData.get('image') || formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return apiError('Replacement image file is required', 400);
    }

    const uploaded = await uploadImageFile(file, 'lakhalaj_marble/products');
    const existingImages: string[] = Array.isArray(existing.images)
      ? [...existing.images]
      : existing.imageUrl
      ? [existing.imageUrl]
      : [];

    const oldPrimary = existing.imageUrl || existingImages[0];
    const nextImages =
      existingImages.length > 0
        ? [uploaded.url, ...existingImages.slice(1)]
        : [uploaded.url];

    const updated = await DataService.updateProduct(id, {
      imageUrl: uploaded.url,
      images: nextImages,
      cloudinaryPublicId: uploaded.publicId || '',
    });

    if (oldPrimary && oldPrimary !== uploaded.url) {
      const allRes = await DataService.getProducts({ limit: 10000 });
      const shared = allRes.products.some(
        (p: any) =>
          p.id !== id &&
          (p.imageUrl === oldPrimary || (Array.isArray(p.images) && p.images.includes(oldPrimary)))
      );
      if (!shared) {
        await deleteImageAsset(existing.cloudinaryPublicId, oldPrimary).catch(() => {});
      }
    }

    return apiSuccess(updated, 'Product image replaced successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to replace product image', 400);
  }
}
