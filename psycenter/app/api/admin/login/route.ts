import { cookies } from 'next/headers';
import { z } from 'zod';
import { ADMIN_COOKIE, ADMIN_TTL_SECONDS, authConfigured, passwordMatches, signToken } from '@/lib/auth';
import { hit } from '@/lib/rate-limit';
import { fail, ipHash, json, readJson, sameOrigin } from '@/lib/request';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён');
  if (!authConfigured())
    return fail(503, 'Админка не настроена: задайте ADMIN_PASSWORD и SESSION_SECRET (16+ символов).');
  if (!hit(`login:${ipHash(req)}`, 5, 10 * 60_000))
    return fail(429, 'Слишком много попыток. Подождите 10 минут.');
  const parsed = z.object({ password: z.string().min(1).max(200) }).safeParse(await readJson(req));
  if (!parsed.success || !passwordMatches(parsed.data.password)) return fail(401, 'Неверный пароль');
  (await cookies()).set(ADMIN_COOKIE, await signToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_TTL_SECONDS,
  });
  return json({ ok: true });
}
