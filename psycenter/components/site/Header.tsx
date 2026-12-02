'use client';

import { useEffect, useState } from 'react';
import type { NavBlock } from '@/lib/content/types';
import { Mark } from './Arcs';

export function Header({ nav, phone, base = '' }: { nav: NavBlock; phone: string; base?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="nav" data-open={open ? '' : undefined}>
      <div className="wrap nav__bar">
        <a className="logo" href={`${base}#top`} aria-label="ОПОРА, к началу страницы" onClick={close}>
          <Mark />
          <span className="logo__text">
            <strong>ОПОРА</strong>
            <small>центр психологии</small>
          </span>
        </a>
        <nav className="nav__links" aria-label="Разделы страницы">
          {nav.links.map((l) => (
            <a key={l.href + l.label} href={l.href} className="link">
              {l.label}
            </a>
          ))}
        </nav>
        <a className="nav__phone link" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          {phone}
        </a>
        <a className="btn btn--primary nav__cta" href={`${base}#top-form`} data-cta>
          {nav.cta}
        </a>
        <button
          type="button"
          className="btn btn--secondary nav__menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Закрыть' : 'Меню'}
        </button>
      </div>
      <div className="sheet" id="mobile-menu" hidden={!open}>
        <nav className="wrap" aria-label="Разделы страницы, мобильное меню">
          {nav.links.map((l) => (
            <a key={l.href + l.label} href={l.href} onClick={close}>
              {l.label}
            </a>
          ))}
          <a className="btn btn--primary btn--block" href={`${base}#top-form`} onClick={close}>
            {nav.cta}
          </a>
          <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
        </nav>
      </div>
    </header>
  );
}
