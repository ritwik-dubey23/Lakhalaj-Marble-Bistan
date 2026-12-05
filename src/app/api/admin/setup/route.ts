import { NextRequest, NextResponse } from 'next/server';
import {
  buildSessionCookieHeader,
  claimInitialAdmin,
  createSessionToken,
  getConfiguredAdminRecord,
  isEnvAdminConfigured,
  verifyCsrfRequest,
} from '@/lib/auth';
import { apiError } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifyCsrfRequest(req)) {
    return apiError('Invalid request origin.', 403);
  }

  try {
    if (isEnvAdminConfigured()) {
      return apiError('Admin account is already configured via server environment.', 403);
    }

    const existing = await getConfiguredAdminRecord();
    if (existing) {
      return apiError('Admin account is already configured.', 403);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return apiError('Name, email, and password are required.', 400);
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || !email || !email.includes('@')) {
      return apiError('Please provide a valid name and email address.', 400);
    }
    if (password.length < 8) {
      return apiError('Password must be at least 8 characters long.', 400);
    }

    const claimed = await claimInitialAdmin(name, email, password);
    const token = createSessionToken(claimed);

    const response = NextResponse.json(
      {
        success: true,
        message: 'Admin account configured and signed in.',
        data: {
          name: claimed.name,
          email: claimed.email,
          role: 'admin',
        },
      },
      { status: 201 }
    );
    response.headers.set('Set-Cookie', buildSessionCookieHeader(token));
    return response;
  } catch (err: any) {
    return apiError(err?.message || 'Could not complete initial setup.', 400);
  }
}
