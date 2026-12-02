import { listQa } from '@/lib/db/qa';
import { QaManager } from '@/components/admin/QaManager';

export const dynamic = 'force-dynamic';

export default async function QaPage() {
  return (
    <>
      <h1>База вопросов</h1>
      <p className="a-muted">
        Ассистент отвечает из этой базы. Если ответа нет, вопрос уходит модели, а общий ответ записывается
        сюда с пометкой AI. Проверяйте такие записи.
      </p>
      <QaManager initial={await listQa()} />
    </>
  );
}
