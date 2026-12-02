'use client';

import { useId, useRef, useState } from 'react';
import Link from 'next/link';

interface Props {
  title: string;
  hint: string;
  services: string[];
  cta: string;
  variant?: 'hero' | 'contacts';
  withComment?: boolean;
}

type Errors = Partial<Record<'name' | 'phone' | 'service' | 'consent', string>>;

const UNSURE = 'Не знаю, нужна помощь в выборе';

export function BookingForm({ title, hint, services, cta, variant = 'hero', withComment = false }: Props) {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ kind: 'idle' | 'sending' | 'sent' | 'error'; text: string }>({
    kind: 'idle',
    text: '',
  });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') ?? ''),
      phone: String(data.get('phone') ?? ''),
      service: String(data.get('service') ?? ''),
      comment: String(data.get('comment') ?? ''),
      consent: data.get('consent') === 'on',
    };
    const local: Errors = {};
    if (payload.name.trim().length < 2) local.name = 'Напишите имя, не короче двух букв';
    if (payload.phone.replace(/\D/g, '').length < 9)
      local.phone = 'Укажите номер из 9–15 цифр, например +998 90 123 45 67';
    if (!payload.service) local.service = 'Выберите направление';
    if (!payload.consent) local.consent = 'Нужно согласие с политикой конфиденциальности';
    if (Object.keys(local).length) {
      setErrors(local);
      const count = Object.keys(local).length;
      setStatus({
        kind: 'error',
        text: `Исправьте ${count} ${count === 1 ? 'поле' : count < 5 ? 'поля' : 'полей'} и отправьте снова.`,
      });
      const first = (['name', 'phone', 'service', 'consent'] as const).find((k) => local[k]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    const timer = setTimeout(() => setStatus({ kind: 'sending', text: 'Отправляем заявку…' }), 300);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      clearTimeout(timer);
      if (res.status === 201) {
        form.reset();
        setStatus({
          kind: 'sent',
          text: 'Заявка принята. Администратор свяжется с вами в течение 30 минут в рабочее время.',
        });
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string; fields?: Errors };
      if (body.fields) setErrors(body.fields);
      setStatus({
        kind: 'error',
        text: body.error ?? 'Не удалось отправить заявку. Позвоните нам, пожалуйста.',
      });
    } catch {
      clearTimeout(timer);
      setStatus({
        kind: 'error',
        text: 'Нет связи с сервером. Данные в форме сохранены, попробуйте ещё раз.',
      });
    }
  }

  const id = (n: string) => `${uid}-${n}`;
  const err = (n: keyof Errors) => errors[n];

  return (
    <form
      ref={formRef}
      className={`form form--${variant}`}
      onSubmit={onSubmit}
      noValidate
      data-booking-form={variant}
      aria-labelledby={id('title')}
    >
      <p className="form__title" id={id('title')}>
        {title}
      </p>
      <p className="form__hint">{hint}</p>

      <div className="field">
        <label htmlFor={id('name')}>Ваше имя</label>
        <input
          id={id('name')}
          name="name"
          type="text"
          autoComplete="name"
          aria-invalid={!!err('name')}
          aria-describedby={err('name') ? id('name-e') : undefined}
        />
        {err('name') && (
          <p className="field__error" id={id('name-e')}>
            {err('name')}
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor={id('phone')}>Телефон</label>
        <input
          id={id('phone')}
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          aria-invalid={!!err('phone')}
          aria-describedby={err('phone') ? id('phone-e') : undefined}
        />
        {err('phone') && (
          <p className="field__error" id={id('phone-e')}>
            {err('phone')}
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor={id('service')}>Направление</label>
        <select
          id={id('service')}
          name="service"
          defaultValue=""
          aria-invalid={!!err('service')}
          aria-describedby={err('service') ? id('service-e') : undefined}
        >
          <option value="" disabled>
            Выберите направление
          </option>
          {services.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
          <option value={UNSURE}>{UNSURE}</option>
        </select>
        {err('service') && (
          <p className="field__error" id={id('service-e')}>
            {err('service')}
          </p>
        )}
      </div>
      {withComment && (
        <div className="field">
          <label htmlFor={id('comment')}>Комментарий (необязательно)</label>
          <textarea id={id('comment')} name="comment" rows={3} maxLength={500} />
        </div>
      )}
      <div className="field field--check">
        <input
          id={id('consent')}
          name="consent"
          type="checkbox"
          aria-invalid={!!err('consent')}
          aria-describedby={err('consent') ? id('consent-e') : undefined}
        />
        <label htmlFor={id('consent')}>
          Согласен(на) с <Link href="/privacy">политикой конфиденциальности</Link> и обработкой данных
        </label>
        {err('consent') && (
          <p className="field__error" id={id('consent-e')}>
            {err('consent')}
          </p>
        )}
      </div>
      <button type="submit" className="btn btn--primary btn--block">
        {cta}
      </button>
      <p
        className={`form__status form__status--${status.kind}`}
        role="status"
        data-form-status
        data-sent={status.kind === 'sent' ? '' : undefined}
      >
        {status.text}
      </p>
    </form>
  );
}
