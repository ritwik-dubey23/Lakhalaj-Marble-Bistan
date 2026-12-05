import { NextRequest } from 'next/server';
import DataService from '@/lib/dataService';
import { apiError, apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const result = await DataService.getProducts({ category: id, limit: 1000 });
    return apiSuccess(result.products, 'Category products fetched successfully');
  } catch (err: any) {
    return apiError(err?.message || 'Failed to fetch category products', 500);
  }
}
