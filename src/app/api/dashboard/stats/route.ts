import { NextRequest } from 'next/server';
import DataService from '@/lib/dataService';
import { requireAdmin } from '@/lib/auth';
import { apiError, apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const stats = await DataService.getDashboardStats();
    return apiSuccess(stats, 'Dashboard statistics fetched successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to fetch dashboard stats', 500);
  }
}
