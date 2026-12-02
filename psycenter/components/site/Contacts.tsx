import type { ContactsBlock } from '@/lib/content/types';
import { Accent } from './Accent';
import { BookingForm } from './BookingForm';

export function Contacts({ data, services, cta }: { data: ContactsBlock; services: string[]; cta: string }) {
  const tel = data.phone.replace(/[^\d+]/g, '');
  return (
    <section className="section section--dark" id="contacts" aria-labelledby="contacts-title">
      <div className="wrap contacts">
        <div className="contacts__info">
          <h2 id="contacts-title">
            <Accent text={data.title} />
          </h2>
          <p className="lead">{data.lead}</p>
          <dl className="contacts__list">
            <div>
              <dt>Телефон</dt>
              <dd>
                <a href={`tel:${tel}`}>{data.phone}</a>
              </dd>
            </div>
            <div>
              <dt>Почта</dt>
              <dd>
                <a href={`mailto:${data.email}`}>{data.email}</a>
              </dd>
            </div>
            <div>
              <dt>Адрес и часы</dt>
              <dd>
                {data.address}
                <br />
                {data.hours}
              </dd>
            </div>
          </dl>
        </div>
        <div className="contacts__form">
          <BookingForm
            title={data.formTitle}
            hint={data.formHint}
            services={services}
            cta={cta}
            variant="contacts"
            withComment
          />
        </div>
      </div>
    </section>
  );
}
