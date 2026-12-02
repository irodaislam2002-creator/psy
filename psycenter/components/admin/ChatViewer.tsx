'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ChatMessage } from '@/lib/db/types';
import { adminFetch, errorText, formatDate } from './api';

const SOURCE: Record<string, string> = {
  db: 'из базы',
  ai: 'AI',
  booking: 'запись',
  crisis: 'кризис',
  fallback: 'нет ответа',
};

export function ChatViewer({ sid, initial }: { sid: string; initial: ChatMessage[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [editId, setEditId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const [toQa, setToQa] = useState<{ id: number; question: string; answer: string } | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  async function saveEdit(id: number) {
    setError('');
    const res = await adminFetch<{ item: ChatMessage }>(`/api/admin/chats/${sid}/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ content: editText }),
    });
    if (res.ok) {
      setItems((all) => all.map((m) => (m.id === id ? res.data.item : m)));
      setEditId(null);
    } else setError(errorText(res.data));
  }

  async function remove(id: number) {
    const key = `m${id}`;
    if (confirm !== key) return setConfirm(key);
    setConfirm(null);
    const res = await adminFetch(`/api/admin/chats/${sid}/messages/${id}`, { method: 'DELETE' });
    if (res.ok) setItems((all) => all.filter((m) => m.id !== id));
    else setError(errorText(res.data));
  }

  async function removeDialog() {
    if (confirm !== 'all') return setConfirm('all');
    const res = await adminFetch(`/api/admin/chats/${sid}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/admin/chats');
      router.refresh();
    } else setError(errorText(res.data));
  }

  function startToQa(i: number) {
    const answer = items[i];
    const question = [...items.slice(0, i)].reverse().find((m) => m.role === 'user');
    setToQa({ id: answer.id, question: question?.content ?? '', answer: answer.content });
    setNote('');
  }

  async function saveToQa() {
    if (!toQa) return;
    const res = await adminFetch('/api/admin/qa', {
      method: 'POST',
      body: JSON.stringify({ question: toQa.question, answer: toQa.answer, keywords: '' }),
    });
    if (res.ok) {
      setNote('Добавлено в базу вопросов.');
      setToQa(null);
    } else setError(errorText(res.data));
  }

  return (
    <>
      <div className="a-actions">
        <button type="button" className="a-btn a-btn--danger" onClick={removeDialog} data-chat-delete-all>
          {confirm === 'all' ? 'Точно удалить диалог?' : 'Удалить диалог'}
        </button>
      </div>
      <p className="a-error" role="alert">
        {error}
      </p>
      <p className="a-ok" role="status">
        {note}
      </p>
      {items.length === 0 && <p className="a-muted">В диалоге нет сообщений.</p>}
      <ol className="a-thread">
        {items.map((m, i) => (
          <li key={m.id} className={`a-msg a-msg--${m.role}`} data-message-id={m.id}>
            <div className="a-msg__meta">
              <strong>{m.role === 'user' ? 'Посетитель' : 'Ассистент'}</strong>
              {m.source && <span className="a-tag">{SOURCE[m.source] ?? m.source}</span>}
              <span>{formatDate(m.createdAt)}</span>
              {m.editedAt && <span>изменено</span>}
            </div>
            {editId === m.id ? (
              <div className="a-field">
                <label className="a-sr" htmlFor={`edit-${m.id}`}>
                  Текст сообщения
                </label>
                <textarea
                  id={`edit-${m.id}`}
                  rows={4}
                  value={editText}
                  maxLength={1500}
                  onChange={(e) => setEditText(e.target.value)}
                  data-message-edit-input
                />
                <div className="a-actions">
                  <button
                    type="button"
                    className="a-btn a-btn--primary"
                    onClick={() => saveEdit(m.id)}
                    data-message-save
                  >
                    Сохранить
                  </button>
                  <button type="button" className="a-btn" onClick={() => setEditId(null)}>
                    Отмена
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="a-msg__text">{m.content}</p>
                <div className="a-actions">
                  <button
                    type="button"
                    className="a-btn"
                    onClick={() => {
                      setEditId(m.id);
                      setEditText(m.content);
                    }}
                    data-message-edit
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    className="a-btn a-btn--danger"
                    onClick={() => remove(m.id)}
                    data-message-delete
                  >
                    {confirm === `m${m.id}` ? 'Точно удалить?' : 'Удалить'}
                  </button>
                  {m.role === 'assistant' && m.source !== 'crisis' && m.source !== 'booking' && (
                    <button type="button" className="a-btn" onClick={() => startToQa(i)} data-to-qa>
                      В базу вопросов
                    </button>
                  )}
                </div>
              </>
            )}
            {toQa?.id === m.id && (
              <form
                className="a-form a-card"
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveToQa();
                }}
              >
                <div className="a-field">
                  <label htmlFor="toqa-q">Вопрос для базы</label>
                  <input
                    id="toqa-q"
                    value={toQa.question}
                    maxLength={200}
                    onChange={(e) => setToQa({ ...toQa, question: e.target.value })}
                  />
                </div>
                <div className="a-field">
                  <label htmlFor="toqa-a">Ответ для базы</label>
                  <textarea
                    id="toqa-a"
                    rows={4}
                    value={toQa.answer}
                    maxLength={1500}
                    onChange={(e) => setToQa({ ...toQa, answer: e.target.value })}
                  />
                </div>
                <p className="a-hint">
                  Уберите из вопроса и ответа имена и личные подробности: запись увидят все посетители.
                </p>
                <div className="a-actions">
                  <button type="submit" className="a-btn a-btn--primary" data-to-qa-save>
                    Добавить в базу
                  </button>
                  <button type="button" className="a-btn" onClick={() => setToQa(null)}>
                    Отмена
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
