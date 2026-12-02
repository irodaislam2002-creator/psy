import { getDb, iso } from './client';
import type { QaEntry } from './types';

interface QaRow {
  id: number;
  question: string;
  answer: string;
  keywords: string;
  source: 'admin' | 'ai';
  created_at: unknown;
  updated_at: unknown;
}

const map = (r: QaRow): QaEntry => ({
  id: r.id,
  question: r.question,
  answer: r.answer,
  keywords: r.keywords,
  source: r.source,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});

export async function listQa(search = ''): Promise<QaEntry[]> {
  const db = await getDb();
  const q = search.trim();
  const rows = q
    ? await db.query<QaRow>(
        `select * from qa_entries where question ilike $1 or answer ilike $1 or keywords ilike $1 order by id desc`,
        [`%${q.replace(/[%_\\]/g, '\\$&')}%`],
      )
    : await db.query<QaRow>(`select * from qa_entries order by id desc`);
  return rows.map(map);
}

export async function getQa(id: number): Promise<QaEntry | null> {
  const db = await getDb();
  const rows = await db.query<QaRow>(`select * from qa_entries where id = $1`, [id]);
  return rows[0] ? map(rows[0]) : null;
}

export async function createQa(input: {
  question: string;
  answer: string;
  keywords?: string;
  source?: 'admin' | 'ai';
}): Promise<QaEntry> {
  const db = await getDb();
  const rows = await db.query<QaRow>(
    `insert into qa_entries (question, answer, keywords, source) values ($1, $2, $3, $4) returning *`,
    [input.question, input.answer, input.keywords ?? '', input.source ?? 'admin'],
  );
  return map(rows[0]);
}

export async function updateQa(
  id: number,
  input: { question: string; answer: string; keywords: string },
): Promise<QaEntry | null> {
  const db = await getDb();
  const rows = await db.query<QaRow>(
    `update qa_entries set question = $2, answer = $3, keywords = $4, updated_at = now() where id = $1 returning *`,
    [id, input.question, input.answer, input.keywords],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function deleteQa(id: number): Promise<boolean> {
  const db = await getDb();
  const rows = await db.query(`delete from qa_entries where id = $1 returning id`, [id]);
  return rows.length > 0;
}
