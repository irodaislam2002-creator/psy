import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { env } from '@/lib/env';

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0] ?? req.headers.get('x-real-ip') ?? 'local').trim();
}

export function ipHash(req: Request): string {
  return createHash('sha256')
    .update(`${clientIp(req)}|${env.sessionSecret}`)
    .digest('hex')
    .slice(0, 32);
}

/** Мутации принимаем только со своего сайта. Запросы без Origin (curl, тесты API) допускаются. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    const o = new URL(origin);
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '';
    return o.host === host || o.origin === new URL(env.siteUrl).origin;
  } catch {
    return false;
  }
}

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function fail(status: number, error: string, fields?: Record<string, string>): NextResponse {
  return json({ error, ...(fields ? { fields } : {}) }, status);
}

export async function readJson<T = unknown>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}
