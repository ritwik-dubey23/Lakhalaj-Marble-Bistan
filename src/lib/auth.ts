import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import connectDB, { isDbConnected } from './db';
import AdminConfigModel from '@/models/AdminConfig';

export const ADMIN_COOKIE_NAME = 'lakhalaj_admin_session_v2';
export const LEGACY_ADMIN_COOKIE_NAME = 'lakhalaj_admin_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 4; // 4 hours server-side expiry
const LOCAL_AUTH_FILE = path.join(process.cwd(), '.data', 'admin-auth.json');

export interface AdminSessionUser {
  name: string;
  email: string;
  role: 'admin';
  exp: number;
  jti?: string;
}

interface PersistedAdminAuth {
  name: string;
  email: string;
  passwordHash: string;
  passwordUpdatedAt?: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __lakhalajEphemeralAuthSecret: string | undefined;
  // eslint-disable-next-line no-var
  var __lakhalajRevokedSessions: Map<string, number> | undefined;
}

function getRevokedSessionMap(): Map<string, number> {
  if (!globalThis.__lakhalajRevokedSessions) {
    globalThis.__lakhalajRevokedSessions = new Map<string, number>();
  }
  const now = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of globalThis.__lakhalajRevokedSessions.entries()) {
    if (exp < now) {
      globalThis.__lakhalajRevokedSessions.delete(jti);
    }
  }
  return globalThis.__lakhalajRevokedSessions;
}

export function revokeSessionToken(token?: string | null): void {
  if (!token || typeof token !== 'string') return;
  const parts = token.split('.');
  if (parts.length !== 2) return;
  try {
    const decoded = JSON.parse(
      Buffer.from(parts[0], 'base64url').toString('utf8')
    ) as AdminSessionUser;
    if (decoded?.jti && decoded?.exp) {
      getRevokedSessionMap().set(decoded.jti, decoded.exp);
    }
  } catch {
    // Ignore malformed tokens during logout
  }
}

