import { describe, expect, it } from 'vitest';
import { isCrisis } from '@/lib/chat/crisis';
import { advanceBooking, detectService, extractPhone, hasBookingIntent } from '@/lib/chat/booking-flow';
import { parseLlmJson } from '@/lib/llm/types';
import { buildGeminiRequest, extractGeminiText } from '@/lib/llm/gemini';
import { buildGroqRequest } from '@/lib/llm/groq';
import { shouldSaveAnswer } from '@/lib/chat/engine';
import { DEFAULT_CONTENT } from '@/lib/content/defaults';

const services = DEFAULT_CONTENT.services.items;

describe('кризис', () => {
  it.each([
    'Не хочу больше жить',
    'думаю покончить с собой',
    'мысли о суициде',
    'хочу умереть',
    'порезать себя',
    'незачем жить',
  ])('распознаёт: %s', (t) => expect(isCrisis(t)).toBe(true));
  it.each([
    'Сколько стоит консультация?',
    'Хочу записаться',
    'как справиться с тревогой',
    'у меня стресс на работе',
  ])('не срабатывает на: %s', (t) => expect(isCrisis(t)).toBe(false));
});

describe('намерение записаться', () => {
  it.each(['Записаться на консультацию', 'хочу записаться', 'Как мне попасть к психологу', 'запишите меня'])(
    '%s',
    (t) => expect(hasBookingIntent(t)).toBe(true),
  );
  it.each(['Сколько стоит консультация?', 'Это конфиденциально?', 'привет'])('нет: %s', (t) =>
    expect(hasBookingIntent(t)).toBe(false),
  );
});

describe('сбор заявки', () => {
  it('телефон из текста', () => {
    expect(extractPhone('мой номер +998 90 123 45 67 спасибо')).toBe('+998 90 123 45 67');
    expect(extractPhone('номер 12345')).toBeNull();
  });
  it('направление по словам', () => {
    expect(detectService('хочу на семейную терапию', services)).toBe('Семейная и парная терапия');
    expect(detectService('нужен психолог для ребёнка', services)).toBe('Детский и подростковый психолог');
    expect(detectService('индивидуальная терапия', services)).toBe('Индивидуальная терапия');
    expect(detectService('не знаю', services)).toBe('Не знаю, нужна помощь в выборе');
    expect(detectService('привет', services)).toBeNull();
  });
  it('проходит шаги: имя → телефон → направление → заявка', () => {
    let s = advanceBooking(null, 'Записаться на консультацию', services);
    expect(s.reply).toMatch(/зовут/);
    s = advanceBooking(s.draft, 'Анна', services);
    expect(s.draft?.name).toBe('Анна');
    expect(s.reply).toMatch(/телефон/i);
    s = advanceBooking(s.draft, 'позвоните мне', services);
    expect(s.reply).toMatch(/телефон|номер/i);
    s = advanceBooking(s.draft, '+998 90 123 45 67', services);
    expect(s.reply).toMatch(/направление/);
    s = advanceBooking(s.draft, 'индивидуальная терапия', services);
    expect(s.complete).toEqual({
      name: 'Анна',
      phone: '+998 90 123 45 67',
      service: 'Индивидуальная терапия',
    });
    expect(s.draft).toBeNull();
  });
  it('берёт всё из одного сообщения', () => {
    const s = advanceBooking(
      null,
      'Меня зовут Дилноза, хочу записаться на онлайн-консультации, +998 90 111 22 33',
      services,
    );
    expect(s.complete?.name).toBe('Дилноза');
    expect(s.complete?.service).toBe('Онлайн-консультации');
  });
  it('отмена сбрасывает черновик', () => {
    const s = advanceBooking({ name: 'Анна', asked: 'phone' }, 'отмена', services);
    expect(s.cancelled).toBe(true);
    expect(s.draft).toBeNull();
  });
  it('«я хочу записаться» не принимается за имя', () => {
    const s = advanceBooking(null, 'я хочу записаться', services);
    expect(s.draft?.name).toBeUndefined();
  });
});

describe('ответ модели', () => {
  const good = {
    answer: 'Ответ достаточной длины для базы.',
    on_topic: true,
    confident: true,
    shareable: true,
    question_generalized: 'Есть ли парковка?',
  };
  it('разбирает JSON, в том числе в оградах', () => {
    expect(parseLlmJson(JSON.stringify(good)).questionGeneralized).toBe('Есть ли парковка?');
    expect(parseLlmJson('```json\n' + JSON.stringify(good) + '\n```').onTopic).toBe(true);
    expect(parseLlmJson('Вот ответ: ' + JSON.stringify(good)).answer).toContain('Ответ');
  });
  it('отклоняет мусор и пустой ответ', () => {
    expect(() => parseLlmJson('привет')).toThrow();
    expect(() => parseLlmJson('{"answer": ""}')).toThrow();
  });
  it('не доверяет отсутствующим флагам', () => {
    const a = parseLlmJson('{"answer":"Просто текст ответа достаточной длины"}');
    expect(a.confident).toBe(false);
    expect(a.shareable).toBe(false);
  });
  it('запрос Gemini содержит модель-независимую схему и системную инструкцию', () => {
    const r = buildGeminiRequest({
      question: 'Привет',
      history: [{ role: 'assistant', content: 'Здравствуйте' }],
      system: 'SYS',
    });
    expect(r.systemInstruction.parts[0].text).toBe('SYS');
    expect(r.contents.map((c) => c.role)).toEqual(['model', 'user']);
    expect(r.generationConfig.responseMimeType).toBe('application/json');
    expect(r.generationConfig.responseSchema.required).toContain('shareable');
  });
  it('извлекает текст из ответа Gemini', () => {
    expect(
      extractGeminiText({ candidates: [{ content: { parts: [{ text: '{"a":' }, { text: '1}' }] } }] }),
    ).toBe('{"a":1}');
    expect(() => extractGeminiText({ candidates: [] })).toThrow();
  });
  it('запрос Groq в формате OpenAI', () => {
    const r = buildGroqRequest({ question: 'Привет', history: [], system: 'SYS' }, 'm');
    expect(r.messages[0]).toEqual({ role: 'system', content: 'SYS' });
    expect(r.response_format.type).toBe('json_object');
  });
});

describe('что попадает в базу вопросов', () => {
  const base = {
    answer: 'Парковка у входа бесплатная для клиентов.',
    onTopic: true,
    confident: true,
    shareable: true,
    questionGeneralized: 'Есть ли у центра парковка?',
  };
  it('сохраняет общий, уверенный, по теме ответ', () => expect(shouldSaveAnswer(base, [])).toBe(true));
  it.each([
    ['не по теме', { onTopic: false }],
    ['не уверен', { confident: false }],
    ['личное', { shareable: false }],
    ['нет вопроса', { questionGeneralized: '' }],
    ['слишком короткий ответ', { answer: 'Да.' }],
    ['телефон в ответе', { answer: 'Звоните по номеру +998 90 123 45 67 в любое время' }],
    ['ссылка в вопросе', { questionGeneralized: 'Что на https://example.com?' }],
  ])('не сохраняет: %s', (_n, patch) => expect(shouldSaveAnswer({ ...base, ...patch }, [])).toBe(false));
});
