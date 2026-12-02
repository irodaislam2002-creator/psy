import type {
  ApproachBlock,
  FaqBlock,
  ServicesBlock,
  TeamBlock,
  TestimonialsBlock,
} from '@/lib/content/types';
import { Accent } from './Accent';

const pad = (n: number) => String(n).padStart(2, '0');

export function Services({ data }: { data: ServicesBlock }) {
  return (
    <section className="section" id="services" aria-labelledby="services-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="services-title">
            <Accent text={data.title} />
          </h2>
          <p className="lead">{data.lead}</p>
        </header>
        <ul className="cards">
          {data.items.map((s, i) => (
            <li key={s.title + i} className="card">
              <span className="card__num" aria-hidden="true">
                {pad(i + 1)}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <p className="card__price">{s.price}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Approach({ data }: { data: ApproachBlock }) {
  return (
    <section className="section section--dark" id="approach" aria-labelledby="approach-title" data-path-scene>
      <div className="wrap">
        <header className="section__head">
          <h2 id="approach-title">
            <Accent text={data.title} />
          </h2>
          <p className="lead">{data.lead}</p>
        </header>
        <ol className="steps">
          <span className="steps__line" aria-hidden="true">
            <span className="steps__line-fill" data-path-fill />
          </span>
          {data.steps.map((s, i) => (
            <li key={s.title + i} className="step" data-step>
              <span className="step__dot" aria-hidden="true">
                {pad(i + 1)}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function Team({ data }: { data: TeamBlock }) {
  return (
    <section className="section section--cream" id="team" aria-labelledby="team-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="team-title">
            <Accent text={data.title} />
          </h2>
          <p className="lead">{data.lead}</p>
        </header>
        <ul className="team">
          {data.members.map((m, i) => (
            <li key={m.name + i} className="person">
              <div className="person__avatar" aria-hidden="true">
                <svg viewBox="0 0 120 120" focusable="false">
                  <path
                    d="M10 120 A50 50 0 0 1 110 120"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    opacity=".35"
                  />
                  <path
                    d="M30 120 A30 30 0 0 1 90 120"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    opacity=".6"
                  />
                </svg>
                <span>{initials(m.name)}</span>
              </div>
              <h3>{m.name}</h3>
              <p className="person__role">{m.role}</p>
              <p className="person__exp">{m.experience}</p>
              {m.tags.length > 0 && (
                <ul className="tags" aria-label="Темы работы">
                  {m.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Testimonials({ data }: { data: TestimonialsBlock }) {
  if (data.items.length === 0) return null;
  return (
    <section className="section" id="reviews" aria-labelledby="reviews-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="reviews-title">
            <Accent text={data.title} />
          </h2>
        </header>
        <ul className="quotes">
          {data.items.map((q, i) => (
            <li key={q.name + i}>
              <blockquote>
                <p>{q.text}</p>
                <footer>
                  <strong>{q.name}</strong>
                  <span>{q.service}</span>
                </footer>
              </blockquote>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Faq({ data }: { data: FaqBlock }) {
  return (
    <section className="section section--cream" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq">
        <header className="section__head">
          <h2 id="faq-title">
            <Accent text={data.title} />
          </h2>
          <p className="lead">{data.lead}</p>
        </header>
        <dl className="faq__list">
          {data.items.map((f, i) => (
            <div key={f.question + i} className="faq__item">
              <dt>{f.question}</dt>
              <dd>{f.answer}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
