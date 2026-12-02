# SPEC: техническая спецификация

Версия 1.0 · к PRD 1.0

## 1. Стек

| Слой         | Выбор                                                              | Зачем                                             |
| ------------ | ------------------------------------------------------------------ | ------------------------------------------------- |
| Фреймворк    | Next.js 16 (App Router), React 19, TypeScript strict               | Сервер и клиент в одном проекте, деплой на Vercel |
| Стили        | Глобальный CSS с токенами (`app/globals.css`), без UI-китов        | Контроль над системой, нет шаблонного вида        |
| Шрифт        | `@fontsource-variable/montserrat` (cyrillic + latin)               | Самохостинг, без сети на сборке                   |
| Анимация     | GSAP 3 (вход героя, сцена «Подход», hover), `motion` (виджет чата) | Заказчик просил motion/gsap                       |
| БД           | Neon Postgres через `@neondatabase/serverless` (HTTP)              | Заказчик выбрал Neon                              |
| Локальная БД | PGlite (`@electric-sql/pglite`), включается без `DATABASE_URL`     | Разработка и e2e без внешних сервисов, тот же SQL |
| Валидация    | Zod                                                                | Одна схема для API и форм админки                 |
| LLM          | Gemini API, модель `gemini-3.1-flash-lite`, REST; запасной Groq    | Требование заказчика                              |
| Тесты        | Vitest (unit), Playwright (e2e)                                    |                                                   |
| Качество     | ESLint (flat), Prettier, `tsc --noEmit`                            |                                                   |

## 2. Структура репозитория

```
psycenter/
  app/
    page.tsx                  лендинг (server component, читает контент из БД)
    privacy/page.tsx
    layout.tsx, globals.css
    admin/
      login/page.tsx
      (panel)/layout.tsx      каркас админки, проверка сессии
      (panel)/page.tsx        обзор
      (panel)/content/…       редактор блоков
      (panel)/qa/…            база вопросов
      (panel)/bookings/…      заявки
      (panel)/chats/…         журнал чатов
    api/
      chat/…                  публичный чат
      bookings/route.ts       форма записи
      admin/…                 CRUD админки
  components/
    site/                     секции лендинга
    chat/                     виджет
    admin/                    формы и таблицы
  lib/
    db/                       драйвер, схема, запросы, сид
    llm/                      gemini.ts, groq.ts, index.ts, mock.ts, prompt.ts
    chat/                     engine.ts, match.ts, booking-flow.ts, crisis.ts
    content/                  defaults.ts, schema.ts (поля блоков)
    auth.ts, rate-limit.ts, env.ts
  proxy.ts                    защита /admin и /api/admin
  e2e/                        Playwright
  tests/                      Vitest
  docs/                       PRD, SPEC, TASKS, HANDOFF
  .claude/skills/             unslop, design-taste-frontend
```

## 3. Переменные окружения

| Имя                          | Обязательна | Описание                                            |
| ---------------------------- | ----------- | --------------------------------------------------- |
| `DATABASE_URL`               | прод        | Строка Neon. Нет значения → PGlite в `.data/pglite` |
| `ADMIN_PASSWORD`             | да          | Пароль админки                                      |
| `SESSION_SECRET`             | да          | Секрет подписи кук (32+ символов)                   |
| `LLM_PROVIDER`               | нет         | `gemini` (по умолчанию), `groq`, `mock`             |
| `GEMINI_API_KEY`             | для Gemini  | Ключ Google AI Studio                               |
| `GEMINI_MODEL`               | нет         | По умолчанию `gemini-3.1-flash-lite`                |
| `GROQ_API_KEY`, `GROQ_MODEL` | для Groq    | Модель по умолчанию `llama-3.1-8b-instant`          |
| `SITE_URL`                   | нет         | Для `og:url` и проверки `Origin`                    |

`.env.example` в репозитории, `.env*` в `.gitignore`.

## 4. Модель данных

