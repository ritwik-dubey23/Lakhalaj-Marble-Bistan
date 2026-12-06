import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createSignedUploadParams } from '@/lib/cloudinary';
import { apiError, apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json().catch(() => ({}));
    const folder = typeof body?.folder === 'string' ? body.folder : 'lakhalaj_marble';
    const params = createSignedUploadParams(folder);
    return apiSuccess(params, 'Upload signature generated');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to generate upload signature', 500);
  }
}
