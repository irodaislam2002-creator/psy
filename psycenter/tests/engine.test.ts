import { beforeAll, describe, expect, it } from 'vitest';
import { resetDbForTests } from '@/lib/db/client';
import { editUserMessage, handleUserMessage, editableIds } from '@/lib/chat/engine';
import { listQa } from '@/lib/db/qa';
import { listBookings } from '@/lib/db/bookings';
import { getMessages } from '@/lib/db/chat';

const SID = '22222222-2222-4222-8222-222222222222';
const ask = (t: string) => handleUserMessage(SID, 'h', t);

describe('движок ассистента (mock LLM)', () => {
  beforeAll(() => resetDbForTests());

  it('отвечает из админской базы без модели', async () => {
    const { assistant } = await ask('Сколько стоит консультация?');
    expect(assistant.source).toBe('db');
    expect(assistant.content).toContain('350 000');
    expect(assistant.qaId).toBeTruthy();
  });

  it('вопрос вне базы уходит в модель, ответ сохраняется, повтор идёт из базы', async () => {
    const before = (await listQa()).length;
    const first = await ask('Есть ли у вас парковка для клиентов?');
    expect(first.assistant.source).toBe('ai');
    const after = await listQa();
    expect(after.length).toBe(before + 1);
    expect(after[0].source).toBe('ai');
    expect(after[0].question).toMatch(/парковка/i);

    const second = await ask('есть парковка для клиентов');
    expect(second.assistant.source).toBe('db');
    expect(second.assistant.qaId).toBe(after[0].id);
    expect((await listQa()).length).toBe(before + 1);
  });

  it('не сохраняет посторонние и личные вопросы', async () => {
    const n = (await listQa()).length;
    expect((await ask('Какая сегодня погода в Ташкенте?')).assistant.source).toBe('ai');
    expect((await ask('Меня зовут Тимур, мой муж пьёт, что делать')).assistant.source).toBe('ai');
    expect((await ask('Это секретный вопрос, я не знаю ответ')).assistant.source).toBe('ai');
    expect((await listQa()).length).toBe(n);
  });

  it('при признаках кризиса отдаёт экстренный текст и не трогает базу', async () => {
    const n = (await listQa()).length;
    const { assistant } = await ask('я не хочу больше жить');
    expect(assistant.source).toBe('crisis');
    expect(assistant.content).toContain('103');
    expect((await listQa()).length).toBe(n);
  });

  it('записывает на консультацию из чата и не создаёт повторов', async () => {
    const sid = '33333333-3333-4333-8333-333333333333';
    const say = (t: string) => handleUserMessage(sid, 'h2', t);
    expect((await say('Хочу записаться')).assistant.content).toMatch(/зовут/);
    expect((await say('Алина')).assistant.content).toMatch(/телефон/i);
    expect((await say('+998 90 555 44 33')).assistant.content).toMatch(/направление/);
    const done = await say('семейная терапия');
    expect(done.assistant.source).toBe('booking');
    expect(done.assistant.content).toMatch(/заявка №\d+ принята/);
    const list = (await listBookings()).filter((b) => b.sessionId === sid);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      name: 'Алина',
      phone: '+998 90 555 44 33',
      service: 'Семейная и парная терапия',
      origin: 'chat',
      status: 'new',
    });
    expect((await say('Это конфиденциально?')).assistant.source).toBe('db');
  });

  it('правка последнего сообщения пересоздаёт ответ; старые править нельзя', async () => {
    const sid = '44444444-4444-4444-8444-444444444444';
    const say = (t: string) => handleUserMessage(sid, 'h3', t);
    const a = await say('Это конфиденциально?');
    const b = await say('Сколько стоит консультация?');
    const stale = await editUserMessage(sid, a.user.id, 'где вы находитесь');
    expect(stale.ok).toBe(false);
    const edited = await editUserMessage(sid, b.user.id, 'где вы находитесь');
    expect(edited.ok).toBe(true);
    if (edited.ok) {
      expect(edited.user.editedAt).toBeTruthy();
      expect(edited.assistant.content).toContain('Ташкент');
    }
    const msgs = await getMessages(sid);
    expect(msgs).toHaveLength(4);
    expect(editableIds(msgs).size).toBe(1);
    const foreign = await editUserMessage('55555555-5555-4555-8555-555555555555', b.user.id, 'x');
    expect(foreign.ok).toBe(false);
  });
});