```sql
site_content(key text primary key, value jsonb not null, updated_at timestamptz default now())

qa_entries(
  id serial primary key,
  question text not null,
  answer text not null,
  keywords text not null default '',
  source text not null check (source in ('admin','ai')) default 'admin',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
)

chat_sessions(
  id uuid primary key,
  ip_hash text,
  booking_draft jsonb,            -- {step, name, phone, service} пока идёт запись
  created_at timestamptz default now(),
  last_at timestamptz default now()
)

chat_messages(
  id serial primary key,
  session_id uuid references chat_sessions(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  source text check (source in ('db','ai','booking','crisis','fallback')),
  qa_id int references qa_entries(id) on delete set null,
  edited_at timestamptz,
  created_at timestamptz default now()
)

bookings(
  id serial primary key,
  name text not null,
  phone text not null,
  service text not null,
  comment text not null default '',
  origin text not null check (origin in ('form','chat')),
  session_id uuid references chat_sessions(id) on delete set null,
  status text not null check (status in ('new','in_progress','done','cancelled')) default 'new',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
)
```

Индексы: `chat_messages(session_id, id)`, `bookings(status, created_at desc)`.
Миграции: идемпотентная схема в `lib/db/schema.ts` (`create table if not exists`, каждый запрос отдельно), выполняется при первом обращении к БД и командой `npm run db:migrate`. Сид (`npm run db:seed`) вставляет контент и стартовые вопросы, только если таблицы пусты.

### Блоки контента (`site_content.key`)

| Ключ           | Содержимое                                                                                    |
| -------------- | --------------------------------------------------------------------------------------------- |
| `seo`          | title, description                                                                            |
| `nav`          | пункты меню, подпись кнопки                                                                   |
| `hero`         | надзаголовок, заголовок (3 части), подзаголовок, подпись кнопки, форма: заголовок и подсказка |
| `facts`        | список {значение, подпись}                                                                    |
| `services`     | заголовок, вводный текст, список {заголовок, описание, цена «от»}                             |
| `approach`     | заголовок, вводный текст, шаги {заголовок, описание}                                          |
| `team`         | заголовок, текст, список {имя, роль, опыт, теги}                                              |
| `testimonials` | список {текст, имя, услуга}                                                                   |
| `faq`          | заголовок, список {вопрос, ответ}                                                             |
| `contacts`     | телефон, email, адрес, часы, текст заявки                                                     |
| `footer`       | описание, копирайт                                                                            |
| `privacy`      | заголовок, текст политики                                                                     |
| `assistant`    | приветствие, быстрые вопросы, дисклеймер, экстренный текст                                    |

Описание полей лежит в `lib/content/schema.ts` и служит и для Zod-валидации PUT, и для генерации формы админки (типы полей: `text`, `textarea`, `list` с вложенными полями, `tags`).

## 5. API

Все ответы JSON. Ошибки: `{error: string, fields?: Record<string,string>}`. Мутации требуют `Origin` того же сайта.

### Публичные

| Метод и путь                    | Тело                                              | Ответ                                                                           |
| ------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| `POST /api/bookings`            | `{name, phone, service, comment?, consent: true}` | `201 {id}`                                                                      |
| `GET /api/chat/history`         | —                                                 | `{messages: [{id, role, content, source, edited}]}` для сессии из куки          |
| `POST /api/chat`                | `{message}` (≤ 600 символов)                      | `{user: Message, assistant: Message}`                                           |
| `PATCH /api/chat/messages/:id`  | `{content}`                                       | свои сообщения `role=user`; ответ после него пересоздаётся: `{user, assistant}` |
| `DELETE /api/chat/messages/:id` | —                                                 | удаляет сообщение и, для `user`, следующий ответ                                |
| `DELETE /api/chat`              | —                                                 | очищает диалог                                                                  |

Сессия чата: кука `psy_sid` (uuid, httpOnly, SameSite=Lax, 30 дней), создаётся при первом сообщении.

### Админские (`/api/admin/*`, кука `psy_admin`)

`POST login`, `POST logout`; `GET/PUT content/:key`; `GET/POST qa`, `PATCH/DELETE qa/:id`; `GET bookings`, `PATCH/DELETE bookings/:id`; `GET chats`, `GET chats/:sid`, `DELETE chats/:sid`, `PATCH/DELETE chats/:sid/messages/:id`.

