'use client';

import { useMemo, useState } from 'react';
import type { Booking, BookingStatus } from '@/lib/db/types';
import { adminFetch, errorText, formatDate } from './api';

const LABEL: Record<BookingStatus, string> = {
  new: 'Новая',
  in_progress: 'В работе',
  done: 'Выполнена',
  cancelled: 'Отменена',
};
const ORDER: BookingStatus[] = ['new', 'in_progress', 'done', 'cancelled'];

export function BookingsTable({ initial }: { initial: Booking[] }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all');
  const [confirm, setConfirm] = useState<number | null>(null);
  const [error, setError] = useState('');

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const s of ORDER) c[s] = items.filter((b) => b.status === s).length;
    return c;
  }, [items]);
  const shown = filter === 'all' ? items : items.filter((b) => b.status === filter);

  async function setStatus(id: number, status: BookingStatus) {
    setError('');
    const res = await adminFetch<{ item: Booking }>(`/api/admin/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) setItems((all) => all.map((b) => (b.id === id ? res.data.item : b)));
    else setError(errorText(res.data));
  }

  async function remove(id: number) {
    if (confirm !== id) {
      setConfirm(id);
      return;
    }
    setConfirm(null);
    const res = await adminFetch(`/api/admin/bookings/${id}`, { method: 'DELETE' });
    if (res.ok) setItems((all) => all.filter((b) => b.id !== id));
    else setError(errorText(res.data));
  }

  return (
    <>
      <div className="a-tabs" role="tablist" aria-label="Фильтр по статусу">
        {(['all', ...ORDER] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={filter === s}
            onClick={() => setFilter(s)}
            data-filter={s}
          >
            {s === 'all' ? 'Все' : LABEL[s]} <span>{counts[s]}</span>
          </button>
        ))}
      </div>
      <p className="a-error" role="alert">
        {error}
      </p>
      {shown.length === 0 ? (
        <p className="a-muted">Заявок нет.</p>
      ) : (
        <div className="a-scroll">
          <table className="a-table" data-bookings>
            <thead>
              <tr>
                <th>№</th>
                <th>Когда</th>
                <th>Имя</th>
                <th>Телефон</th>
                <th>Направление</th>
                <th>Комментарий</th>
                <th>Источник</th>
                <th>Статус</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.map((b) => (
                <tr key={b.id} data-booking-id={b.id}>
                  <td>{b.id}</td>
                  <td>{formatDate(b.createdAt)}</td>
                  <td>{b.name}</td>
                  <td>
                    <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}>{b.phone}</a>
                  </td>
                  <td>{b.service}</td>
                  <td>{b.comment || '—'}</td>
                  <td>{b.origin === 'chat' ? 'Чат' : 'Форма'}</td>
                  <td>
                    <label className="a-sr" htmlFor={`st-${b.id}`}>
                      Статус заявки {b.id}
                    </label>
                    <select
                      id={`st-${b.id}`}
                      value={b.status}
                      onChange={(e) => setStatus(b.id, e.target.value as BookingStatus)}
                      data-status-select
                    >
                      {ORDER.map((s) => (
                        <option key={s} value={s}>
                          {LABEL[s]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="a-btn a-btn--danger"
                      onClick={() => remove(b.id)}
                      data-delete
                    >
                      {confirm === b.id ? 'Точно удалить?' : 'Удалить'}
                    </button>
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
