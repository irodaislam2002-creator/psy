'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { adminFetch } from './api';

const LINKS = [
  { href: '/admin', label: 'Обзор' },
  { href: '/admin/bookings', label: 'Заявки' },
  { href: '/admin/content', label: 'Контент сайта' },
  { href: '/admin/qa', label: 'База вопросов' },
  { href: '/admin/chats', label: 'Журнал чатов' },
];

export function AdminNav({ newBookings }: { newBookings: number }) {
  const path = usePathname();
  const router = useRouter();

  async function logout() {
    await adminFetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <aside className="a-side">
      <Link href="/admin" className="a-brand">
        ОПОРА <small>админка</small>
      </Link>
      <nav aria-label="Разделы админки">
        {LINKS.map((l) => {
          const active = l.href === '/admin' ? path === '/admin' : path.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} aria-current={active ? 'page' : undefined}>
              {l.label}
              {l.href === '/admin/bookings' && newBookings > 0 && (
                <span className="a-badge" aria-label={`новых: ${newBookings}`}>
                  {newBookings}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="a-side__foot">
        <a href="/" target="_blank" rel="noreferrer">
          Открыть сайт
        </a>
        <button type="button" onClick={logout} className="a-link-btn">
          Выйти
        </button>
      </div>
    </aside>
  );
}
