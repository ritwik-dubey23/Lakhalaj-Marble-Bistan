import { NextRequest } from 'next/server';
import { getAdminFromRequest, getConfiguredAdminRecord } from '@/lib/auth';
import { apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  const configured = await getConfiguredAdminRecord();

  return apiSuccess({
    authenticated: Boolean(admin),
    admin: admin
      ? {
          name: admin.name,
          email: admin.email,
          role: admin.role,
        }
      : null,
    needsSetup: !configured,
  });
}
