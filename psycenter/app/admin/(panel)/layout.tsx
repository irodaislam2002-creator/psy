import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/auth';
import { countNewBookings } from '@/lib/db/bookings';
import { AdminNav } from '@/components/admin/AdminNav';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect('/admin/login');
  const fresh = await countNewBookings();
  return (
    <div className="a-shell">
      <AdminNav newBookings={fresh} />
      <main className="a-main">{children}</main>
    </div>
  );
}
