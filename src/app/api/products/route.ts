import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import DataService from '@/lib/dataService';
import { requireAdmin } from '@/lib/auth';
import { uploadImageFile } from '@/lib/cloudinary';
import { apiError, apiSuccess, isSafeUrl } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category') || undefined;
    const search = searchParams.get('search') || undefined;
    const finish = searchParams.get('finish') || undefined;
    const page = searchParams.get('page') ? Number(searchParams.get('page')) : undefined;
    const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : undefined;

    const result = await DataService.getProducts({
      category,
      search,
      finish,
      page,
      limit,
    });

    return apiSuccess(result.products, 'Products fetched successfully', 200, {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    });
  } catch (err: any) {
    return apiError(err?.message || 'Failed to load products', 500);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const contentType = req.headers.get('content-type') || '';
    let title = '';
    let description = '';
    let category = '';
    let categoryName = '';
    let finish = 'Polished';
    let thickness = '18mm';
    let origin = 'Bistan Yard';
    let quantity = '';
    let inStock = true;
    let isFeatured = false;
    let imageUrl = '';
    let images: string[] = [];
    let cloudinaryPublicId = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      title = String(formData.get('title') || '').trim();
      description = String(formData.get('description') || '').trim();
      category = String(formData.get('category') || '').trim();
      categoryName = String(formData.get('categoryName') || '').trim();
      finish = String(formData.get('finish') || 'Polished').trim();
      thickness = String(formData.get('thickness') || '18mm').trim();
      origin = String(formData.get('origin') || 'Bistan Yard').trim();
      quantity = String(formData.get('quantity') || '').trim();
      inStock = formData.get('inStock') !== 'false';
      isFeatured = formData.get('isFeatured') === 'true';

      const rawExisting = formData.get('images');
      if (typeof rawExisting === 'string' && rawExisting.trim()) {
        try {
          const parsed = JSON.parse(rawExisting);
          if (Array.isArray(parsed)) {
            images = parsed.filter((u) => typeof u === 'string' && isSafeUrl(u));
          }
        } catch {
          if (isSafeUrl(rawExisting)) images.push(rawExisting.trim());
        }
      }

      const rawUrl = formData.get('imageUrl');
      if (typeof rawUrl === 'string' && rawUrl.trim() && isSafeUrl(rawUrl)) {
        imageUrl = rawUrl.trim();
        if (!images.includes(imageUrl)) images.unshift(imageUrl);
      }

      const fileEntries = [
        ...formData.getAll('images'),
        ...formData.getAll('image'),
        ...formData.getAll('files'),
      ].filter((item): item is File => item instanceof File && item.size > 0);

      for (const file of fileEntries) {
        const uploaded = await uploadImageFile(file, 'lakhalaj_marble/products');
        images.push(uploaded.url);
        if (!cloudinaryPublicId && uploaded.publicId) {
          cloudinaryPublicId = uploaded.publicId;
        }
      }

      if (!imageUrl && images.length > 0) {
        imageUrl = images[0];
      }
    } else {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') {
        return apiError('Invalid product payload', 400);
      }
      title = typeof body.title === 'string' ? body.title.trim() : '';
      description = typeof body.description === 'string' ? body.description.trim() : '';
      category = typeof body.category === 'string' ? body.category.trim() : '';
      categoryName = typeof body.categoryName === 'string' ? body.categoryName.trim() : '';
      finish = typeof body.finish === 'string' ? body.finish.trim() : 'Polished';
      thickness = typeof body.thickness === 'string' ? body.thickness.trim() : '18mm';
      origin = typeof body.origin === 'string' ? body.origin.trim() : 'Bistan Yard';
      quantity = typeof body.quantity === 'string' ? body.quantity.trim() : '';
      inStock = body.inStock !== undefined ? Boolean(body.inStock) : true;
      isFeatured = body.isFeatured !== undefined ? Boolean(body.isFeatured) : false;
      cloudinaryPublicId =
        typeof body.cloudinaryPublicId === 'string' ? body.cloudinaryPublicId.trim() : '';

      if (Array.isArray(body.images)) {
        images = body.images.filter((u: unknown): u is string => typeof u === 'string' && isSafeUrl(u));
      }
      if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
        if (!isSafeUrl(body.imageUrl)) {
          return apiError('Invalid image URL', 400);
        }
        imageUrl = body.imageUrl.trim();
        if (!images.includes(imageUrl)) images.unshift(imageUrl);
      } else if (images.length > 0) {
        imageUrl = images[0];
      }
    }

    if (!title) {
      return apiError('Product title is required', 400);
    }
    if (!imageUrl && images.length === 0) {
      return apiError('At least one product photo is required', 400);
    }

    const created = await DataService.createProduct({
      title,
      description,
      category,
      categoryName,
      imageUrl: imageUrl || images[0],
      images: images.length > 0 ? images : [imageUrl],
      cloudinaryPublicId,
      finish,
      thickness,
      origin,
      quantity,
      inStock,
      isFeatured,
    });

    revalidatePath('/', 'layout');
    return apiSuccess(created, 'Product created successfully', 201);
  } catch (err: any) {
    return apiError(err?.message || 'Failed to create product', 400);
  }
}
