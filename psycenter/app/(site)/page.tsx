import { getContent } from '@/lib/db/content';
import { Header } from '@/components/site/Header';
import { Hero } from '@/components/site/Hero';
import { Approach, Faq, Services, Team, Testimonials } from '@/components/site/Sections';
import { Contacts } from '@/components/site/Contacts';
import { Footer } from '@/components/site/Footer';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const c = await getContent();
  const services = c.services.items.map((s) => s.title);
  return (
    <>
      <a className="skip" href="#main">
        Перейти к содержимому
      </a>
      <Header nav={c.nav} phone={c.contacts.phone} />
      <main id="main">
        <Hero hero={c.hero} facts={c.facts} services={services} cta={c.nav.cta} contacts={c.contacts} />
        <Services data={c.services} />
        <Approach data={c.approach} />
        <Team data={c.team} />
        <Testimonials data={c.testimonials} />
        <Faq data={c.faq} />
        <Contacts data={c.contacts} services={services} cta={c.nav.cta} />
      </main>
      <Footer footer={c.footer} nav={c.nav} services={c.services} contacts={c.contacts} />
    </>
  );
}
