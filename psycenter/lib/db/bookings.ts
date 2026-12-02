import { getDb, iso } from './client';
import type { Booking, BookingStatus } from './types';

interface BookingRow {
  id: number;
  name: string;
  phone: string;
  service: string;
  comment: string;
  origin: 'form' | 'chat';
  session_id: string | null;
  status: BookingStatus;
  created_at: unknown;
  updated_at: unknown;
}

const map = (r: BookingRow): Booking => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  service: r.service,
  comment: r.comment,
  origin: r.origin,
  sessionId: r.session_id,
  status: r.status,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});

export async function createBooking(input: {
  name: string;
  phone: string;
  service: string;
  comment?: string;
  origin: 'form' | 'chat';
  sessionId?: string | null;
  ipHash?: string | null;
}): Promise<Booking> {
  const db = await getDb();
  const rows = await db.query<BookingRow>(
    `insert into bookings (name, phone, service, comment, origin, session_id, ip_hash)
     values ($1, $2, $3, $4, $5, $6, $7) returning *`,
    [
      input.name,
      input.phone,
      input.service,
      input.comment ?? '',
      input.origin,
      input.sessionId ?? null,
      input.ipHash ?? null,
    ],
  );
  return map(rows[0]);
}

export async function listBookings(status?: BookingStatus): Promise<Booking[]> {
  const db = await getDb();
  const rows = status
    ? await db.query<BookingRow>(
        `select * from bookings where status = $1 order by created_at desc, id desc`,
        [status],
      )
    : await db.query<BookingRow>(`select * from bookings order by created_at desc, id desc`);
  return rows.map(map);
}

export async function updateBookingStatus(id: number, status: BookingStatus): Promise<Booking | null> {
  const db = await getDb();
  const rows = await db.query<BookingRow>(
    `update bookings set status = $2, updated_at = now() where id = $1 returning *`,
    [id, status],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function deleteBooking(id: number): Promise<boolean> {
  const db = await getDb();
  const rows = await db.query(`delete from bookings where id = $1 returning id`, [id]);
  return rows.length > 0;
}

export async function countBookingsByIp(ipHash: string, seconds: number): Promise<number> {
  const db = await getDb();
  const rows = await db.query<{ n: number }>(
    `select count(*)::int as n from bookings where ip_hash = $1 and created_at > now() - ($2 || ' seconds')::interval`,
    [ipHash, String(seconds)],
  );
  return rows[0]?.n ?? 0;
}

export async function countNewBookings(): Promise<number> {
  const db = await getDb();
  const rows = await db.query<{ n: number }>(`select count(*)::int as n from bookings where status = 'new'`);
  return rows[0]?.n ?? 0;
}
