'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminFetch, errorText } from './api';

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get('password') ?? '');
    setBusy(true);
    setError('');
    const res = await adminFetch('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) });
    setBusy(false);
    if (res.ok) {
      router.push('/admin');
      router.refresh();
    } else {
      setError(errorText(res.data) || 'Не удалось войти');
    }
  }

  return (
    <form className="a-card a-login" onSubmit={onSubmit}>
      <h1>Вход в админку</h1>
      <p className="a-muted">Сайт центра «ОПОРА»</p>
      <div className="a-field">
        <label htmlFor="password">Пароль</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-describedby={error ? 'login-error' : undefined}
        />
      </div>
      <button className="a-btn a-btn--primary" type="submit" disabled={busy}>
        Войти
      </button>
      <p className="a-error" id="login-error" role="alert">
        {error}
      </p>
    </form>
  );
}
