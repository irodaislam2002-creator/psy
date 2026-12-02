'use client';

import { useState } from 'react';
import type { Field } from '@/lib/content/schema';
import { adminFetch, errorText } from './api';

type Obj = Record<string, unknown>;

function blank(fields: Field[]): Obj {
  const o: Obj = {};
  for (const f of fields) o[f.name] = f.type === 'tags' || f.type === 'list' ? [] : '';
  return o;
}

function TagsInput({
  name,
  label,
  hint,
  value,
  onChange,
}: {
  name: string;
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [text, setText] = useState(value.join(', '));
  return (
    <div className="a-field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(
            e.target.value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          );
        }}
        aria-describedby={`${name}-hint`}
      />
      <p className="a-hint" id={`${name}-hint`}>
        {hint ?? 'Перечислите через запятую.'}
      </p>
    </div>
  );
}

function FieldEditor({
  field,
  path,
  value,
  onChange,
}: {
  field: Field;
  path: string;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  if (field.type === 'text') {
    return (
      <div className="a-field">
        <label htmlFor={path}>{field.label}</label>
        <input
          id={path}
          name={path}
          value={String(value ?? '')}
          maxLength={field.max}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={field.hint ? `${path}-hint` : undefined}
        />
        {field.hint && (
          <p className="a-hint" id={`${path}-hint`}>
            {field.hint}
          </p>
        )}
      </div>
    );
  }
  if (field.type === 'textarea') {
    return (
      <div className="a-field">
        <label htmlFor={path}>{field.label}</label>
        <textarea
          id={path}
          name={path}
          rows={field.rows ?? 3}
          value={String(value ?? '')}
          maxLength={field.max}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={field.hint ? `${path}-hint` : undefined}
        />
        {field.hint && (
          <p className="a-hint" id={`${path}-hint`}>
            {field.hint}
          </p>
        )}
      </div>
    );
  }
  if (field.type === 'tags') {
    return (
      <TagsInput
        name={path}
        label={field.label}
        hint={field.hint}
        value={(value as string[]) ?? []}
        onChange={onChange}
      />
    );
  }
  const items = (value as Obj[]) ?? [];
  const set = (next: Obj[]) => onChange(next);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };
  return (
    <fieldset className="a-list">
      <legend>{field.label}</legend>
      {items.length === 0 && <p className="a-muted">Список пуст.</p>}
      {items.map((item, i) => (
        <div className="a-item" key={`${path}.${i}`} data-list-item>
          <div className="a-item__head">
            <strong>
              {field.itemLabel} {i + 1}
            </strong>
            <div className="a-item__tools">
              <button
                type="button"
                className="a-btn"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label={`${field.itemLabel} ${i + 1}: выше`}
              >
                Выше
              </button>
              <button
                type="button"
                className="a-btn"
                onClick={() => move(i, 1)}
                disabled={i === items.length - 1}
                aria-label={`${field.itemLabel} ${i + 1}: ниже`}
              >
                Ниже
              </button>
              <button
                type="button"
                className="a-btn a-btn--danger"
                onClick={() => set(items.filter((_, k) => k !== i))}
                aria-label={`${field.itemLabel} ${i + 1}: удалить`}
                data-item-delete
              >
                Удалить
              </button>
            </div>
          </div>
          {field.fields.map((f) => (
            <FieldEditor
              key={f.name}
              field={f}
              path={`${path}.${i}.${f.name}`}
              value={item[f.name]}
              onChange={(v) => set(items.map((it, k) => (k === i ? { ...it, [f.name]: v } : it)))}
            />
          ))}
        </div>
      ))}
      {(field.max === undefined || items.length < field.max) && (
        <button
          type="button"
          className="a-btn"
          onClick={() => set([...items, blank(field.fields)])}
          data-item-add
        >
          Добавить: {field.itemLabel.toLowerCase()}
        </button>
      )}
    </fieldset>
  );
}

export function BlockEditor({
  blockKey,
  fields,
  initial,
}: {
  blockKey: string;
  fields: Field[];
  initial: Obj;
}) {
  const [value, setValue] = useState<Obj>(initial);
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState<{ kind: 'idle' | 'ok' | 'error'; text: string }>({
    kind: 'idle',
    text: '',
  });
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus({ kind: 'idle', text: '' });
    const res = await adminFetch(`/api/admin/content/${blockKey}`, {
      method: 'PUT',
      body: JSON.stringify(value),
    });
    setBusy(false);
    setStatus(
      res.ok
        ? { kind: 'ok', text: 'Сохранено. Изменения уже на сайте.' }
        : { kind: 'error', text: errorText(res.data) || 'Не удалось сохранить' },
    );
  }

  async function reset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setBusy(true);
    const res = await adminFetch<{ value: Obj }>(`/api/admin/content/${blockKey}`, { method: 'DELETE' });
    setBusy(false);
    if (res.ok) {
      setValue(res.data.value);
      setVersion((v) => v + 1);
      setStatus({ kind: 'ok', text: 'Блок сброшен к исходному тексту.' });
    } else {
      setStatus({ kind: 'error', text: errorText(res.data) });
    }
  }

  return (
    <form className="a-form" onSubmit={save} key={version} data-block-form={blockKey}>
      {fields.map((f) => (
        <FieldEditor
          key={f.name}
          field={f}
          path={f.name}
          value={value[f.name]}
          onChange={(v) => setValue((cur) => ({ ...cur, [f.name]: v }))}
        />
      ))}
      <div className="a-actions">
        <button type="submit" className="a-btn a-btn--primary" disabled={busy} data-save>
          Сохранить
        </button>
        <button type="button" className="a-btn" onClick={reset} disabled={busy}>
          {confirmReset ? 'Точно сбросить?' : 'Сбросить к исходному'}
        </button>
        <a className="a-btn" href="/" target="_blank" rel="noreferrer">
          Открыть сайт
        </a>
      </div>
      <p className={status.kind === 'error' ? 'a-error' : 'a-ok'} role="status" data-save-status>
        {status.text}
      </p>
    </form>
  );
}
