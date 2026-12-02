import Link from 'next/link';
import type { ContactsBlock, FooterBlock, NavBlock, ServicesBlock } from '@/lib/content/types';
import { Mark } from './Arcs';

export function Footer({
  footer,
  nav,
  services,
  contacts,
}: {
  footer: FooterBlock;
  nav: NavBlock;
  services: ServicesBlock;
  contacts: ContactsBlock;
}) {
  const tel = contacts.phone.replace(/[^\d+]/g, '');
  return (
    <footer className="footer closing">
      <div className="wrap footer__grid">
        <div>
          <a className="logo logo--light" href="#top" aria-label="ОПОРА, к началу страницы">
            <Mark />
            <span className="logo__text">
              <strong>ОПОРА</strong>
              <small>центр психологии</small>
            </span>
          </a>
          <p className="footer__about">{footer.about}</p>
        </div>
        <nav aria-label="Навигация в подвале">
          <p className="footer__title">Разделы</p>
          <ul>
            {nav.links.map((l) => (
              <li key={l.href + l.label}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="footer__title">Услуги</p>
          <ul>
            {services.items.slice(0, 5).map((s) => (
              <li key={s.title}>
                <a href="#services">{s.title}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="footer__title">Связь</p>
          <ul>
            <li>
              <a href={`tel:${tel}`}>{contacts.phone}</a>
            </li>
            <li>
              <a href={`mailto:${contacts.email}`}>{contacts.email}</a>
            </li>
            <li>{contacts.address}</li>
            <li>{contacts.hours}</li>
          </ul>
        </div>
      </div>
      <div className="wrap footer__legal">
        <span>{footer.copyright}</span>
        <Link href="/privacy">Политика конфиденциальности</Link>
      </div>
    </footer>
  );
}
