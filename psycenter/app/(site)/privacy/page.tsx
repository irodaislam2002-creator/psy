import type { Metadata } from 'next';
import Link from 'next/link';
import { getContent } from '@/lib/db/content';
import { Paragraphs } from '@/components/site/Accent';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Политика конфиденциальности — ОПОРА', robots: { index: true } };

export default async function Privacy() {
  const c = await getContent();
  const nav = { ...c.nav, links: c.nav.links.map((l) => ({ ...l, href: `/${l.href}` })) };
  return (
    <>
      <a className="skip" href="#main">
        Перейти к содержимому
      </a>
      <Header nav={nav} phone={c.contacts.phone} base="/" />
      <main id="main" className="doc">
        <div className="wrap doc__body">
          <h1>{c.privacy.title}</h1>
          <Paragraphs text={c.privacy.body} />
          <p>
            <Link className="link" href="/">
              Вернуться на главную
            </Link>
          </p>
        </div>
      </main>
      <Footer footer={c.footer} nav={nav} services={c.services} contacts={c.contacts} />
    </>
  );
}
