'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface AssistantConfig {
  name: string;
  greeting: string;
  quick: string[];
  disclaimer: string;
}

interface Msg {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  source: string | null;
  edited: boolean;
  canEdit: boolean;
}

async function api<T>(
  url: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  return { ok: res.ok, status: res.status, data };
}

function ChatIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5v-8Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ChatWidget({ config }: { config: AssistantConfig }) {
  const reduce = useReducedMotion();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const loadHistory = useCallback(async () => {
    const res = await api<{ messages: Msg[] }>('/api/chat/history');
    if (res.ok) setMessages(res.data.messages);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [messages, busy, open, reduce]);

  useEffect(() => {
    if (!confirmClear) return;
    const t = setTimeout(() => setConfirmClear(false), 4000);
    return () => clearTimeout(t);
  }, [confirmClear]);

  function openChat() {
    setOpen(true);
    if (!loaded) void loadHistory();
  }

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  async function send(text: string) {
    const value = text.trim();
    if (!value || busy) return;
    setError('');
    setBusy(true);
    setInput('');
    setMessages((m) => [
      ...m,
      { id: -1, role: 'user', content: value, source: null, edited: false, canEdit: false },
    ]);
    const res = await api<{ messages: Msg[] }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message: value }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setMessages(res.data.messages);
    } else {
      setMessages((m) => m.filter((x) => x.id !== -1));
      setInput(value);
      setError(res?.data.error ?? 'Нет связи с сервером. Попробуйте ещё раз.');
    }
    inputRef.current?.focus();
  }

  async function saveEdit() {
    if (!editing || !editing.text.trim() || busy) return;
    setBusy(true);
    setError('');
    const res = await api<{ messages: Msg[] }>(`/api/chat/messages/${editing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ content: editing.text }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setMessages(res.data.messages);
      setEditing(null);
    } else {
      setError(res?.data.error ?? 'Не удалось изменить сообщение.');
    }
  }

  async function remove(id: number) {
    setError('');
    const res = await api<{ messages: Msg[] }>(`/api/chat/messages/${id}`, { method: 'DELETE' }).catch(
      () => null,
    );
    if (res?.ok) setMessages(res.data.messages);
    else setError(res?.data.error ?? 'Не удалось удалить сообщение.');
  }

  async function clearAll() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    const res = await api('/api/chat', { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      setMessages([]);
      setEditing(null);
      setError('');
    }
  }

  const enter = reduce ? { duration: 0 } : { duration: 0.22, ease: [0.22, 0.61, 0.36, 1] as const };
  const hasUser = messages.some((m) => m.role === 'user');

  return (
    <div className="chat" data-chat>
      <AnimatePresence>
        {open && (
          <motion.section
            key="panel"
            id={`${uid}-panel`}
            className="chat__panel"
            role="dialog"
            aria-label={config.name}
            data-chat-panel
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
            transition={enter}
            onKeyDown={(e) => e.key === 'Escape' && close()}
          >
            <header className="chat__head">
              <div>
                <h2 className="chat__title">{config.name}</h2>
                <p className="chat__disclaimer">{config.disclaimer}</p>
              </div>
              <div className="chat__tools">
                <button type="button" className="chat__tool" onClick={clearAll} data-chat-clear>
                  {confirmClear ? 'Точно очистить?' : 'Очистить'}
                </button>
                <button
                  type="button"
                  className="chat__tool chat__tool--icon"
                  onClick={close}
                  aria-label="Закрыть чат"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                    <path
                      d="M3 3l10 10M13 3L3 13"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
            </header>

            <div
              className="chat__log"
              ref={listRef}
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              data-chat-log
            >
              <div className="msg msg--assistant">
                <p>{config.greeting}</p>
              </div>
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  className={`msg msg--${m.role}`}
                  data-msg-role={m.role}
                  data-msg-id={m.id}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={enter}
                >
                  {editing?.id === m.id ? (
                    <div className="msg__edit">
                      <label className="sr-only" htmlFor={`${uid}-edit`}>
                        Изменить сообщение
                      </label>
                      <textarea
                        id={`${uid}-edit`}
                        value={editing.text}
                        maxLength={600}
                        rows={3}
                        autoFocus
                        onChange={(e) => setEditing({ id: m.id, text: e.target.value })}
                        data-chat-edit-input
                      />
                      <div className="msg__actions msg__actions--open">
                        <button type="button" onClick={saveEdit} disabled={busy} data-chat-edit-save>
                          Сохранить
                        </button>
                        <button type="button" onClick={() => setEditing(null)}>
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p>{m.content}</p>
                      {m.edited && <span className="msg__mark">изменено</span>}
                      {m.id > 0 && (
                        <div className="msg__actions">
                          {m.role === 'user' && m.canEdit && (
                            <button
                              type="button"
                              onClick={() => setEditing({ id: m.id, text: m.content })}
                              data-chat-edit
                            >
                              Изменить
                            </button>
                          )}
                          <button type="button" onClick={() => remove(m.id)} data-chat-delete>
                            Удалить
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              ))}
              {busy && (
                <div
                  className="msg msg--assistant msg--typing"
                  aria-label="Ассистент печатает"
                  data-chat-typing
                >
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="dot"
                      animate={reduce ? undefined : { y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              )}
            </div>

            {!hasUser && config.quick.length > 0 && (
              <ul className="chat__quick" aria-label="Быстрые вопросы">
                {config.quick.map((q) => (
                  <li key={q}>
                    <button type="button" onClick={() => send(q)} disabled={busy} data-chat-quick>
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <p className="chat__error" role="alert" data-chat-error>
              {error}
            </p>
            <form
              className="chat__form"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <label className="sr-only" htmlFor={`${uid}-input`}>
                Сообщение ассистенту
              </label>
              <textarea
                id={`${uid}-input`}
                ref={inputRef}
                rows={1}
                maxLength={600}
                value={input}
                placeholder="Напишите вопрос"
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                data-chat-input
              />
              <button
                type="submit"
                className="btn btn--primary chat__send"
                disabled={busy || !input.trim()}
                data-chat-send
              >
                Отправить
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        ref={buttonRef}
        type="button"
        className="chat__fab"
        aria-label={open ? 'Закрыть чат с ассистентом' : 'Открыть чат с ассистентом'}
        aria-expanded={open}
        aria-controls={`${uid}-panel`}
        onClick={() => (open ? close() : openChat())}
        whileHover={reduce ? undefined : { scale: 1.06 }}
        whileTap={reduce ? undefined : { scale: 0.94 }}
        data-chat-toggle
      >
        {!open && !reduce && (
          <motion.span
            className="chat__pulse"
            aria-hidden="true"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 1.7], opacity: [0.45, 0] }}
            transition={{ duration: 1.4, delay: 4, repeat: 1, repeatDelay: 0.3 }}
          />
        )}
        <ChatIcon />
      </motion.button>
    </div>
  );
}
