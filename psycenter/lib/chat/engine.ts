import { getContent } from '@/lib/db/content';
import { createBooking } from '@/lib/db/bookings';
import {
  addMessage,
  deleteMessage,
  ensureSession,
  getDraft,
  getMessage,
  getMessages,
  getReplyTo,
  setDraft,
  updateMessageContent,
} from '@/lib/db/chat';
import { createQa, listQa } from '@/lib/db/qa';
import type { ChatMessage, MessageSource, QaEntry } from '@/lib/db/types';
import { askLlm } from '@/lib/llm';
import { buildSystemPrompt } from '@/lib/llm/prompt';
import type { LlmAnswer } from '@/lib/llm/types';
import { advanceBooking, confirmationText, hasBookingIntent } from './booking-flow';
import { isCrisis } from './crisis';
import { MATCH_THRESHOLD, bestMatch, rank } from './match';

export interface Reply {
  content: string;
  source: MessageSource;
  qaId?: number | null;
}

const CONTACT_OR_LINK = /(\+?\d[\d\s().-]{7,}\d)|(@[\w.-]+\.\w+)|https?:\/\/|www\./i;

/** Можно ли записать пару «вопрос — ответ» от модели в общую базу. */
export function shouldSaveAnswer(a: LlmAnswer, existing: QaEntry[]): boolean {
  if (!a.onTopic || !a.confident || !a.shareable) return false;
  const q = a.questionGeneralized.trim();
  if (q.length < 8 || q.length > 200) return false;
  if (a.answer.length < 20 || a.answer.length > 1200) return false;
  if (CONTACT_OR_LINK.test(q) || CONTACT_OR_LINK.test(a.answer)) return false;
  const dup = bestMatch(q, existing);
  return !dup;
}

/** Строит ответ ассистента на текст посетителя. Сообщения в БД не пишет, кроме заявки и базы вопросов. */
export async function answer(sessionId: string, text: string, history: ChatMessage[]): Promise<Reply> {
  const content = await getContent();

  if (isCrisis(text)) {
    return { content: content.assistant.crisis, source: 'crisis' };
  }

  const draft = await getDraft(sessionId);
  if (draft || hasBookingIntent(text)) {
    const step = advanceBooking(draft, text, content.services.items);
    if (step.complete) {
      const booking = await createBooking({ ...step.complete, origin: 'chat', sessionId });
      await setDraft(sessionId, null);
      return { content: confirmationText(booking.id, booking.name), source: 'booking' };
    }
    await setDraft(sessionId, step.draft);
    return { content: step.reply, source: 'booking' };
  }

  const entries = await listQa();
  const hit = bestMatch(text, entries);
  if (hit) return { content: hit.entry.answer, source: 'db', qaId: hit.entry.id };

  const related = rank(text, entries)
    .filter((m) => m.score >= 0.2)
    .slice(0, 5)
    .map((m) => m.entry);
  const prior = history
    .filter((m) => m.source !== 'crisis')
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
  const result = await askLlm({
    question: text,
    history: prior,
    system: buildSystemPrompt(content, related),
  });
  if (!result) return { content: content.assistant.unavailable, source: 'fallback' };

  const { answer: a } = result;
  let qaId: number | null = null;
  if (shouldSaveAnswer(a, entries)) {
    const saved = await createQa({
      question: a.questionGeneralized.trim(),
      answer: a.answer,
      keywords: '',
      source: 'ai',
    });
    qaId = saved.id;
  }
  return { content: a.answer, source: 'ai', qaId };
}

export async function handleUserMessage(sessionId: string, ipHash: string | null, text: string) {
  await ensureSession(sessionId, ipHash);
  const history = await getMessages(sessionId);
  const user = await addMessage({ sessionId, role: 'user', content: text });
  const reply = await answer(sessionId, text, history);
  const assistant = await addMessage({
    sessionId,
    role: 'assistant',
    content: reply.content,
    source: reply.source,
    qaId: reply.qaId,
  });
  return { user, assistant };
}

export type EditResult =
  { ok: true; user: ChatMessage; assistant: ChatMessage } | { ok: false; status: number; error: string };

/** Правка своего последнего сообщения: старый ответ удаляется, новый строится заново. */
export async function editUserMessage(sessionId: string, id: number, text: string): Promise<EditResult> {
  const msg = await getMessage(id);
  if (!msg || msg.sessionId !== sessionId) return { ok: false, status: 404, error: 'Сообщение не найдено' };
  if (msg.role !== 'user') return { ok: false, status: 403, error: 'Можно править только свои сообщения' };
  const all = await getMessages(sessionId);
  const lastUser = [...all].reverse().find((m) => m.role === 'user');
  if (lastUser?.id !== id)
    return { ok: false, status: 409, error: 'Можно править только последнее сообщение' };
  const oldReply = await getReplyTo(id, sessionId);
  if (oldReply?.source === 'booking')
    return {
      ok: false,
      status: 409,
      error: 'Сообщение в записи править нельзя. Напишите «отмена» и начните заново.',
    };
  if (oldReply) await deleteMessage(oldReply.id);
  const user = (await updateMessageContent(id, text))!;
  const history = (await getMessages(sessionId)).filter((m) => m.id < id);
  const reply = await answer(sessionId, text, history);
  const assistant = await addMessage({
    sessionId,
    role: 'assistant',
    content: reply.content,
    source: reply.source,
    qaId: reply.qaId,
  });
  return { ok: true, user, assistant };
}

/** Можно ли показать у сообщения кнопку «Изменить». */
export function editableIds(messages: ChatMessage[]): Set<number> {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUser) return new Set();
  const reply = messages.find((m) => m.id > lastUser.id && m.role === 'assistant');
  return reply?.source === 'booking' ? new Set() : new Set([lastUser.id]);
}

export { MATCH_THRESHOLD };