## 6. Движок ассистента (`lib/chat/engine.ts`)

```
handle(sessionId, text):
  1. сохранить user-сообщение
  2. если crisis(text)            → ответ из `assistant.crisis`, source=crisis, конец
  3. если draft в сессии
        или bookingIntent(text)   → bookingFlow.step(), source=booking, конец
  4. hit = match(text, qa_entries)
     если hit.score ≥ 0.7         → ответ hit.answer, source=db, qa_id=hit.id, конец
  5. если LLM доступна            → ask(text, history, контекст)
        ответ → source=ai
        если on_topic && confident && shareable && длины в норме
              → insert qa_entries(question_generalized, answer, source=ai)
     иначе                         → fallback, source=fallback
  6. сохранить assistant-сообщение, вернуть пару
```

### Поиск по БД вопросов (`match.ts`)

1. Нормализация: нижний регистр, `ё→е`, всё кроме букв и цифр убирается, стоп-слов (предлоги, «как», «что», «вы» и т. п.) нет в сравнении.
2. Основа слова: у слов длиннее 3 символов отбрасывается самое длинное окончание из списка (`ами, ого, ую, ит, ы, а, …`), затем основа усекается до 5 символов. Формы «цена», «цены», «цену» дают одну основу.
3. Оценка записи: доля основ запроса, найденных в вопросе записи (вес 1) или в её ключевых словах (вес 0,85); для запроса из одного слова множитель 0,85. Плюс коэффициент Дайса между основами запроса и вопроса записи. Итог: максимум из двух величин.
4. Порог `0.7`. Если запрос состоит из одного значимого слова и вторая запись отстаёт от первой меньше чем на 0,1, ответа из базы нет: вопрос уходит модели.
5. Все записи читаются одним запросом (десятки–сотни строк); при росте базы — переход на `pg_trgm`.

Пары формулировок, которые должны находить ответ и не находить его («сколько стоит парковка» не должен отвечать ценой консультации), зафиксированы в `tests/match.test.ts`.

### Запись из чата (`booking-flow.ts`)

Детерминированный сбор слотов без модели. Шаги `name → phone → service → done`.

- Намерение: регулярка по корням «записа*», «запиш*», «хочу на (консультац|приём|прием)», «как попасть», «назнач* (встреч|консульт)».
- Из первого сообщения извлекаем всё, что есть (телефон по маске ≥ 9 цифр, направление по ключевым словам услуг, имя по «меня зовут X»).
- Спрашиваем недостающее: «Как вас зовут?», «Оставьте телефон для связи.», «Какое направление нужно: …? Если не уверены, напишите «не знаю»».
- Слово «отмена» сбрасывает черновик.
- После заполнения: `bookings.insert(origin='chat')`, ответ: «Заявка №N принята. Администратор позвонит в течение 30 минут в рабочее время. Данные используются только для связи по записи.»
- Телефон валидируется (9–15 цифр), имя 2–60 символов без цифр. Данные хранятся в `bookings`, а не в `qa_entries`.

### Кризисные формулировки (`crisis.ts`)

Список регулярных выражений на самоповреждение и суицид («не хочу жить», «покончить с собой», «убить себя», «суицид», «причинить себе вред» и т. п.). Ответ: сочувствие в двух предложениях, экстренный номер региона из блока `assistant` (по умолчанию 1050 и 103, ответ из блока редактируется в админке), телефон центра, предложение срочной записи. В базу ответов не пишется, модель не вызывается.

## 7. Контракт с моделью

Запрос Gemini (`POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent`, заголовок `x-goog-api-key`):

```json
{
  "systemInstruction": { "parts": [{ "text": "<системный промпт>" }] },
  "contents": [{ "role": "user", "parts": [{ "text": "…" }] }],
  "generationConfig": {
    "temperature": 0.3,
    "maxOutputTokens": 600,
    "responseMimeType": "application/json",
    "responseSchema": {
      "type": "OBJECT",
      "properties": {
        "answer": { "type": "STRING" },
        "on_topic": { "type": "BOOLEAN" },
        "confident": { "type": "BOOLEAN" },
        "shareable": { "type": "BOOLEAN" },
        "question_generalized": { "type": "STRING" }
      },
      "required": ["answer", "on_topic", "confident", "shareable", "question_generalized"]
    }
  }
}
```

