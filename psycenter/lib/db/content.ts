import { getDb } from './client';
import { DEFAULT_CONTENT } from '@/lib/content/defaults';
import { blockSchema } from '@/lib/content/schema';
import type { ContentKey, SiteContent } from '@/lib/content/types';

/** Весь контент сайта. Битые или пропавшие блоки подменяются значениями по умолчанию. */
export async function getContent(): Promise<SiteContent> {
  const db = await getDb();
  const rows = await db.query<{ key: string; value: unknown }>(`select key, value from site_content`);
  const out = structuredClone(DEFAULT_CONTENT) as unknown as Record<string, unknown>;
  for (const row of rows) {
    const schema = blockSchema(row.key);
    if (!schema || !(row.key in DEFAULT_CONTENT)) continue;
    const parsed = schema.safeParse(row.value);
    if (parsed.success) out[row.key] = parsed.data;
  }
  return out as unknown as SiteContent;
}

export async function getBlock<K extends ContentKey>(key: K): Promise<SiteContent[K]> {
  return (await getContent())[key];
}

export async function saveBlock(key: ContentKey, value: unknown): Promise<void> {
  const db = await getDb();
  await db.query(
    `insert into site_content (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

export async function resetBlock(key: ContentKey): Promise<void> {
  await saveBlock(key, DEFAULT_CONTENT[key]);
}
