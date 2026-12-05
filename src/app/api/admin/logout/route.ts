import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  buildClearSessionCookieHeaders,
  revokeSessionToken,
  verifyCsrfRequest,
} from '@/lib/auth';
import { extractBearerToken } from '@/lib/jwt';
import { apiError } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifyCsrfRequest(req)) {
    return apiError('Invalid request origin.', 403);
  }

  const currentToken =
    req.cookies.get(ADMIN_COOKIE_NAME)?.value ||
    extractBearerToken(req.headers.get('authorization'));
  revokeSessionToken(currentToken);

  const response = NextResponse.json(
    {
      success: true,
      message: 'Signed out successfully.',
      data: { authenticated: false },
    },
    { status: 200 }
  );
  for (const cookieHeader of buildClearSessionCookieHeaders()) {
    response.headers.append('Set-Cookie', cookieHeader);
  }
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0, private');
  return response;
}
