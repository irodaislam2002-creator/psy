import type { Db } from './client';
import { DEFAULT_CONTENT } from '@/lib/content/defaults';
import { SEED_QA } from '@/lib/content/seed-qa';

/** Заполняет пустую БД. Вызывается из bootstrap и командой db:seed. */
export async function seedDatabase(db: Db): Promise<void> {
  for (const [key, value] of Object.entries(DEFAULT_CONTENT)) {
    await db.query(
      `insert into site_content (key, value) values ($1, $2::jsonb) on conflict (key) do nothing`,
      [key, JSON.stringify(value)],
    );
  }
  const have = await db.query<{ n: number }>(`select count(*)::int as n from qa_entries`);
  if ((have[0]?.n ?? 0) === 0) {
    for (const qa of SEED_QA) {
      await db.query(`insert into qa_entries (question, answer, keywords, source) values ($1, $2, $3, 'admin')`, [
        qa.question,
        qa.answer,
        qa.keywords,
      ]);
    }
  }
}
