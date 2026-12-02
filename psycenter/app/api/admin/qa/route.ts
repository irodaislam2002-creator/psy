import { createQa, listQa } from '@/lib/db/qa';
import { guard, qaInput } from '@/lib/admin-api';
import { fail, json, readJson } from '@/lib/request';
import { fieldErrors } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await guard(req, false);
  if (denied) return denied;
  const q = new URL(req.url).searchParams.get('q') ?? '';
  return json({ items: await listQa(q) });
}

export async function POST(req: Request) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const parsed = qaInput.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'Проверьте поля', fieldErrors(parsed.error));
  return json({ item: await createQa({ ...parsed.data, source: 'admin' }) }, 201);
}
