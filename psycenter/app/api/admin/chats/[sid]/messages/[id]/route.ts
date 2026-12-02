import { deleteMessage, getMessage, updateMessageContent } from '@/lib/db/chat';
import { guard, messageInput, parseId } from '@/lib/admin-api';
import { fail, json, readJson } from '@/lib/request';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ sid: string; id: string }> };

async function load(ctx: Ctx) {
  const { sid } = await ctx.params;
  const id = await parseId(ctx as { params: Promise<Record<string, string>> });
  if (!id) return null;
  const msg = await getMessage(id);
  return msg && msg.sessionId === sid ? msg : null;
}

/** Правка текста любого сообщения диалога. Остальные сообщения и ответы не пересоздаются. */
export async function PATCH(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const msg = await load(ctx);
  if (!msg) return fail(404, 'Сообщение не найдено');
  const parsed = messageInput.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? 'Неверный текст');
  return json({ item: await updateMessageContent(msg.id, parsed.data.content) });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const msg = await load(ctx);
  if (!msg) return fail(404, 'Сообщение не найдено');
  await deleteMessage(msg.id);
  return json({ ok: true });
}
