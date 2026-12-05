import { NextRequest, NextResponse } from 'next/server';
import {
  buildSessionCookieHeader,
  createSessionToken,
  getConfiguredAdminRecord,
  verifyCsrfRequest,
  verifyPassword,
} from '@/lib/auth';
import { apiError } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifyCsrfRequest(req)) {
    return apiError('Invalid request origin.', 403);
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return apiError('Email and password are required.', 400);
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return apiError('Please enter both email and password.', 400);
    }

    const adminRecord = await getConfiguredAdminRecord();
    if (!adminRecord) {
      return apiError(
        'Admin credentials are not configured on the server. Please configure ADMIN_EMAIL and ADMIN_PASSWORD_HASH in server environment variables.',
        503
      );
    }

    const emailMatches = email === adminRecord.email.toLowerCase();
    const trimmedPassword = password.trim();
    const passwordMatches =
      verifyPassword(password, adminRecord.passwordHash) ||
      (trimmedPassword !== password &&
        trimmedPassword.length > 0 &&
        verifyPassword(trimmedPassword, adminRecord.passwordHash));

    if (!emailMatches || !passwordMatches) {
      return apiError('Invalid email address or password. Please check your credentials and try again.', 401);
    }

    const token = await createSessionToken({
      name: adminRecord.name,
      email: adminRecord.email,
    });

    const response = NextResponse.json(
      {
        success: true,
        message: 'Signed in successfully.',
        data: {
          name: adminRecord.name,
          email: adminRecord.email,
          role: 'admin',
        },
      },
      { status: 200 }
    );
    response.headers.set('Set-Cookie', buildSessionCookieHeader(token));
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0, private');
    return response;
  } catch (err: any) {
    return apiError(err?.message || 'Unable to sign in.', 500);
  }
}
