import { NextRequest, NextResponse } from 'next/server';
import {
  buildSessionCookieHeader,
  createSessionToken,
  getConfiguredAdminRecord,
  requireAdmin,
  updateAdminPassword,
  verifyPassword,
} from '@/lib/auth';
import { apiError } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return apiError('Invalid request payload.', 400);
    }

    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword.trim() : '';

    if (!currentPassword || !newPassword) {
      return apiError('Current password and new password are required.', 400);
    }
    if (newPassword.length < 8) {
      return apiError('New password must be at least 8 characters long.', 400);
    }

    const adminRecord = await getConfiguredAdminRecord();
    if (!adminRecord) {
      return apiError('Admin account is not configured.', 503);
    }

    const trimmedCurrent = currentPassword.trim();
    const matches =
      verifyPassword(currentPassword, adminRecord.passwordHash) ||
      (trimmedCurrent !== currentPassword &&
        trimmedCurrent.length > 0 &&
        verifyPassword(trimmedCurrent, adminRecord.passwordHash));

    if (!matches) {
      return apiError('Current password is incorrect.', 401);
    }

    const updated = await updateAdminPassword(newPassword);
    const token = await createSessionToken({ name: updated.name, email: updated.email });

    const response = NextResponse.json(
      {
        success: true,
        message: 'Admin password updated successfully.',
        data: { updated: true, email: updated.email },
      },
      { status: 200 }
    );
    response.headers.set('Set-Cookie', buildSessionCookieHeader(token));
    return response;
  } catch (err: any) {
    return apiError(err?.message || 'Could not update password.', 500);
  }
}
