import { NextRequest, NextResponse } from 'next/server';
import { buildClearSessionCookieHeader, verifyCsrfRequest } from '@/lib/auth';
import { apiError } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifyCsrfRequest(req)) {
    return apiError('Invalid request origin.', 403);
  }

  const response = NextResponse.json(
    {
      success: true,
      message: 'Signed out successfully.',
      data: { authenticated: false },
    },
    { status: 200 }
  );
  response.headers.set('Set-Cookie', buildClearSessionCookieHeader());
  return response;
}
