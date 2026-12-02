import { z } from 'zod';
import type { ContentKey } from './types';

export interface TextField {
  type: 'text';
  name: string;
  label: string;
  max?: number;
  hint?: string;
}
export interface TextareaField {
  type: 'textarea';
  name: string;
  label: string;
  max?: number;
  rows?: number;
  hint?: string;
}
export interface TagsField {
  type: 'tags';
  name: string;
  label: string;
  hint?: string;
}
export interface ListField {
  type: 'list';
  name: string;
  label: string;
  itemLabel: string;
  fields: Field[];
  max?: number;
  hint?: string;
}
export type Field = TextField | TextareaField | TagsField | ListField;

export interface BlockDef {
  key: ContentKey;
  title: string;
  description: string;
  fields: Field[];
}

const ACCENT = 'Слова в *звёздочках* выделяются цветом.';
const t = (name: string, label: string, extra: Partial<TextField> = {}): TextField => ({
  type: 'text',
  name,
  label,
  ...extra,
});
const ta = (name: string, label: string, extra: Partial<TextareaField> = {}): TextareaField => ({
  type: 'textarea',
  name,
  label,
  ...extra,
});

export const BLOCKS: BlockDef[] = [
  {
    key: 'seo',
    title: 'Заголовок вкладки и описание',
    description: 'Что видно в поиске и во вкладке браузера.',
    fields: [
      t('title', 'Заголовок страницы', { max: 70 }),
      ta('description', 'Описание для поиска', { max: 200, rows: 3 }),
    ],
  },
  {
    key: 'nav',
    title: 'Меню',
    description: 'Ссылки в шапке сайта и подпись кнопки.',
    fields: [
      {
        type: 'list',
        name: 'links',
        label: 'Пункты меню',
        itemLabel: 'Пункт',
        max: 8,
        fields: [t('label', 'Название', { max: 24 }), t('href', 'Якорь (например #services)', { max: 40 })],
      },
      t('cta', 'Кнопка в шапке', { max: 30 }),
    ],
  },
  {
    key: 'hero',
    title: 'Первый экран',
    description: 'Заголовок, подзаголовок и форма записи в самом верху.',
    fields: [
      t('eyebrow', 'Надзаголовок', { max: 70 }),
      t('title', 'Заголовок', { max: 120, hint: ACCENT }),
      ta('lead', 'Подзаголовок', { max: 300, rows: 3 }),
      t('fact', 'Строка с фактом', { max: 140 }),
      t('secondaryCta', 'Вторая кнопка (ведёт к услугам)', { max: 30 }),
      t('formTitle', 'Заголовок формы', { max: 60 }),
      t('formHint', 'Подсказка под заголовком формы', { max: 120 }),
    ],
  },
  {
    key: 'facts',
    title: 'Цифры о центре',
    description: 'Короткие факты под первым экраном. Пустой список скрывает полосу.',
    fields: [
      {
        type: 'list',
        name: 'items',
        label: 'Факты',
        itemLabel: 'Факт',
        max: 4,
        fields: [t('value', 'Значение', { max: 16 }), t('label', 'Подпись', { max: 40 })],
      },
    ],
  },
  {
    key: 'services',
    title: 'Услуги и цены',
    description: 'Карточки услуг. Названия также попадают в форму записи и в чат.',
    fields: [
      t('title', 'Заголовок раздела', { max: 80, hint: ACCENT }),
      ta('lead', 'Вводный текст', { max: 300, rows: 3 }),
      {
        type: 'list',
        name: 'items',
        label: 'Услуги',
        itemLabel: 'Услуга',
        max: 10,
        fields: [
          t('title', 'Название', { max: 60 }),
          ta('text', 'Описание', { max: 220, rows: 3 }),
          t('price', 'Цена', { max: 30 }),
        ],
      },
    ],
  },
  {
    key: 'approach',
    title: 'Как проходит работа',
    description: 'Четыре шага от заявки до результата.',
    fields: [
      t('title', 'Заголовок раздела', { max: 80, hint: ACCENT }),
      ta('lead', 'Вводный текст', { max: 300, rows: 3 }),
      {
        type: 'list',
        name: 'steps',
        label: 'Шаги',
        itemLabel: 'Шаг',
        max: 6,
        fields: [t('title', 'Название', { max: 40 }), ta('text', 'Описание', { max: 240, rows: 3 })],
      },
    ],
  },
  {
    key: 'team',
    title: 'Специалисты',
    description: 'Карточки команды.',
    fields: [
      t('title', 'Заголовок раздела', { max: 80, hint: ACCENT }),
      ta('lead', 'Вводный текст', { max: 300, rows: 3 }),
      {
        type: 'list',
        name: 'members',
        label: 'Специалисты',
        itemLabel: 'Специалист',
        max: 12,
        fields: [
          t('name', 'Имя', { max: 60 }),
          t('role', 'Должность', { max: 80 }),
          t('experience', 'Опыт', { max: 40 }),
          { type: 'tags', name: 'tags', label: 'Темы работы' },
        ],
      },
    ],
  },
  {
    key: 'testimonials',
    title: 'Отзывы',
    description: 'Только настоящие отзывы клиентов с их согласия. Пустой список скрывает раздел.',
    fields: [
      t('title', 'Заголовок раздела', { max: 80, hint: ACCENT }),
      {
        type: 'list',
        name: 'items',
        label: 'Отзывы',
        itemLabel: 'Отзыв',
        max: 9,
        fields: [
          ta('text', 'Текст', { max: 360, rows: 3 }),
          t('name', 'Имя', { max: 40 }),
          t('service', 'Услуга', { max: 60 }),
        ],
      },
    ],
  },
  {
    key: 'faq',
    title: 'Частые вопросы на сайте',
    description: 'Список на странице. База вопросов ассистента ведётся отдельно.',
    fields: [
      t('title', 'Заголовок раздела', { max: 80, hint: ACCENT }),
      ta('lead', 'Вводный текст', { max: 300, rows: 3 }),
      {
        type: 'list',
        name: 'items',
        label: 'Вопросы',
        itemLabel: 'Вопрос',
        max: 20,
        fields: [t('question', 'Вопрос', { max: 140 }), ta('answer', 'Ответ', { max: 700, rows: 4 })],
      },
    ],
  },
  {
    key: 'contacts',
    title: 'Контакты',
    description: 'Телефон, адрес, часы и подписи второй формы.',
    fields: [
      t('title', 'Заголовок раздела', { max: 80, hint: ACCENT }),
      ta('lead', 'Вводный текст', { max: 300, rows: 3 }),
      t('phone', 'Телефон', { max: 30 }),
      t('email', 'Почта', { max: 80 }),
      t('address', 'Адрес', { max: 120 }),
      t('hours', 'Часы работы', { max: 80 }),
      t('formTitle', 'Заголовок формы', { max: 60 }),
      t('formHint', 'Подсказка под заголовком формы', { max: 120 }),
    ],
  },
  {
    key: 'footer',
    title: 'Подвал',
    description: 'Описание и строка с правами.',
    fields: [
      ta('about', 'Описание центра', { max: 240, rows: 3 }),
      t('copyright', 'Строка с правами', { max: 120 }),
    ],
  },
  {
    key: 'privacy',
    title: 'Политика конфиденциальности',
    description: 'Текст страницы /privacy. Пустая строка делит абзацы.',
    fields: [t('title', 'Заголовок', { max: 80 }), ta('body', 'Текст', { max: 8000, rows: 14 })],
  },
  {
    key: 'assistant',
    title: 'Ассистент: тексты',
    description: 'Приветствие, быстрые вопросы, дисклеймер и ответы на кризис и сбой.',
    fields: [
      t('name', 'Имя ассистента', { max: 40 }),
      ta('greeting', 'Приветствие', { max: 300, rows: 3 }),
      {
        type: 'tags',
        name: 'quick',
        label: 'Быстрые вопросы',
        hint: 'До 6 коротких фраз. Фраза «Записаться…» запускает запись.',
      },
      t('disclaimer', 'Дисклеймер под заголовком', { max: 160 }),
      ta('crisis', 'Ответ при признаках кризиса', {
        max: 700,
        rows: 5,
        hint: 'Должен содержать экстренный номер вашего региона и телефон центра.',
      }),
      ta('unavailable', 'Ответ, когда ответа нет', { max: 300, rows: 3 }),
    ],
  },
];

export const BLOCK_KEYS = BLOCKS.map((b) => b.key);

export function getBlockDef(key: string): BlockDef | undefined {
  return BLOCKS.find((b) => b.key === key);
}

function fieldSchema(f: Field): z.ZodType {
  switch (f.type) {
    case 'text':
      return z
        .string()
        .trim()
        .max(f.max ?? 200);
    case 'textarea':
      return z
        .string()
        .trim()
        .max(f.max ?? 2000);
    case 'tags':
      return z.array(z.string().trim().min(1).max(60)).max(12);
    case 'list':
      return z.array(objectSchema(f.fields)).max(f.max ?? 30);
  }
}

function objectSchema(fields: Field[]): z.ZodType<Record<string, unknown>> {
  const shape: Record<string, z.ZodType> = {};
  for (const f of fields) shape[f.name] = fieldSchema(f);
  return z.object(shape) as unknown as z.ZodType<Record<string, unknown>>;
}

export function blockSchema(key: string): z.ZodType<Record<string, unknown>> | undefined {
  const def = getBlockDef(key);
  return def ? objectSchema(def.fields) : undefined;
}
