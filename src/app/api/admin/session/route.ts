import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);

  const response = NextResponse.json(
    {
      success: true,
      data: {
        authenticated: Boolean(admin),
        admin: admin
          ? {
              name: admin.name,
              email: admin.email,
              role: admin.role,
            }
          : null,
      },
    },
    { status: 200 }
  );
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0, private');
  return response;
}
