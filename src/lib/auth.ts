import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import connectDB, { isDbConnected } from './db';
import AdminConfigModel from '@/models/AdminConfig';

export const ADMIN_COOKIE_NAME = 'lakhalaj_admin_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
const LOCAL_AUTH_FILE = path.join(process.cwd(), '.data', 'admin-auth.json');

export interface AdminSessionUser {
  name: string;
  email: string;
  role: 'admin';
  exp: number;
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
  var __lakhalajClaimedAdmin: PersistedAdminAuth | undefined;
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
  const email = (process.env.ADMIN_EMAIL || readDotEnvKey('ADMIN_EMAIL') || '').trim();
  const hash = resolveEnvPasswordHash();
  return Boolean(email && hash);
}

export async function getConfiguredAdminRecord(): Promise<{
  name: string;
  email: string;
  passwordHash: string;
  source: 'env' | 'db';
} | null> {
  // 1. Check MongoDB or persistent local auth store if owner updated password inside the dashboard
  await connectDB();
  if (isDbConnected()) {
    const doc: any = await AdminConfigModel.findOne({ key: 'primary_admin' }).lean();
    if (doc && doc.email && isValidScryptHash(doc.passwordHash) && doc.passwordUpdatedAt) {
      return {
        name: doc.name || 'Hariom Nayak',
        email: String(doc.email).toLowerCase(),
        passwordHash: doc.passwordHash,
        source: 'db',
      };
    }
  } else {
    const localUpdated = readLocalAuthFile();
    if (localUpdated && localUpdated.passwordUpdatedAt) {
      return {
        name: localUpdated.name || 'Hariom Nayak',
        email: localUpdated.email.toLowerCase(),
        passwordHash: localUpdated.passwordHash,
        source: 'db',
      };
    }
  }

  // 2. Environment variables take precedence for initial owner configuration
  if (isEnvAdminConfigured()) {
    const email = (process.env.ADMIN_EMAIL || readDotEnvKey('ADMIN_EMAIL') || '')
      .trim()
      .toLowerCase();
    const name = (process.env.ADMIN_NAME || readDotEnvKey('ADMIN_NAME') || 'Admin').trim();
    const passwordHash = resolveEnvPasswordHash()!;
    return {
      name,
      email,
      passwordHash,
      source: 'env',
    };
  }

  // 3. Fallback to claimed admin in DB/memory if env vars are not configured
  if (isDbConnected()) {
    const doc: any = await AdminConfigModel.findOne({ key: 'primary_admin' }).lean();
    if (doc && doc.email && doc.passwordHash) {
      return {
        name: doc.name || 'Admin',
        email: String(doc.email).toLowerCase(),
        passwordHash: doc.passwordHash,
        source: 'db',
      };
    }
  } else if (globalThis.__lakhalajClaimedAdmin) {
    return {
      ...globalThis.__lakhalajClaimedAdmin,
      source: 'db',
    };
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

  globalThis.__lakhalajClaimedAdmin = {
    name: current.name,
    email: current.email.toLowerCase(),
    passwordHash: newHash,
    passwordUpdatedAt: now.toISOString(),
  };

  return { name: current.name, email: current.email };
}

export async function claimInitialAdmin(
  name: string,
  email: string,
  password: string
): Promise<{ name: string; email: string }> {
  const existing = await getConfiguredAdminRecord();
  if (existing) {
    throw new Error('Admin account is already configured.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = name.trim() || 'Admin';
  const passwordHash = hashPassword(password);

  await connectDB();
  if (isDbConnected()) {
    await AdminConfigModel.create({
      key: 'primary_admin',
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
    });
  } else {
    globalThis.__lakhalajClaimedAdmin = {
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
    };
  }

  return { name: trimmedName, email: normalizedEmail };
}

export function createSessionToken(user: { name: string; email: string }): string {
  const payload: AdminSessionUser = {
    name: user.name,
    email: user.email,
    role: 'admin',
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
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
    if (!decoded || decoded.role !== 'admin' || !decoded.email || !decoded.exp) {
      return null;
    }
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function buildSessionCookieHeader(token: string): string {
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}`;
}

export function buildClearSessionCookieHeader(): string {
  return `${ADMIN_COOKIE_NAME}=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0`;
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

  // Custom non-simple header check (cannot be forged cross-origin without CORS approval)
  const requestedWith = req.headers.get('x-requested-with');
  if (requestedWith === 'XMLHttpRequest') {
    return true;
  }

  // Origin matches Host / X-Forwarded-Host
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
