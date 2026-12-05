import { SignJWT, jwtVerify } from 'jose';

export const ADMIN_COOKIE_NAME = 'lakhalaj_admin_jwt';
export const LEGACY_ADMIN_COOKIE_NAMES = [
  'lakhalaj_admin_session_v2',
  'lakhalaj_admin_session',
] as const;

export const JWT_ISSUER = 'lakhalaj-marble-admin';
export const JWT_AUDIENCE = 'lakhalaj-marble-dashboard';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 4; // 4 hours

export interface AdminJwtPayload {
  name: string;
  email: string;
  role: 'admin';
  exp: number;
  jti: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __lakhalajEphemeralJwtSecret: string | undefined;
}

function generateRandomHex(bytes: number): string {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getEnvJwtSecret(): string | null {
  const secret = (process.env.JWT_SECRET || process.env.AUTH_SECRET || '').trim();
  return secret.length >= 16 ? secret : null;
}

export function getJwtSecretKey(overrideSecret?: string): Uint8Array {
  const candidate = (overrideSecret || getEnvJwtSecret() || '').trim();
  if (candidate.length >= 16) {
    return new TextEncoder().encode(candidate);
  }
  if (!globalThis.__lakhalajEphemeralJwtSecret) {
    globalThis.__lakhalajEphemeralJwtSecret = generateRandomHex(32);
  }
  return new TextEncoder().encode(globalThis.__lakhalajEphemeralJwtSecret);
}

export async function signAdminJwt(
  user: { name: string; email: string },
  secretOverride?: string
): Promise<{ token: string; jti: string; exp: number }> {
  const jti = generateRandomHex(16);
  const email = user.email.trim().toLowerCase();
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;

  const token = await new SignJWT({
    name: user.name,
    email,
    role: 'admin',
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(email)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(getJwtSecretKey(secretOverride));

  return { token, jti, exp };
}

export async function verifyAdminJwt(
  token?: string | null,
  options?: {
    secretOverride?: string;
    expectedEmail?: string;
  }
): Promise<AdminJwtPayload | null> {
  if (!token || typeof token !== 'string') return null;
  if (token.split('.').length !== 3) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(options?.secretOverride), {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    const role = payload.role;
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const name = typeof payload.name === 'string' ? payload.name : 'Hariom Nayak';
    const jti = typeof payload.jti === 'string' ? payload.jti : '';
    const exp = typeof payload.exp === 'number' ? payload.exp : 0;

    if (role !== 'admin' || !email || !jti || !exp) {
      return null;
    }

    const expectedEmail = (options?.expectedEmail || process.env.ADMIN_EMAIL || '')
      .trim()
      .toLowerCase();
    if (expectedEmail && email !== expectedEmail) {
      return null;
    }

    return {
      name,
      email,
      role: 'admin',
      exp,
      jti,
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader?: string | null): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) return null;
  const token = trimmed.slice(7).trim();
  return token || null;
}
