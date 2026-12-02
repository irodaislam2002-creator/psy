import Link from 'next/link';
import { listBookings } from '@/lib/db/bookings';
import { countSessions } from '@/lib/db/chat';
import { listQa } from '@/lib/db/qa';
import { formatDate } from '@/components/admin/api';

export const dynamic = 'force-dynamic';

export default async function Overview() {
  const [bookings, sessions, qa] = await Promise.all([listBookings(), countSessions(), listQa()]);
  const fresh = bookings.filter((b) => b.status === 'new');
  const ai = qa.filter((q) => q.source === 'ai').length;
  return (
    <>
      <h1>Обзор</h1>
      <ul className="a-stats">
        <li className="a-card">
          <span className="a-stat__n">{fresh.length}</span>
          <span>новых заявок</span>
          <Link href="/admin/bookings">Открыть заявки</Link>
        </li>
        <li className="a-card">
          <span className="a-stat__n">{bookings.length}</span>
          <span>заявок всего</span>
        </li>
        <li className="a-card">
          <span className="a-stat__n">{sessions}</span>
          <span>диалогов в чате</span>
          <Link href="/admin/chats">Журнал чатов</Link>
        </li>
        <li className="a-card">
          <span className="a-stat__n">{qa.length}</span>
          <span>
            вопросов в базе, из них {ai} от AI
          </span>
          <Link href="/admin/qa">База вопросов</Link>
        </li>
      </ul>
      <h2>Последние заявки</h2>
      {bookings.length === 0 ? (
        <p className="a-muted">Заявок пока нет.</p>
      ) : (
        <table className="a-table">
          <thead>
            <tr>
              <th>Когда</th>
              <th>Имя</th>
              <th>Телефон</th>
              <th>Направление</th>
              <th>Источник</th>
            </tr>
          </thead>
          <tbody>
            {bookings.slice(0, 5).map((b) => (
              <tr key={b.id}>
                <td>{formatDate(b.createdAt)}</td>
                <td>{b.name}</td>
                <td>{b.phone}</td>
                <td>{b.service}</td>
                <td>{b.origin === 'chat' ? 'Чат' : 'Форма'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
