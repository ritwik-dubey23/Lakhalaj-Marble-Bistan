import { NextRequest } from 'next/server';
import DataService from '@/lib/dataService';
import { requireAdmin } from '@/lib/auth';
import { apiError, apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.max(1, Math.min(50, Number(searchParams.get('limit')) || 8));
    const recent = await DataService.getRecentUploads(limit);
    return apiSuccess(recent, 'Recent uploads fetched successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to fetch recent uploads', 500);
  }
}