function readDotEnvKey(key: string): string | undefined {
  try {
    const envPath = path.join(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return undefined;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) continue;
      const k = trimmed.slice(0, eqIndex).trim();
      if (k !== key) continue;
      let val = trimmed.slice(eqIndex + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      return val;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function getAuthSecret(): string {
  const envSecret = (process.env.AUTH_SECRET || readDotEnvKey('AUTH_SECRET') || '').trim();
  if (envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalThis.__lakhalajEphemeralAuthSecret) {
    globalThis.__lakhalajEphemeralAuthSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__lakhalajEphemeralAuthSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function isValidScryptHash(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  const separator = trimmed.includes(':') ? ':' : '$';
  const parts = trimmed.split(separator);
  return (
    parts.length === 3 &&
    parts[0] === 'scrypt' &&
    parts[1].length >= 16 &&
    parts[2].length === 128 &&
    /^[0-9a-f]+$/i.test(parts[2])
  );
}

function resolveEnvAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || readDotEnvKey('ADMIN_EMAIL') || '').trim().toLowerCase();
}

function resolveEnvAdminName(): string {
  return (process.env.ADMIN_NAME || readDotEnvKey('ADMIN_NAME') || 'Hariom Nayak').trim();
}

function resolveEnvPasswordHash(): string | undefined {
  const envVal = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (isValidScryptHash(envVal)) {
    return envVal;
  }
  const fileVal = readDotEnvKey('ADMIN_PASSWORD_HASH')?.trim();
  if (isValidScryptHash(fileVal)) {
    return fileVal;
  }
  return envVal || undefined;
}

function readLocalAuthFile(): PersistedAdminAuth | null {
  try {
    if (!fs.existsSync(LOCAL_AUTH_FILE)) return null;
    const raw = fs.readFileSync(LOCAL_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PersistedAdminAuth;
    if (parsed && parsed.email && isValidScryptHash(parsed.passwordHash)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeLocalAuthFile(record: PersistedAdminAuth): void {
  try {
    const dir = path.dirname(LOCAL_AUTH_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_AUTH_FILE, JSON.stringify(record, null, 2), 'utf8');
  } catch {
    // Read-only filesystems (e.g., serverless Vercel) rely on MongoDB AdminConfig
  }
}

function updateDotEnvPasswordHashIfWritable(newHash: string): void {
  try {
    const envPath = path.join(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, 'utf8');
    let replaced = false;
    const nextLines = raw.split(/\r?\n/).map((line) => {
      if (line.trim().startsWith('ADMIN_PASSWORD_HASH=')) {
        replaced = true;
        return `ADMIN_PASSWORD_HASH=${newHash}`;
      }
      return line;
    });
    if (!replaced) {
      nextLines.push(`ADMIN_PASSWORD_HASH=${newHash}`);
    }
    fs.writeFileSync(envPath, nextLines.join('\n'), 'utf8');
    process.env.ADMIN_PASSWORD_HASH = newHash;
  } catch {
    // Read-only production environments persist updates in MongoDB
  }
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const separator = storedHash.includes(':') ? ':' : '$';
  const parts = storedHash.split(separator);
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

export function isEnvAdminConfigured(): boolean {
  const email = resolveEnvAdminEmail();
  const hash = resolveEnvPasswordHash();
  return Boolean(email && hash);
}

/**
 * Single-Admin Enforcement:
 * Returns ONLY the sole configured owner admin record (never supports multiple admins or public registration).
 */
export async function getConfiguredAdminRecord(): Promise<{
  name: string;
  email: string;
  passwordHash: string;
  source: 'env' | 'db';
} | null> {
  const envEmail = resolveEnvAdminEmail();

  // 1. Check MongoDB or persistent local auth store if the single owner updated password inside the dashboard
  await connectDB();
  if (isDbConnected()) {
    const doc: any = await AdminConfigModel.findOne({ key: 'primary_admin' }).lean();
    if (
      doc &&
      doc.email &&
      isValidScryptHash(doc.passwordHash) &&
      doc.passwordUpdatedAt &&
      (!envEmail || String(doc.email).toLowerCase() === envEmail)
    ) {
      return {
        name: doc.name || resolveEnvAdminName(),
        email: String(doc.email).toLowerCase(),
        passwordHash: doc.passwordHash,
        source: 'db',
      };
    }
  } else {
    const localUpdated = readLocalAuthFile();
    if (
      localUpdated &&
      localUpdated.passwordUpdatedAt &&
      (!envEmail || localUpdated.email.toLowerCase() === envEmail)
    ) {
      return {
        name: localUpdated.name || resolveEnvAdminName(),
        email: localUpdated.email.toLowerCase(),
        passwordHash: localUpdated.passwordHash,
        source: 'db',
      };
    }
  }

  // 2. Server environment configuration for the single owner account
  if (isEnvAdminConfigured()) {
    return {
      name: resolveEnvAdminName(),
      email: envEmail,
      passwordHash: resolveEnvPasswordHash()!,
      source: 'env',
    };
  }

  // 3. Existing persisted primary_admin record in MongoDB (no public creation allowed)
  if (isDbConnected()) {
    const doc: any = await AdminConfigModel.findOne({ key: 'primary_admin' }).lean();
    if (doc && doc.email && isValidScryptHash(doc.passwordHash)) {
      return {
        name: doc.name || 'Hariom Nayak',
        email: String(doc.email).toLowerCase(),
        passwordHash: doc.passwordHash,
        source: 'db',
      };
    }
  }

  return null;
}

export async function updateAdminPassword(newPassword: string): Promise<{
  name: string;
  email: string;
}> {
  if (!newPassword || newPassword.trim().length < 8) {
    throw new Error('New password must be at least 8 characters long.');
  }

  const current = await getConfiguredAdminRecord();
  if (!current) {
    throw new Error('Admin account is not configured.');
  }

  const newHash = hashPassword(newPassword.trim());
  const now = new Date();

  await connectDB();
  if (isDbConnected()) {
    await AdminConfigModel.findOneAndUpdate(
      { key: 'primary_admin' },
      {
        $set: {
          key: 'primary_admin',
          name: current.name,
          email: current.email.toLowerCase(),
          passwordHash: newHash,
          passwordUpdatedAt: now,
        },
      },
      { upsert: true, new: true }
    );
  }

  writeLocalAuthFile({
    name: current.name,
    email: current.email.toLowerCase(),
    passwordHash: newHash,
    passwordUpdatedAt: now.toISOString(),
  });
  updateDotEnvPasswordHashIfWritable(newHash);

  return { name: current.name, email: current.email };
}

export function createSessionToken(user: { name: string; email: string }): string {
  const payload: AdminSessionUser = {
    name: user.name,
    email: user.email.trim().toLowerCase(),
    role: 'admin',
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
    jti: crypto.randomBytes(16).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getAuthSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token?: string | null): AdminSessionUser | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, signature] = parts;
  if (!payloadB64 || !signature) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getAuthSecret())
      .update(payloadB64)
      .digest('base64url');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as AdminSessionUser;
    if (!decoded || decoded.role !== 'admin' || !decoded.email || !decoded.exp || !decoded.jti) {
      return null;
    }
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (getRevokedSessionMap().has(decoded.jti)) {
      return null;
    }

    // Strict single-admin enforcement: session email must match configured owner email
    const configuredEmail = resolveEnvAdminEmail();
    if (configuredEmail && decoded.email.toLowerCase() !== configuredEmail) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export function buildSessionCookieHeader(token: string): string {
  // Browser-session scoped cookie (no persistent multi-day Max-Age) with HttpOnly + Secure + SameSite=None + Partitioned
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/`;
}

export function buildClearSessionCookieHeaders(): string[] {
  const expired = 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
  return [
    `${ADMIN_COOKIE_NAME}=; ${expired}`,
    `${LEGACY_ADMIN_COOKIE_NAME}=; ${expired}`,
  ];
}

export function buildClearSessionCookieHeader(): string {
  return buildClearSessionCookieHeaders()[0];
}

export async function getAuthenticatedAdmin(): Promise<AdminSessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getAdminFromRequest(req: NextRequest): AdminSessionUser | null {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function verifyCsrfRequest(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const requestedWith = req.headers.get('x-requested-with');
  if (requestedWith === 'XMLHttpRequest') {
    return true;
  }

  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.host === host) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

export function requireAdmin(
  req: NextRequest
): { admin: AdminSessionUser } | { errorResponse: NextResponse } {
  const admin = getAdminFromRequest(req);
  if (!admin) {
    return {
      errorResponse: NextResponse.json(
        { success: false, message: 'Unauthorized. Admin sign-in required.', error: 'Unauthorized' },
        { status: 401 }
      ),
    };
  }

  if (!verifyCsrfRequest(req)) {
    return {
      errorResponse: NextResponse.json(
        { success: false, message: 'Invalid request origin.', error: 'Forbidden' },
        { status: 403 }
      ),
    };
  }

  return { admin };
}