Системный промпт собирается из блоков сайта (услуги и цены, контакты, часы, подход) и пяти ближайших записей БД. Правила в нём: русский, на «вы», 2–5 предложений, без диагнозов, лекарств и обещаний результата, только про центр и общую психологическую информацию, неизвестное → «не знаю» и контакты, личные данные не повторять. `shareable=true` только если вопрос и ответ не содержат личных деталей и подходят любому посетителю.

Провайдеры реализуют один интерфейс `LlmClient.ask(input): Promise<LlmAnswer>`. `LLM_PROVIDER=mock` возвращает детерминированные ответы по ключевым словам (для тестов). Любая ошибка Gemini (429, 5xx, таймаут, не JSON) → следующий провайдер цепочки (Groq при наличии ключа), затем `fallback`. Таймаут запроса 12 с.

Сохранение в БД: `on_topic && confident && shareable`, `question_generalized` 8–200 символов, ответ 20–1200 символов, нет телефона, email и ссылок, похожей записи ещё нет (`match ≥ 0.8`).

## 8. Безопасность

- Пароль админки сравнивается через `timingSafeEqual`; токен сессии `base64url(payload).HMAC-SHA256`, срок 7 дней, проверка в `proxy.ts` и в каждом route handler.
- Лимиты: чат — 10 сообщений в минуту на сессию и 30 на IP-хеш; форма — 5 в час на IP-хеш; логин — 5 попыток за 10 минут. Счётчики: в БД (по `chat_messages` и `bookings`) там, где можно, остальное в памяти процесса.
- Все SQL-запросы параметризованы. Вывод React экранируется; в тексте контента HTML не разрешён, переносы строк рендерятся абзацами.
- Заголовки: `Content-Security-Policy` (self, inline-стили для GSAP), `X-Frame-Options: DENY`, `Referrer-Policy`, `X-Content-Type-Options`.
- IP хранится как `sha256(ip + SESSION_SECRET)`.

## 9. Дизайн-система

Источник: существующий `index.html` («ОПОРА»), расширен под ответы заказчика и правила taste-skill (один набор токенов, одна пара кнопок, один стиль карточек, один масштаб радиусов).

### Токены

| Токен         | Значение                                                                         |
| ------------- | -------------------------------------------------------------------------------- |
| `--ink`       | `#0D0D0F`                                                                        |
| `--ink-2`     | `#16161A`                                                                        |
| `--blue`      | `#1C3D7A` (акцент, кнопки)                                                       |
| `--blue-deep` | `#122A57` (тёмные блоки)                                                         |
| `--blue-soft` | `#DCE3F0`                                                                        |
| `--cream`     | `#F4EEE3` (фон секций)                                                           |
| `--cream-2`   | `#E8DFCF`                                                                        |
| `--white`     | `#FFFFFF`                                                                        |
| `--muted`     | `#5C5C64` (контраст на кремовом ≥ 4.5)                                           |
| `--radius`    | `8px` (кнопки, поля), `10px` (карточки), `999px` только у круглой кнопки чата    |
| Шрифт         | Montserrat Variable; заголовки 600–700, текст 400–500                            |
| Шкала         | h1 `clamp(2.4rem, 5vw, 4.4rem)`, h2 `clamp(1.9rem, 3.4vw, 3rem)`, текст 16–18 px |
| Контейнер     | 1240 px, поля 24 px (16 px на телефоне)                                          |

Нет фиолетового и лавандового ни в цвете, ни в градиентах.

### Секции и экраны (1440×900)

