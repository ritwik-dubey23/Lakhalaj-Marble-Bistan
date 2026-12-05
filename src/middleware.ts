import { NextRequest, NextResponse } from 'next/server';

const ADMIN_COOKIE_NAME = 'lakhalaj_admin_session_v2';

function applyNoStoreHeaders(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Protect all /admin/* pages except /admin/login at the server boundary
  if (pathname === '/admin' || (pathname.startsWith('/admin/') && pathname !== '/admin/login')) {
    const sessionCookie = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!sessionCookie || !sessionCookie.includes('.')) {
      const loginUrl = new URL('/admin/login', req.url);
      return applyNoStoreHeaders(NextResponse.redirect(loginUrl));
    }
  }

  return applyNoStoreHeaders(NextResponse.next());
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*', '/api/dashboard/:path*'],
};
