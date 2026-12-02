import { cookies } from 'next/headers';
import { ADMIN_COOKIE } from '@/lib/auth';
import { fail, json, sameOrigin } from '@/lib/request';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён');
  (await cookies()).set(ADMIN_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return json({ ok: true });
}
