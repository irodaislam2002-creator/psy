import { z } from 'zod';
import { handleUserMessage } from '@/lib/chat/engine';
import { ensureSid, readSid, toPublic } from '@/lib/chat/session';
import {
  clearMessages,
  countRecentUserMessages,
  countRecentUserMessagesByIp,
  getMessages,
} from '@/lib/db/chat';
import { hit, rateLimitDisabled } from '@/lib/rate-limit';
import { fail, ipHash, json, readJson, sameOrigin } from '@/lib/request';
import { MAX_MESSAGE } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const body = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Напишите сообщение')
    .max(MAX_MESSAGE, `Не длиннее ${MAX_MESSAGE} символов`),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? 'Неверное сообщение');

  const ip = ipHash(req);
  const sid = await ensureSid();
  if (!rateLimitDisabled()) {
    const tooMany =
      !hit(`chat:${sid}`, 10, 60_000) ||
      !hit(`chat-ip:${ip}`, 30, 60_000) ||
      (await countRecentUserMessages(sid, 60)) >= 10 ||
      (await countRecentUserMessagesByIp(ip, 60)) >= 30;
    if (tooMany) return fail(429, 'Слишком много сообщений. Подождите минуту.');
  }

  const { user, assistant } = await handleUserMessage(sid, ip, parsed.data.message);
  const all = toPublic(await getMessages(sid));
  return json({
    user: all.find((m) => m.id === user.id),
    assistant: all.find((m) => m.id === assistant.id),
    messages: all,
  });
}

/** Очистить весь диалог. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён');
  const sid = await readSid();
  if (sid) await clearMessages(sid);
  return json({ ok: true });
}
