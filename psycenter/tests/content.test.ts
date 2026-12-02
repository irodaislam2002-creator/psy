import { describe, expect, it } from 'vitest';
import { DEFAULT_CONTENT } from '@/lib/content/defaults';
import { BLOCKS, BLOCK_KEYS, blockSchema } from '@/lib/content/schema';

describe('схема контента', () => {
  it('описывает каждый блок по умолчанию и ничего лишнего', () => {
    expect([...BLOCK_KEYS].sort()).toEqual(Object.keys(DEFAULT_CONTENT).sort());
  });

  it.each(BLOCKS.map((b) => b.key))('значения по умолчанию проходят проверку: %s', (key) => {
    const schema = blockSchema(key)!;
    const res = schema.safeParse(DEFAULT_CONTENT[key]);
    expect(res.success, JSON.stringify(res.success ? '' : res.error.issues)).toBe(true);
  });

  it('отклоняет слишком длинный текст и неверный тип', () => {
    const schema = blockSchema('seo')!;
    expect(schema.safeParse({ title: 'x'.repeat(200), description: 'ok' }).success).toBe(false);
    expect(schema.safeParse({ title: 1, description: 'ok' }).success).toBe(false);
  });
});
