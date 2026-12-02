import { z } from 'zod';
import { editUserMessage } from '@/lib/chat/engine';
import { readSid, toPublic } from '@/lib/chat/session';
import { deleteMessage, getMessage, getMessages, getReplyTo } from '@/lib/db/chat';
import { fail, json, readJson, sameOrigin } from '@/lib/request';
import { MAX_MESSAGE } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const patch = z.object({ content: z.string().trim().min(1, 'Напишите сообщение').max(MAX_MESSAGE) });

type Ctx = { params: Promise<{ id: string }> };

async function parseId(ctx: Ctx): Promise<number | null> {
  const n = Number((await ctx.params).id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PATCH(req: Request, ctx: Ctx) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён');
  const id = await parseId(ctx);
  const sid = await readSid();
  if (!id || !sid) return fail(404, 'Сообщение не найдено');
  const parsed = patch.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? 'Неверное сообщение');
  const res = await editUserMessage(sid, id, parsed.data.content);
  if (!res.ok) return fail(res.status, res.error);
  return json({ messages: toPublic(await getMessages(sid)) });
}

/** Удаляет своё сообщение. Удаление сообщения посетителя забирает и ответ на него. */
export async function DELETE(req: Request, ctx: Ctx) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён');
  const id = await parseId(ctx);
  const sid = await readSid();
  if (!id || !sid) return fail(404, 'Сообщение не найдено');
  const msg = await getMessage(id);
  if (!msg || msg.sessionId !== sid) return fail(404, 'Сообщение не найдено');
  if (msg.role === 'user') {
    const reply = await getReplyTo(id, sid);
    if (reply) await deleteMessage(reply.id);
  }
  await deleteMessage(id);
  return json({ messages: toPublic(await getMessages(sid)) });
}