| Секция           | Фон                                 | Экранов | Визуал                                                                            |
| ---------------- | ----------------------------------- | ------- | --------------------------------------------------------------------------------- |
| Шапка            | прозрачная → кремовая при прокрутке | —       | логотип «ОПОРА», якоря, телефон, кнопка                                           |
| Hero             | кремовый                            | 1       | заголовок, подзаголовок, факт; справа форма; сзади концентрические дуги («опора») |
| Услуги           | белый                               | 1–2     | 6 карточек, цена «от»                                                             |
| Подход           | тёмно-синий                         | 1       | четыре шага, линия-путь прорисовывается по мере прокрутки (сцена 2)               |
| Команда          | кремовый                            | 1       | карточки с монограммами                                                           |
| Отзывы           | белый                               | 1       | три цитаты                                                                        |
| FAQ              | кремовый                            | 1       | аккордеон                                                                         |
| Контакты + форма | тёмно-синий                         | 1       | контакты слева, форма справа                                                      |
| Подвал           | чёрный                              | —       | навигация, контакты                                                               |

Два тёмных блока и подвал дают ритм светлой темы.

### Анимация (умеренная)

| Что                | Как                                                                                                       | Инструмент                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Вход героя         | один раз при загрузке: строки заголовка выезжают снизу с маской, форма проявляется, дуги рисуются         | GSAP timeline                                            |
| Сцена 1: «дыхание» | три медленных цикла (около 12 с) расширения дуг сзади героя, затем покой                                  | GSAP, конечная                                           |
| Сцена 2: «путь»    | в секции «Подход» линия между шагами прорисовывается со скроллом, шаги подсвечиваются                     | GSAP ScrollTrigger (`scrub`)                             |
| Hover              | карточка поднимается на 2 px, кнопка темнеет и нажимается на 1 px, подчёркивание рисуется                 | CSS + GSAP quickTo для магнитной подсветки не используем |
| Виджет             | кнопка пульсирует один раз после 4 с, панель выезжает с масштабом, сообщения появляются, индикатор набора | `motion`                                                 |
| Reduced motion     | все сцены сразу в конечном состоянии, ScrollTrigger не создаётся                                          | `matchMedia`                                             |

Нет: появления карточек при скролле, параллакса текста, наклона, каруселей, автоматических вкладок.

### Виджет ассистента

Круглая кнопка 60 px, `position: fixed; right: 20px; bottom: 20px` (24 px на ≥ 768 px), синяя, иконка чата. Панель 380×560 на десктопе, на телефоне почти весь экран с отступом. Содержимое: шапка («Ассистент ОПОРЫ», кнопка очистки диалога, закрыть), дисклеймер одной строкой («Не заменяет консультацию. При угрозе жизни звоните 103»), сообщения, быстрые вопросы, поле ввода. У своих сообщений при наведении и фокусе кнопки «Изменить» и «Удалить».

## 10. Тесты и приёмка

| Уровень                              | Что проверяем                                                                                                                                                                                                   |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit (Vitest)                        | нормализация и стеммер; матчинг на парах формулировок; кризис-детектор; слот-филлинг записи; фильтр сохранения ответов AI; подпись и проверка токена; схемы контента; парсинг ответа Gemini и Groq на фикстурах |
| API/интеграция (Vitest, PGlite)      | CRUD вопросов, заявок, сообщений; движок чата полностью                                                                                                                                                         |
| E2E (Playwright, Chromium, mock LLM) | см. список в TASKS, шаг 9                                                                                                                                                                                       |
| Визуальная проверка                  | скриншоты 1440, 1024, 768, 390 в Playwright, проверка горизонтального скролла и перекрытий                                                                                                                      |
| Линтеры и сборка                     | `npm run lint`, `npm run typecheck`, `npm run build`                                                                                                                                                            |
| Скилл                                | `copy-lint` и `gate` из taste-skill, где применимы к Next-сборке; текст прогоняется по правилам unslop                                                                                                          |

Приёмка: PRD F-1…F-17 выполнены, все команды выше зелёные, e2e проходят на чистой БД.

## 11. Развёртывание

Заказчик сам выполняет `gh repo` push и `vercel` деплой. В репозитории: `README.md` с шагами (Neon → `DATABASE_URL`, ключи, `ADMIN_PASSWORD`, `vercel env add`, `vercel --prod`), `vercel.json` не нужен. Миграция и сид выполняются автоматически при первом обращении к пустой БД.
