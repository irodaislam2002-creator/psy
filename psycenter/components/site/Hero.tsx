import type { ContactsBlock, FactsBlock, HeroBlock } from '@/lib/content/types';
import { Accent } from './Accent';
import { Arcs } from './Arcs';
import { BookingForm } from './BookingForm';

interface Props {
  hero: HeroBlock;
  facts: FactsBlock;
  services: string[];
  cta: string;
  contacts: ContactsBlock;
}

export function Hero({ hero, facts, services, cta, contacts }: Props) {
  return (
    <section className="hero" id="top" data-enter data-hero aria-labelledby="hero-title">
      <Arcs className="hero__arcs" />
      <div className="wrap hero__grid">
        <div className="hero__copy">
          <p className="eyebrow" data-hero-item>
            {hero.eyebrow}
          </p>
          <h1 id="hero-title" className="hero__title" data-hero-title>
            <Accent text={hero.title} />
          </h1>
          <p className="lead" data-hero-item>
            {hero.lead}
          </p>
          <p className="hero__fact" data-hero-item>
            {hero.fact}
          </p>
          <div className="btn-row" data-hero-item>
            <a className="btn btn--secondary" href="#services">
              {hero.secondaryCta}
            </a>
            <a className="link link--phone" href={`tel:${contacts.phone.replace(/[^\d+]/g, '')}`}>
              {contacts.phone}
            </a>
          </div>
          {facts.items.length > 0 && (
            <ul className="hero__facts" data-hero-item aria-label="О центре">
              {facts.items.map((f) => (
                <li key={f.label}>
                  <strong>{f.value}</strong> {f.label}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="hero__form" id="top-form" data-hero-form>
          <BookingForm
            title={hero.formTitle}
            hint={hero.formHint}
            services={services}
            cta={cta}
            variant="hero"
          />
        </div>
      </div>
    </section>
  );
}
