import Link from 'next/link';
import { listSessions } from '@/lib/db/chat';
import { formatDate } from '@/components/admin/api';

export const dynamic = 'force-dynamic';

export default async function ChatsPage() {
  const items = await listSessions();
  return (
    <>
      <h1>Журнал чатов</h1>
      {items.length === 0 ? (
        <p className="a-muted">Диалогов пока нет.</p>
      ) : (
        <div className="a-scroll">
          <table className="a-table" data-chats>
            <thead>
              <tr>
                <th>Последнее сообщение</th>
                <th>Когда</th>
                <th>Сообщений</th>
                <th>Заявка</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id} data-chat-id={s.id}>
                  <td className="a-clip">{s.lastMessage}</td>
                  <td>{formatDate(s.lastAt)}</td>
                  <td>{s.messageCount}</td>
                  <td>{s.hasBooking ? 'Да' : '—'}</td>
                  <td>
                    <Link href={`/admin/chats/${s.id}`}>Открыть</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
