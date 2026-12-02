import { deleteSession, getMessages } from '@/lib/db/chat';
import { guard } from '@/lib/admin-api';
import { fail, json } from '@/lib/request';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ sid: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const denied = await guard(req, false);
  if (denied) return denied;
  const sid = (await ctx.params).sid;
  if (!/^[0-9a-f-]{36}$/i.test(sid)) return fail(404, 'Диалог не найден');
  return json({ items: await getMessages(sid) });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const sid = (await ctx.params).sid;
  if (!/^[0-9a-f-]{36}$/i.test(sid)) return fail(404, 'Диалог не найден');
  return (await deleteSession(sid)) ? json({ ok: true }) : fail(404, 'Диалог не найден');
}
