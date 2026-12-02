import { deleteQa, updateQa } from '@/lib/db/qa';
import { guard, parseId, qaInput } from '@/lib/admin-api';
import { fail, json, readJson } from '@/lib/request';
import { fieldErrors } from '@/lib/validation';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const id = await parseId(ctx);
  if (!id) return fail(404, 'Запись не найдена');
  const parsed = qaInput.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'Проверьте поля', fieldErrors(parsed.error));
  const item = await updateQa(id, parsed.data);
  return item ? json({ item }) : fail(404, 'Запись не найдена');
}

export async function DELETE(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const id = await parseId(ctx);
  if (!id) return fail(404, 'Запись не найдена');
  return (await deleteQa(id)) ? json({ ok: true }) : fail(404, 'Запись не найдена');
}
