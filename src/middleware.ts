import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  extractBearerToken,
  getEnvJwtSecret,
  verifyAdminJwt,
} from '@/lib/jwt';

function applyNoStoreHeaders(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

const PUBLIC_ADMIN_API_PATHS = new Set([
  '/api/admin/login',
  '/api/admin/logout',
  '/api/admin/session',
]);

async function hasValidEdgeJwt(req: NextRequest): Promise<boolean> {
  const token =
    req.cookies.get(ADMIN_COOKIE_NAME)?.value ||
    extractBearerToken(req.headers.get('authorization'));

  if (!token || token.split('.').length !== 3) {
    return false;
  }

  // When JWT_SECRET / AUTH_SECRET is configured in environment, cryptographically verify JWT right at the Edge
  const envSecret = getEnvJwtSecret();
  if (envSecret) {
    const verified = await verifyAdminJwt(token, { secretOverride: envSecret });
    return Boolean(verified);
  }

  // If running without an env secret (ephemeral fallback), structural check passes to Node route verification
  return true;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Protect all /admin/* dashboard pages except /admin/login
  if (pathname === '/admin' || (pathname.startsWith('/admin/') && pathname !== '/admin/login')) {
    const valid = await hasValidEdgeJwt(req);
    if (!valid) {
      const loginUrl = new URL('/admin/login', req.url);
      return applyNoStoreHeaders(NextResponse.redirect(loginUrl));
    }
    return applyNoStoreHeaders(NextResponse.next());
  }

  // 2. Protect all admin & dashboard API routes (except login, logout, session status)
  const isProtectedAdminApi =
    (pathname.startsWith('/api/admin/') && !PUBLIC_ADMIN_API_PATHS.has(pathname)) ||
    pathname.startsWith('/api/dashboard/');

  if (isProtectedAdminApi) {
    const valid = await hasValidEdgeJwt(req);
    if (!valid) {
      return applyNoStoreHeaders(
        NextResponse.json(
          {
            success: false,
            message: 'Unauthorized. Valid admin JWT authentication is required.',
            error: 'Unauthorized',
          },
          { status: 401 }
        )
      );
    }
  }

  return applyNoStoreHeaders(NextResponse.next());
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*', '/api/dashboard/:path*'],
};
