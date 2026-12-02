import { beforeAll, describe, expect, it } from 'vitest';
import { getDb, resetDbForTests } from '@/lib/db/client';
import { getContent, saveBlock } from '@/lib/db/content';
import { createQa, deleteQa, listQa, updateQa } from '@/lib/db/qa';
import { createBooking, listBookings, updateBookingStatus, deleteBooking } from '@/lib/db/bookings';
import {
  addMessage,
  deleteMessage,
  ensureSession,
  getMessages,
  listSessions,
  updateMessageContent,
  setDraft,
  getDraft,
} from '@/lib/db/chat';
import { DEFAULT_CONTENT } from '@/lib/content/defaults';
import { SEED_QA } from '@/lib/content/seed-qa';

const SID = '11111111-1111-4111-8111-111111111111';

describe('слой БД (PGlite)', () => {
  beforeAll(() => resetDbForTests());

  it('создаёт схему и засевает контент и вопросы', async () => {
    await getDb();
    const content = await getContent();
    expect(content.hero.title).toBe(DEFAULT_CONTENT.hero.title);
    expect((await listQa()).length).toBe(SEED_QA.length);
  });

  it('сохраняет блок контента и возвращает его', async () => {
    await saveBlock('contacts', { ...DEFAULT_CONTENT.contacts, phone: '+998 71 000 00 00' });
    expect((await getContent()).contacts.phone).toBe('+998 71 000 00 00');
  });

  it('подставляет значения по умолчанию вместо битого блока', async () => {
    await saveBlock('seo', { title: 123 } as never);
    expect((await getContent()).seo.title).toBe(DEFAULT_CONTENT.seo.title);
  });

  it('CRUD базы вопросов', async () => {
    const created = await createQa({
      question: 'Тест вопрос?',
      answer: 'Тест ответ',
      keywords: 'тест',
      source: 'ai',
    });
    expect(created.source).toBe('ai');
    const found = await listQa('тест ответ');
    expect(found.some((q) => q.id === created.id)).toBe(true);
    const updated = await updateQa(created.id, {
      question: 'Новый вопрос?',
      answer: 'Новый ответ',
      keywords: '',
    });
    expect(updated?.question).toBe('Новый вопрос?');
    expect(await deleteQa(created.id)).toBe(true);
    expect(await deleteQa(created.id)).toBe(false);
  });

  it('заявки: создание, смена статуса, удаление', async () => {
    const b = await createBooking({
      name: 'Анна',
      phone: '+998901234567',
      service: 'Индивидуальная терапия',
      origin: 'form',
    });
    expect(b.status).toBe('new');
    const updated = await updateBookingStatus(b.id, 'in_progress');
    expect(updated?.status).toBe('in_progress');
    expect((await listBookings('in_progress')).some((x) => x.id === b.id)).toBe(true);
    expect(await deleteBooking(b.id)).toBe(true);
  });

  it('чат: сообщения, правка, удаление, черновик записи', async () => {
    await ensureSession(SID, 'hash');
    const m = await addMessage({ sessionId: SID, role: 'user', content: 'привет' });
    await addMessage({ sessionId: SID, role: 'assistant', content: 'здравствуйте', source: 'fallback' });
    expect((await getMessages(SID)).length).toBe(2);
    expect((await updateMessageContent(m.id, 'привет, друг'))?.editedAt).toBeTruthy();
    expect((await listSessions())[0].messageCount).toBe(2);
    await setDraft(SID, { name: 'Анна', asked: 'phone' });
    expect(await getDraft(SID)).toEqual({ name: 'Анна', asked: 'phone' });
    expect(await deleteMessage(m.id)).toBe(true);
    expect((await getMessages(SID)).length).toBe(1);
  });
});
