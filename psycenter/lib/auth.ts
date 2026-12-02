import { cookies } from 'next/headers';
import { timingSafeEqual, createHash } from 'node:crypto';
import { env } from '@/lib/env';

export const ADMIN_COOKIE = 'psy_admin';
export const ADMIN_TTL_SECONDS = 60 * 60 * 24 * 7;

const enc = new TextEncoder();

function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (const b of arr) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

export function authConfigured(): boolean {
  return env.adminPassword.length > 0 && env.sessionSecret.length >= 16;
}

/** Токен: base64url({exp}).подпись. Работает и в proxy.ts, и в route handlers (Web Crypto). */
export async function signToken(now = Date.now(), secret = env.sessionSecret): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ exp: Math.floor(now / 1000) + ADMIN_TTL_SECONDS })));
  return `${payload}.${await hmac(payload, secret)}`;
}

export async function verifyToken(
  token: string | undefined,
  now = Date.now(),
  secret = env.sessionSecret,
): Promise<boolean> {
  if (!token || secret.length < 16) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = await hmac(payload, secret);
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return false;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    return typeof json.exp === 'number' && json.exp * 1000 > now;
  } catch {
    return false;
  }
}

export function passwordMatches(input: string): boolean {
  if (!env.adminPassword) return false;
  const a = createHash('sha256').update(input).digest();
  const b = createHash('sha256').update(env.adminPassword).digest();
  return timingSafeEqual(a, b);
}

export async function isAdmin(): Promise<boolean> {
  return verifyToken((await cookies()).get(ADMIN_COOKIE)?.value);
}
