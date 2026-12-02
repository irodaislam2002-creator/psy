import { BLOCK_KEYS, blockSchema } from '@/lib/content/schema';
import type { ContentKey } from '@/lib/content/types';
import { getBlock, resetBlock, saveBlock } from '@/lib/db/content';
import { guard } from '@/lib/admin-api';
import { fail, json, readJson } from '@/lib/request';
import { fieldErrors } from '@/lib/validation';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ key: string }> };

async function keyOf(ctx: Ctx): Promise<ContentKey | null> {
  const key = (await ctx.params).key;
  return (BLOCK_KEYS as string[]).includes(key) ? (key as ContentKey) : null;
}

export async function GET(req: Request, ctx: Ctx) {
  const denied = await guard(req, false);
  if (denied) return denied;
  const key = await keyOf(ctx);
  if (!key) return fail(404, 'Блок не найден');
  return json({ key, value: await getBlock(key) });
}

export async function PUT(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const key = await keyOf(ctx);
  if (!key) return fail(404, 'Блок не найден');
  const parsed = blockSchema(key)!.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'Проверьте поля блока', fieldErrors(parsed.error));
  await saveBlock(key, parsed.data);
  return json({ key, value: parsed.data });
}

/** Сброс блока к исходному тексту. */
export async function DELETE(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const key = await keyOf(ctx);
  if (!key) return fail(404, 'Блок не найден');
  await resetBlock(key);
  return json({ key, value: await getBlock(key) });
}
