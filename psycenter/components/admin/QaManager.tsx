'use client';

import { useMemo, useState } from 'react';
import type { QaEntry } from '@/lib/db/types';
import { adminFetch, errorText, formatDate } from './api';

interface Draft {
  question: string;
  answer: string;
  keywords: string;
}
const EMPTY: Draft = { question: '', answer: '', keywords: '' };

function QaForm({
  draft,
  onChange,
  onSubmit,
  onCancel,
  submitLabel,
  error,
  prefix,
}: {
  draft: Draft;
  onChange: (d: Draft) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  submitLabel: string;
  error: string;
  prefix: string;
}) {
  return (
    <form
      className="a-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="a-field">
        <label htmlFor={`${prefix}-q`}>Вопрос</label>
        <input
          id={`${prefix}-q`}
          name="question"
          value={draft.question}
          maxLength={200}
          onChange={(e) => onChange({ ...draft, question: e.target.value })}
        />
      </div>
      <div className="a-field">
        <label htmlFor={`${prefix}-a`}>Ответ</label>
        <textarea
          id={`${prefix}-a`}
          name="answer"
          rows={4}
          value={draft.answer}
          maxLength={1500}
          onChange={(e) => onChange({ ...draft, answer: e.target.value })}
        />
      </div>
      <div className="a-field">
        <label htmlFor={`${prefix}-k`}>Ключевые слова (синонимы, через пробел)</label>
        <input
          id={`${prefix}-k`}
          name="keywords"
          value={draft.keywords}
          maxLength={300}
          onChange={(e) => onChange({ ...draft, keywords: e.target.value })}
        />
      </div>
      <div className="a-actions">
        <button type="submit" className="a-btn a-btn--primary" data-qa-submit>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="a-btn" onClick={onCancel}>
            Отмена
          </button>
        )}
      </div>
      <p className="a-error" role="alert">
        {error}
      </p>
    </form>
  );
}

export function QaManager({ initial }: { initial: QaEntry[] }) {
  const [items, setItems] = useState(initial);
  const [search, setSearch] = useState('');
  const [source, setSource] = useState<'all' | 'admin' | 'ai'>('all');
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editId, setEditId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(EMPTY);
  const [confirm, setConfirm] = useState<number | null>(null);
  const [error, setError] = useState('');

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (source === 'all' || i.source === source) &&
        (!q || `${i.question} ${i.answer} ${i.keywords}`.toLowerCase().includes(q)),
    );
  }, [items, search, source]);

  async function create() {
    setError('');
    const res = await adminFetch<{ item: QaEntry }>('/api/admin/qa', {
      method: 'POST',
      body: JSON.stringify(draft),
    });
    if (res.ok) {
      setItems((all) => [res.data.item, ...all]);
      setDraft(EMPTY);
      setAdding(false);
    } else setError(errorText(res.data));
  }

  async function update(id: number) {
    setError('');
    const res = await adminFetch<{ item: QaEntry }>(`/api/admin/qa/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(editDraft),
    });
    if (res.ok) {
      setItems((all) => all.map((i) => (i.id === id ? res.data.item : i)));
      setEditId(null);
    } else setError(errorText(res.data));
  }

  async function remove(id: number) {
    if (confirm !== id) {
      setConfirm(id);
      return;
    }
    setConfirm(null);
    const res = await adminFetch(`/api/admin/qa/${id}`, { method: 'DELETE' });
    if (res.ok) setItems((all) => all.filter((i) => i.id !== id));
    else setError(errorText(res.data));
  }

  return (
    <>
      <div className="a-toolbar">
        <div className="a-field a-field--inline">
          <label htmlFor="qa-search">Поиск</label>
          <input
            id="qa-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Вопрос, ответ или слово"
          />
        </div>
        <div className="a-field a-field--inline">
          <label htmlFor="qa-source">Источник</label>
          <select id="qa-source" value={source} onChange={(e) => setSource(e.target.value as typeof source)}>
            <option value="all">Все</option>
            <option value="admin">Добавлены вручную</option>
            <option value="ai">Записаны ассистентом</option>
          </select>
        </div>
        <button
          type="button"
          className="a-btn a-btn--primary"
          onClick={() => setAdding((v) => !v)}
          data-qa-add
        >
          {adding ? 'Скрыть форму' : 'Добавить вопрос'}
        </button>
      </div>

      {adding && (
        <section className="a-card" aria-label="Новый вопрос">
          <h2>Новый вопрос</h2>
          <QaForm
            prefix="new"
            draft={draft}
            onChange={setDraft}
            onSubmit={create}
            onCancel={() => setAdding(false)}
            submitLabel="Добавить"
            error={error}
          />
        </section>
      )}
      {!adding && (
        <p className="a-error" role="alert">
          {error}
        </p>
      )}

      <p className="a-muted" data-qa-count>
        Записей: {shown.length} из {items.length}
      </p>
      <ul className="a-qa">
        {shown.map((i) => (
          <li key={i.id} className="a-card" data-qa-id={i.id}>
            {editId === i.id ? (
              <QaForm
                prefix={`e${i.id}`}
                draft={editDraft}
                onChange={setEditDraft}
                onSubmit={() => update(i.id)}
                onCancel={() => setEditId(null)}
                submitLabel="Сохранить"
                error={error}
              />
            ) : (
              <>
                <div className="a-qa__head">
                  <h3>{i.question}</h3>
                  <span className={`a-tag a-tag--${i.source}`}>{i.source === 'ai' ? 'AI' : 'Админ'}</span>
                </div>
                <p className="a-qa__answer">{i.answer}</p>
                {i.keywords && <p className="a-muted">Слова: {i.keywords}</p>}
                <p className="a-muted">Обновлено {formatDate(i.updatedAt)}</p>
                <div className="a-actions">
                  <button
                    type="button"
                    className="a-btn"
                    onClick={() => {
                      setEditId(i.id);
                      setEditDraft({ question: i.question, answer: i.answer, keywords: i.keywords });
                      setError('');
                    }}
                    data-qa-edit
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    className="a-btn a-btn--danger"
                    onClick={() => remove(i.id)}
                    data-qa-delete
                  >
                    {confirm === i.id ? 'Точно удалить?' : 'Удалить'}
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
