import { getDb, iso } from './client';
import type { BookingDraft, ChatMessage, ChatSessionSummary, MessageSource } from './types';

interface MsgRow {
  id: number;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  source: MessageSource | null;
  qa_id: number | null;
  edited_at: unknown;
  created_at: unknown;
}

const map = (r: MsgRow): ChatMessage => ({
  id: r.id,
  sessionId: r.session_id,
  role: r.role,
  content: r.content,
  source: r.source,
  qaId: r.qa_id,
  editedAt: r.edited_at ? iso(r.edited_at) : null,
  createdAt: iso(r.created_at),
});

export async function ensureSession(id: string, ipHash: string | null): Promise<void> {
  const db = await getDb();
  await db.query(
    `insert into chat_sessions (id, ip_hash) values ($1, $2)
     on conflict (id) do update set last_at = now()`,
    [id, ipHash],
  );
}

export async function sessionExists(id: string): Promise<boolean> {
  const db = await getDb();
  return (await db.query(`select 1 from chat_sessions where id = $1`, [id])).length > 0;
}

export async function getMessages(sessionId: string): Promise<ChatMessage[]> {
  const db = await getDb();
  const rows = await db.query<MsgRow>(`select * from chat_messages where session_id = $1 order by id`, [
    sessionId,
  ]);
  return rows.map(map);
}

export async function getMessage(id: number): Promise<ChatMessage | null> {
  const db = await getDb();
  const rows = await db.query<MsgRow>(`select * from chat_messages where id = $1`, [id]);
  return rows[0] ? map(rows[0]) : null;
}

export async function addMessage(input: {
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  source?: MessageSource | null;
  qaId?: number | null;
}): Promise<ChatMessage> {
  const db = await getDb();
  const rows = await db.query<MsgRow>(
    `insert into chat_messages (session_id, role, content, source, qa_id) values ($1, $2, $3, $4, $5) returning *`,
    [input.sessionId, input.role, input.content, input.source ?? null, input.qaId ?? null],
  );
  return map(rows[0]);
}

export async function updateMessageContent(id: number, content: string): Promise<ChatMessage | null> {
  const db = await getDb();
  const rows = await db.query<MsgRow>(
    `update chat_messages set content = $2, edited_at = now() where id = $1 returning *`,
    [id, content],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function deleteMessage(id: number): Promise<boolean> {
  const db = await getDb();
  return (await db.query(`delete from chat_messages where id = $1 returning id`, [id])).length > 0;
}

/** Ответ ассистента, идущий сразу после сообщения пользователя. */
export async function getReplyTo(messageId: number, sessionId: string): Promise<ChatMessage | null> {
  const db = await getDb();
  const rows = await db.query<MsgRow>(
    `select * from chat_messages where session_id = $1 and id > $2 order by id limit 1`,
    [sessionId, messageId],
  );
  const next = rows[0] ? map(rows[0]) : null;
  return next && next.role === 'assistant' ? next : null;
}

export async function deleteSession(id: string): Promise<boolean> {
  const db = await getDb();
  return (await db.query(`delete from chat_sessions where id = $1 returning id`, [id])).length > 0;
}

export async function clearMessages(sessionId: string): Promise<void> {
  const db = await getDb();
  await db.query(`delete from chat_messages where session_id = $1`, [sessionId]);
  await db.query(`update chat_sessions set booking_draft = null where id = $1`, [sessionId]);
}

export async function getDraft(sessionId: string): Promise<BookingDraft | null> {
  const db = await getDb();
  const rows = await db.query<{ booking_draft: BookingDraft | null }>(
    `select booking_draft from chat_sessions where id = $1`,
    [sessionId],
  );
  return rows[0]?.booking_draft ?? null;
}

export async function setDraft(sessionId: string, draft: BookingDraft | null): Promise<void> {
  const db = await getDb();
  await db.query(`update chat_sessions set booking_draft = $2::jsonb where id = $1`, [
    sessionId,
    draft ? JSON.stringify(draft) : null,
  ]);
}

export async function countRecentUserMessages(sessionId: string, seconds: number): Promise<number> {
  const db = await getDb();
  const rows = await db.query<{ n: number }>(
    `select count(*)::int as n from chat_messages
     where session_id = $1 and role = 'user' and created_at > now() - ($2 || ' seconds')::interval`,
    [sessionId, String(seconds)],
  );
  return rows[0]?.n ?? 0;
}

export async function countRecentUserMessagesByIp(ipHash: string, seconds: number): Promise<number> {
  const db = await getDb();
  const rows = await db.query<{ n: number }>(
    `select count(*)::int as n from chat_messages m join chat_sessions s on s.id = m.session_id
     where s.ip_hash = $1 and m.role = 'user' and m.created_at > now() - ($2 || ' seconds')::interval`,
    [ipHash, String(seconds)],
  );
  return rows[0]?.n ?? 0;
}

export async function listSessions(): Promise<ChatSessionSummary[]> {
  const db = await getDb();
  const rows = await db.query<{
    id: string;
    created_at: unknown;
    last_at: unknown;
    n: number;
    last_message: string | null;
    booked: boolean;
  }>(
    `select s.id, s.created_at, s.last_at,
            (select count(*)::int from chat_messages m where m.session_id = s.id) as n,
            (select content from chat_messages m where m.session_id = s.id order by m.id desc limit 1) as last_message,
            exists(select 1 from bookings b where b.session_id = s.id) as booked
     from chat_sessions s
     where exists(select 1 from chat_messages m where m.session_id = s.id)
     order by s.last_at desc limit 200`,
  );
  return rows.map((r) => ({
    id: r.id,
    createdAt: iso(r.created_at),
    lastAt: iso(r.last_at),
    messageCount: r.n,
    lastMessage: r.last_message ?? '',
    hasBooking: Boolean(r.booked),
  }));
}

export async function countSessions(): Promise<number> {
  const db = await getDb();
  const rows = await db.query<{ n: number }>(`select count(*)::int as n from chat_sessions`);
  return rows[0]?.n ?? 0;
}
