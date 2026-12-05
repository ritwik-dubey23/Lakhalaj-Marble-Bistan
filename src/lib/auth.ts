import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import connectDB, { isDbConnected } from './db';
import AdminConfigModel from '@/models/AdminConfig';
import {
  ADMIN_COOKIE_NAME,
  AdminJwtPayload,
  LEGACY_ADMIN_COOKIE_NAMES,
  extractBearerToken,
  signAdminJwt,
  verifyAdminJwt,
} from './jwt';

export { ADMIN_COOKIE_NAME, LEGACY_ADMIN_COOKIE_NAMES };
export type AdminSessionUser = AdminJwtPayload;

const BCRYPT_ROUNDS = 12;
const LOCAL_AUTH_FILE = path.join(process.cwd(), '.data', 'admin-auth.json');

interface PersistedAdminAuth {
  name: string;
  email: string;
  passwordHash: string;
  passwordUpdatedAt?: string;
}

declare global {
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
  if (parts.length !== 3) return;
  try {
    const decoded = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8')
    ) as Partial<AdminSessionUser>;
    if (decoded?.jti && typeof decoded?.exp === 'number') {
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

function resolveJwtSecret(): string | undefined {
  const envSecret = (
    process.env.JWT_SECRET ||
    process.env.AUTH_SECRET ||
    readDotEnvKey('JWT_SECRET') ||
    readDotEnvKey('AUTH_SECRET') ||
    ''
  ).trim();
  return envSecret.length >= 16 ? envSecret : undefined;
}

export function isBcryptHash(value?: string): boolean {
  if (!value) return false;
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value.trim());
}

function isLegacyScryptHash(value?: string): boolean {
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

/**
 * Normalizes stored password hashes from env vars or DB:
 * - Standard bcrypt ($2a$/$2b$/$2y$)
 * - Escaped bcrypt (\$2b\$12\$...) from shell/env files
 * - Base64-encoded bcrypt (base64:...) to avoid $ variable expansion on hosts
 * - Legacy scrypt hashes (backward compatibility)
 */
export function normalizePasswordHash(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  let value = raw.trim();
  if (!value) return undefined;

  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }

  if (value.startsWith('base64:')) {
    try {
      const decoded = Buffer.from(value.slice(7).trim(), 'base64').toString('utf8').trim();
      if (isBcryptHash(decoded) || isLegacyScryptHash(decoded)) {
        return decoded;
      }
    } catch {
      return undefined;
    }
  }

  const unescaped = value.replace(/\\\$/g, '$');
  if (isBcryptHash(unescaped)) {
    return unescaped;
  }
  if (isLegacyScryptHash(unescaped)) {
    return unescaped;
  }
  return undefined;
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const normalized = normalizePasswordHash(storedHash);
  if (!normalized) return false;

  if (isBcryptHash(normalized)) {
    try {
      return bcrypt.compareSync(password, normalized);
    } catch {
      return false;
    }
  }

  if (isLegacyScryptHash(normalized)) {
    const separator = normalized.includes(':') ? ':' : '$';
    const [, salt, keyHex] = normalized.split(separator);
    try {
      const derived = crypto.scryptSync(password, salt, 64);
      const storedBuf = Buffer.from(keyHex, 'hex');
      if (derived.length !== storedBuf.length) return false;
      return crypto.timingSafeEqual(derived, storedBuf);
    } catch {
      return false;
    }
  }

  return false;
}

function resolveEnvAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || readDotEnvKey('ADMIN_EMAIL') || '').trim().toLowerCase();
}

function resolveEnvAdminName(): string {
  return (process.env.ADMIN_NAME || readDotEnvKey('ADMIN_NAME') || 'Hariom Nayak').trim();
}

function resolveEnvPasswordHash(): string | undefined {
  const envVal = normalizePasswordHash(process.env.ADMIN_PASSWORD_HASH);
  if (envVal) return envVal;
  const fileVal = normalizePasswordHash(readDotEnvKey('ADMIN_PASSWORD_HASH'));
  if (fileVal) return fileVal;
  return undefined;
}

