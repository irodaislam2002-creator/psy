import { listBookings } from '@/lib/db/bookings';
import { BOOKING_STATUSES, type BookingStatus } from '@/lib/db/types';
import { guard } from '@/lib/admin-api';
import { json } from '@/lib/request';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await guard(req, false);
  if (denied) return denied;
  const status = new URL(req.url).searchParams.get('status') as BookingStatus | null;
  return json({
    items: await listBookings(status && BOOKING_STATUSES.includes(status) ? status : undefined),
  });
}
