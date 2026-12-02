import type { QaEntry } from '@/lib/db/types';

/** Порог совпадения вопроса посетителя с записью базы. */
export const MATCH_THRESHOLD = 0.7;

const STOP = new Set(
  (
    'и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет о из ему теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей может они тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет ж тогда кто этот того потому этого какой совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех можно при об другой хоть после над больше тот через эти нас про всего них какая много разве эту моя свою этой перед лучше чуть том такой им более всегда конечно всю между ' +
    'ваш ваши ваша ваше наш наши нужно хочу хотел хотела хотелось подскажите скажите расскажите пожалуйста здравствуйте привет добрый день вечер утро какие какое какая какой каких ли ль это эти этот эта'
  ).split(/\s+/),
);

const ENDINGS = [
  'иями',
  'ями',
  'ами',
  'ого',
  'его',
  'ому',
  'ему',
  'ыми',
  'ими',
  'ать',
  'ять',
  'ить',
  'еть',
  'уют',
  'ают',
  'яют',
  'ует',
  'ает',
  'яет',
  'ешь',
  'ете',
  'ишь',
  'ите',
  'ают',
  'ая',
  'яя',
  'ое',
  'ее',
  'ые',
  'ие',
  'ую',
  'юю',
  'ой',
  'ий',
  'ый',
  'ов',
  'ев',
  'ам',
  'ям',
  'ах',
  'ях',
  'ом',
  'ем',
  'ою',
  'ею',
  'ей',
  'ию',
  'ья',
  'ит',
  'ут',
  'ют',
  'ат',
  'ят',
  'ы',
  'и',
  'а',
  'я',
  'у',
  'ю',
  'е',
  'о',
  'ь',
  'й',
].sort((a, b) => b.length - a.length);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean);
}

export function stem(word: string): string {
  let w = word;
  if (w.length > 3) {
    for (const e of ENDINGS) {
      if (w.length - e.length >= 3 && w.endsWith(e)) {
        w = w.slice(0, -e.length);
        break;
      }
    }
  }
  return w.slice(0, 5);
}

/** Значимые основы слов: без стоп-слов и однобуквенных токенов. */
export function stems(text: string): Set<string> {
  const out = new Set<string>();
  for (const t of tokenize(text)) {
    if (t.length < 2 || STOP.has(t)) continue;
    out.add(stem(t));
  }
  return out;
}

export interface Match {
  entry: QaEntry;
  score: number;
}

export function scoreEntry(query: Set<string>, entry: QaEntry): number {
  if (query.size === 0) return 0;
  const eq = stems(entry.question);
  const ek = stems(entry.keywords);
  let matched = 0;
  let inQuestion = 0;
  for (const q of query) {
    if (eq.has(q)) {
      matched += 1;
      inQuestion += 1;
    } else if (ek.has(q)) {
      matched += 0.85;
    }
  }
  const coverage = matched / query.size;
  const dice = eq.size ? (2 * inQuestion) / (query.size + eq.size) : 0;
  const penalty = query.size === 1 ? 0.85 : 1;
  return Math.max(coverage * penalty, dice);
}

/** Лучшие совпадения по убыванию. */
export function rank(text: string, entries: QaEntry[]): Match[] {
  const q = stems(text);
  return entries
    .map((entry) => ({ entry, score: scoreEntry(q, entry) }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.id - b.entry.id);
}

/** Ответ из базы, если совпадение однозначное и выше порога. */
export function bestMatch(text: string, entries: QaEntry[]): Match | null {
  const ranked = rank(text, entries);
  const top = ranked[0];
  if (!top || top.score < MATCH_THRESHOLD) return null;
  const q = stems(text);
  const second = ranked[1];
  if (q.size <= 1 && second && second.score >= top.score - 0.1) return null;
  return top;
}