function readLocalAuthFile(): PersistedAdminAuth | null {
  try {
    if (!fs.existsSync(LOCAL_AUTH_FILE)) return null;
    const raw = fs.readFileSync(LOCAL_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PersistedAdminAuth;
    const normalized = normalizePasswordHash(parsed?.passwordHash);
    if (parsed && parsed.email && normalized) {
      return {
        ...parsed,
        passwordHash: normalized,
      };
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
    // Wrap in single quotes so Next.js dotenv-expand never expands $ characters in bcrypt hashes
    const serialized = `'${newHash}'`;
    let replaced = false;
    const nextLines = raw.split(/\r?\n/).map((line) => {
      if (line.trim().startsWith('ADMIN_PASSWORD_HASH=')) {
        replaced = true;
        return `ADMIN_PASSWORD_HASH=${serialized}`;
      }
      return line;
    });
    if (!replaced) {
      nextLines.push(`ADMIN_PASSWORD_HASH=${serialized}`);
    }
    fs.writeFileSync(envPath, nextLines.join('\n'), 'utf8');
    process.env.ADMIN_PASSWORD_HASH = newHash;
  } catch {
    // Read-only production environments persist updates in MongoDB
  }
}

export function isEnvAdminConfigured(): boolean {
  const email = resolveEnvAdminEmail();
  const hash = resolveEnvPasswordHash();
  return Boolean(email && hash);
}

/**
 * Single-Admin Enforcement:
 * Resolves ONLY the sole configured owner admin record from server environment variables
 * or persisted MongoDB primary_admin config (never allows multiple admins or public registration).
 */
export async function getConfiguredAdminRecord(): Promise<{
  name: string;
  email: string;
  passwordHash: string;
  source: 'env' | 'db';
} | null> {
  const envEmail = resolveEnvAdminEmail();
  const envHash = resolveEnvPasswordHash();

  await connectDB();

  // 1. Check if the single owner updated password inside the dashboard (stored in MongoDB or local store)
  if (isDbConnected()) {
    const doc: any = await AdminConfigModel.findOne({ key: 'primary_admin' }).lean();
    const docHash = normalizePasswordHash(doc?.passwordHash);
    if (
      doc &&
      doc.email &&
      docHash &&
      doc.passwordUpdatedAt &&
      (!envEmail || String(doc.email).toLowerCase() === envEmail)
    ) {
      return {
        name: doc.name || resolveEnvAdminName(),
        email: String(doc.email).toLowerCase(),
        passwordHash: docHash,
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

  // 2. Primary server environment variables (ADMIN_EMAIL + ADMIN_PASSWORD_HASH)
  if (envEmail && envHash) {
    // Keep MongoDB primary_admin seeded/synced if connected so deployed instances sharing MongoDB stay consistent
    if (isDbConnected()) {
      try {
        const existing: any = await AdminConfigModel.findOne({ key: 'primary_admin' }).lean();
        if (!existing) {
          await AdminConfigModel.findOneAndUpdate(
            { key: 'primary_admin' },
            {
              $setOnInsert: {
                key: 'primary_admin',
                name: resolveEnvAdminName(),
                email: envEmail,
                passwordHash: envHash,
              },
            },
            { upsert: true }
          );
        }
      } catch {
        // Non-fatal sync error; env credentials remain authoritative
      }
    }

    return {
      name: resolveEnvAdminName(),
      email: envEmail,
      passwordHash: envHash,
      source: 'env',
    };
  }

  // 3. Existing persisted primary_admin record in MongoDB (for deployed backends sharing MongoDB)
  if (isDbConnected()) {
    const doc: any = await AdminConfigModel.findOne({ key: 'primary_admin' }).lean();
    const docHash = normalizePasswordHash(doc?.passwordHash);
    if (doc && doc.email && docHash) {
      return {
        name: doc.name || 'Hariom Nayak',
        email: String(doc.email).toLowerCase(),
        passwordHash: docHash,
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

export async function createSessionToken(user: { name: string; email: string }): Promise<string> {
  const { token } = await signAdminJwt(user, resolveJwtSecret());
  return token;
}

export async function verifySessionToken(token?: string | null): Promise<AdminSessionUser | null> {
  const payload = await verifyAdminJwt(token, {
    secretOverride: resolveJwtSecret(),
    expectedEmail: resolveEnvAdminEmail() || undefined,
  });
  if (!payload) return null;

  if (getRevokedSessionMap().has(payload.jti)) {
    return null;
  }

  return payload;
}

export function buildSessionCookieHeader(token: string): string {
  // Browser-session scoped HttpOnly JWT cookie compatible with HTTPS iframes and Vercel production
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/`;
}

export function buildClearSessionCookieHeaders(): string[] {
  const expired =
    'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
  return [
    `${ADMIN_COOKIE_NAME}=; ${expired}`,
    ...LEGACY_ADMIN_COOKIE_NAMES.map((name) => `${name}=; ${expired}`),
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

export async function getAdminFromRequest(req: NextRequest): Promise<AdminSessionUser | null> {
  const cookieToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const bearerToken = extractBearerToken(req.headers.get('authorization'));
  return verifySessionToken(cookieToken || bearerToken);
}

export function verifyCsrfRequest(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  // Pure Authorization: Bearer requests are inherently CSRF-safe
  if (extractBearerToken(req.headers.get('authorization'))) {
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

export async function requireAdmin(
  req: NextRequest
): Promise<{ admin: AdminSessionUser } | { errorResponse: NextResponse }> {
  const admin = await getAdminFromRequest(req);
  if (!admin) {
    return {
      errorResponse: NextResponse.json(
        { success: false, message: 'Unauthorized. Admin sign-in required.', error: 'Unauthorized' },
        {
          status: 401,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0, private',
          },
        }
      ),
    };
  }

  if (!verifyCsrfRequest(req)) {
    return {
      errorResponse: NextResponse.json(
        { success: false, message: 'Invalid request origin.', error: 'Forbidden' },
        {
          status: 403,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0, private',
          },
        }
      ),
    };
  }

  return { admin };
}
