import { z } from 'zod';
import { deleteBooking, updateBookingStatus } from '@/lib/db/bookings';
import { BOOKING_STATUSES } from '@/lib/db/types';
import { guard, parseId } from '@/lib/admin-api';
import { fail, json, readJson } from '@/lib/request';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const id = await parseId(ctx);
  const parsed = z
    .object({ status: z.enum(BOOKING_STATUSES as [string, ...string[]]) })
    .safeParse(await readJson(req));
  if (!id || !parsed.success) return fail(400, 'Неверный статус');
  const item = await updateBookingStatus(id, parsed.data.status as (typeof BOOKING_STATUSES)[number]);
  return item ? json({ item }) : fail(404, 'Заявка не найдена');
}

export async function DELETE(req: Request, ctx: Ctx) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const id = await parseId(ctx);
  if (!id) return fail(404, 'Заявка не найдена');
  return (await deleteBooking(id)) ? json({ ok: true }) : fail(404, 'Заявка не найдена');
}
