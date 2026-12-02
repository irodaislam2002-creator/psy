import Link from 'next/link';
import { BLOCKS } from '@/lib/content/schema';

export const dynamic = 'force-dynamic';

export default function ContentIndex() {
  return (
    <>
      <h1>Контент сайта</h1>
      <p className="a-muted">Выберите блок. После сохранения изменения сразу видны на сайте.</p>
      <ul className="a-grid">
        {BLOCKS.map((b) => (
          <li key={b.key} className="a-card">
            <h2>
              <Link href={`/admin/content/${b.key}`}>{b.title}</Link>
            </h2>
            <p className="a-muted">{b.description}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
