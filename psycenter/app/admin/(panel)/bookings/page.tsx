import { listBookings } from '@/lib/db/bookings';
import { BookingsTable } from '@/components/admin/BookingsTable';

export const dynamic = 'force-dynamic';

export default async function BookingsPage() {
  return (
    <>
      <h1>Заявки</h1>
      <BookingsTable initial={await listBookings()} />
    </>
  );
}
