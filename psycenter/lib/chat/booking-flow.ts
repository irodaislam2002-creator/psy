import type { BookingDraft } from '@/lib/db/types';
import { isValidName, isValidPhone, cleanPhone } from '@/lib/validation';
import { stems, tokenize } from './match';

const INTENT = [
  /запис(аться|ать|ывайте|ите|ь|ат)/,
  /запиш/,
  /хочу (на|к) (консультац|прием|приём|сесси|психолог)/,
  /как (мне )?попасть (на|к)/,
  /назнач\w+ (встреч|консульт|прием|приём)/,
  /оформить заявку/,
];

export const UNSURE_SERVICE = 'Не знаю, нужна помощь в выборе';

export function hasBookingIntent(text: string): boolean {
  const t = text.toLowerCase().replace(/ё/g, 'е');
  return INTENT.some((p) => p.test(t));
}

const CANCEL = /^\s*(отмена|отменить|отмените|стоп|не надо|не нужно|передумал[аи]?|хватит)(?=[\s.,!?]|$)/i;

/** Слова, которые есть почти в любом сообщении о записи и не говорят о направлении. */
const GENERIC = new Set(['консу', 'прием', 'сесси', 'встре', 'запис', 'психо']);

const ALIASES: Record<string, string> = {
  ребен: 'детск',
  дети: 'детск',
  дочь: 'детск',
  доче: 'детск',
  сын: 'детск',
  подро: 'подро',
  школ: 'детск',
  муж: 'семей',
  жена: 'семей',
  супру: 'семей',
  пара: 'парна',
  парой: 'парна',
  вдвоем: 'парна',
  отнош: 'семей',
  срочн: 'кризи',
  горе: 'кризи',
  утрат: 'кризи',
  групп: 'групп',
  онлайн: 'онлай',
  видео: 'онлай',
  тревог: 'индив',
  себя: 'индив',
  взросл: 'индив',
  выгор: 'индив',
};

/** Направление по словам посетителя. Возвращает название услуги из списка либо «не знаю». */
export function detectService(text: string, services: { title: string; text?: string }[]): string | null {
  if (
    /не знаю|не уверен|не уверена|затрудня|помогите выбрать|посоветуйте|подскажите.*(выбр|подойд)/i.test(text)
  )
    return UNSURE_SERVICE;
  const q = new Set([...stems(text)].filter((w) => !GENERIC.has(w)));
  for (const t of tokenize(text)) {
    const target = Object.entries(ALIASES).find(([k]) => t.startsWith(k))?.[1];
    if (target) q.add(target);
  }
  let best: { title: string; score: number } | null = null;
  let tie = false;
  for (const s of services) {
    const title = stems(s.title);
    const body = stems(s.text ?? '');
    let score = 0;
    for (const w of q) {
      if (title.has(w)) score += 2;
      else if ([...title].some((x) => x.startsWith(w) && w.length >= 4)) score += 1.5;
      else if (body.has(w)) score += 0.5;
    }
    if (score > 0) {
      if (!best || score > best.score) {
        best = { title: s.title, score };
        tie = false;
      } else if (score === best.score) {
        tie = true;
      }
    }
  }
  if (!best || tie || best.score < 1.5) return null;
  return best.title;
}

const PHONE_RE = /\+?\d[\d\s().-]{7,}\d/;

export function extractPhone(text: string): string | null {
  const m = text.match(PHONE_RE);
  return m && isValidPhone(m[0]) ? cleanPhone(m[0]) : null;
}

function extractName(text: string, awaiting: boolean): string | null {
  const m = text.match(
    /(?:меня зовут|мое имя|моё имя|зовите меня)\s+([\p{L}'’.-]{2,30}(?:\s+[\p{L}'’.-]{2,30})?)/iu,
  );
  if (m && isValidName(m[1])) return titleCase(m[1]);
  if (awaiting) {
    const cleaned = text
      .replace(PHONE_RE, '')
      .replace(/[,;!?]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/^(я|это|меня зовут)\s+/i, '');
    if (isValidName(cleaned) && cleaned.split(' ').length <= 3) return titleCase(cleaned);
  }
  return null;
}

function titleCase(s: string): string {
  return s
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export interface BookingStep {
  draft: BookingDraft | null;
  reply: string;
  complete?: { name: string; phone: string; service: string };
  cancelled?: boolean;
}

export const CONSENT_NOTE = 'Данные используются только для связи по записи.';

/** Один шаг сбора заявки. Чистая функция: БД и время снаружи. */
export function advanceBooking(
  prev: BookingDraft | null,
  text: string,
  services: { title: string; text?: string }[],
): BookingStep {
  if (prev && CANCEL.test(text)) {
    return {
      draft: null,
      cancelled: true,
      reply: 'Хорошо, запись отменена. Если захотите записаться, напишите «записаться».',
    };
  }
  const draft: BookingDraft = { ...(prev ?? {}) };

  const phone = extractPhone(text);
  if (phone && !draft.phone) draft.phone = phone;
  if (!draft.name) {
    const name = extractName(text, draft.asked === 'name');
    if (name) draft.name = name;
  }
  if (!draft.service) {
    const service = detectService(text, services);
    if (service) draft.service = service;
  }

  if (draft.name && draft.phone && draft.service) {
    return {
      draft: null,
      complete: { name: draft.name, phone: draft.phone, service: draft.service },
      reply: '',
    };
  }

  if (!draft.name) {
    draft.asked = 'name';
    return { draft, reply: prev ? 'Как вас зовут?' : 'Конечно, запишу вас на консультацию. Как вас зовут?' };
  }
  if (!draft.phone) {
    const invalidTry = draft.asked === 'phone' && /\d/.test(text);
    draft.asked = 'phone';
    return {
      draft,
      reply: invalidTry
        ? 'Не получилось разобрать номер. Напишите его цифрами, например +998 90 123 45 67.'
        : `${draft.name}, оставьте телефон для связи. ${CONSENT_NOTE}`,
    };
  }
  draft.asked = 'service';
  const list = services.map((s) => s.title).join(', ');
  const retry = prev?.asked === 'service';
  return {
    draft,
    reply: retry
      ? `Не понял направление. Выберите одно из списка: ${list}. Или напишите «не знаю», подберём вместе.`
      : `Какое направление вам нужно: ${list}? Если не уверены, напишите «не знаю».`,
  };
}

export function confirmationText(id: number, name: string): string {
  return `${name}, заявка №${id} принята. Администратор позвонит в течение 30 минут в рабочее время. ${CONSENT_NOTE}`;
}
