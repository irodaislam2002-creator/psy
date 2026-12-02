import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
import type { ChatMessage } from '@/lib/db/types';
import { editableIds } from './engine';

export const SID_COOKIE = 'psy_sid';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function readSid(): Promise<string | null> {
  const v = (await cookies()).get(SID_COOKIE)?.value;
  return v && UUID.test(v) ? v : null;
}

/** Читает сессию из куки или создаёт новую и ставит куку. */
export async function ensureSid(): Promise<string> {
  const existing = await readSid();
  if (existing) return existing;
  const id = randomUUID();
  (await cookies()).set(SID_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return id;
}

export interface PublicMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  source: ChatMessage['source'];
  edited: boolean;
  canEdit: boolean;
}

export function toPublic(messages: ChatMessage[]): PublicMessage[] {
  const editable = editableIds(messages);
  return messages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    source: m.source,
    edited: Boolean(m.editedAt),
    canEdit: editable.has(m.id),
  }));
}
