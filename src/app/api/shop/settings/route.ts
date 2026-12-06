import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import DataService from '@/lib/dataService';
import { requireAdmin } from '@/lib/auth';
import { apiError, apiSuccess, isSafeUrl } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await DataService.getShopSettings();
    return apiSuccess(settings, 'Shop settings fetched successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to load shop settings', 500);
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return apiError('Invalid settings payload', 400);
    }

    if (Array.isArray(body.slideshowImages)) {
      for (const slide of body.slideshowImages) {
        if (!slide || typeof slide.url !== 'string' || !isSafeUrl(slide.url)) {
          return apiError('All slideshow images must have valid URLs', 400);
        }
      }
    }

    const updated = await DataService.updateShopSettings(body);
    revalidatePath('/', 'layout');
    return apiSuccess(updated, 'Shop settings updated successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to update shop settings', 400);
  }
}
