import { NextResponse } from 'next/server';

export function apiSuccess<T>(
  data: T,
  message = 'Success',
  status = 200,
  pagination?: Record<string, any>
) {
  const body: Record<string, any> = {
    success: true,
    message,
    data,
  };
  if (pagination) {
    body.pagination = pagination;
  }
  return NextResponse.json(body, { status });
}

export function apiError(message: string, status = 500, error?: string) {
  return NextResponse.json(
    {
      success: false,
      message,
      error: error || message,
    },
    { status }
  );
}

export function isSafeUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
