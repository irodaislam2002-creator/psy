import { neon } from '@neondatabase/serverless';
import { env } from '@/lib/env';
import { SCHEMA } from './schema';

export type Row = Record<string, unknown>;

export interface Db {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
}

type Global = typeof globalThis & { __psyDb?: Promise<Db> };

async function createNeon(url: string): Promise<Db> {
  const sql = neon(url);
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.query(text, params)) as T[];
    },
  };
}

async function createPglite(dir: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  if (dir !== 'memory') {
    const { mkdirSync } = await import('node:fs');
    const { dirname } = await import('node:path');
    mkdirSync(dirname(dir), { recursive: true });
  }
  const pg = dir === 'memory' ? new PGlite() : new PGlite(dir);
  await pg.waitReady;
  return {
    async query<T>(text: string, params: unknown[] = []) {
      const res = await pg.query<T>(text, params);
      return res.rows;
    },
  };
}

async function bootstrap(db: Db): Promise<Db> {
  const exists = await db.query<{ t: string | null }>(`select to_regclass('public.bookings')::text as t`);
  if (!exists[0]?.t) {
    for (const stmt of SCHEMA) await db.query(stmt);
  }
  const seeded = await db.query(`select 1 from site_content limit 1`);
  if (seeded.length === 0) {
    const { seedDatabase } = await import('./seed');
    await seedDatabase(db);
  }
  return db;
}

/** Единый клиент: Neon при DATABASE_URL, иначе локальная PGlite. Один экземпляр на процесс. */
export function getDb(): Promise<Db> {
  const g = globalThis as Global;
  if (!g.__psyDb) {
    const url = env.databaseUrl;
    const base = url ? createNeon(url) : createPglite(env.pgliteDir);
    g.__psyDb = base.then(bootstrap).catch((err) => {
      g.__psyDb = undefined;
      throw err;
    });
  }
  return g.__psyDb;
}

/** Для тестов: сбросить кэш клиента. */
export function resetDbForTests(): void {
  (globalThis as Global).__psyDb = undefined;
}

export function iso(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return v == null ? '' : String(v);
}
