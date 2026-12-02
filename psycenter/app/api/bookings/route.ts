import { countBookingsByIp, createBooking } from '@/lib/db/bookings';
import { bookingInput, fieldErrors } from '@/lib/validation';
import { fail, ipHash, json, readJson, sameOrigin } from '@/lib/request';
import { hit, rateLimitDisabled } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён');
  const ip = ipHash(req);
  if (
    !hit(`booking:${ip}`, 5, 60 * 60 * 1000) ||
    (!rateLimitDisabled() && (await countBookingsByIp(ip, 3600)) >= 5)
  ) {
    return fail(429, 'Слишком много заявок. Позвоните нам или попробуйте позже.');
  }
  const body = await readJson(req);
  const parsed = bookingInput.safeParse(body);
  if (!parsed.success) return fail(400, 'Проверьте поля формы', fieldErrors(parsed.error));
  const { name, phone, service, comment } = parsed.data;
  const booking = await createBooking({ name, phone, service, comment, origin: 'form', ipHash: ip });
  return json({ id: booking.id }, 201);
}
