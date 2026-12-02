# HANDOFF: важное для продолжения после /compact

Обновлять после каждого шага. Если контекст приближается к 200k токенов: дописать сюда, затем `/compact`.

## Задача (как поняли)

Сайт психологического центра «ОПОРА» (Ташкент) в папке `/home/user/psy/psycenter/`. Старый `/home/user/psy/index.html` не трогать.
Исходное ТЗ было про автосервис, затем заказчик сменил сферу на психологический центр. Все требования остались: AI-ассистент снизу справа, админка, БД вопросов, Neon, GSAP/motion, Gemini 3.1 Flash-Lite или Groq.

Поток ответа: админ-БД → если нет, модель → пара «вопрос-ответ» записывается в БД. Правка и удаление сообщений.
Деплой на GitHub и Vercel заказчик делает сам (gh и vercel CLI). Мы коммитим и пушим в ветку `claude/festive-wright-nelyhd`. PR не создавать без просьбы.

## Решения заказчика

Структура: запись онлайн; первая консультация и индивидуальная терапия на первом плане; один лендинг; ассистент отвечает и записывает из чата; в админке заявки и журнал чатов.
Дизайн: стиль «ОПОРА» (синий `#1C3D7A`, кремовый `#F4EEE3`, Montserrat), светлая тема с 1–2 тёмными блоками, векторные формы и CSS-сцены, умеренная анимация, углы 6–10 px, hero: заголовок слева и форма справа, круглая кнопка чата, тон прямой и конкретный.

## Окружение

- Node 22, npm 10. Сеть: npm доступен. Недоступны: Unsplash, Pexels, Wikimedia, Groq, Neon, tasteskill.dev. Google API отвечает 404 на корень (хост достижим, ключа нет).
- Нет ключей Neon, Gemini, Groq. Поэтому: PGlite без `DATABASE_URL`, `LLM_PROVIDER=mock` в тестах.
- Chromium: `/opt/pw-browsers/chromium` (Playwright `chromium.launch()` без опций).
- `rsync` нет, копировать через tar.

## Скиллы

- `.claude/skills/unslop` (theclaymethod/unslop). Скрипты на английский, для русского правила применять вручную.
- `.claude/skills/design-taste-frontend` (Leonxlnx/taste-skill 2.5.1). Прочитать `references/copy.md`, `copy-voice.md`, `system.md`, `layout-v4.md`, `sections.md` перед версткой. Не скопированы `assets/photos/img`, `objects`, `scenes`. Тип страницы: service (клиника и услуги). Конфликт: скилл против анимации при скролле; ТЗ заказчика выше, оставляем одну scrub-сцену в «Подходе».
- Исходники для сверки: временная папка скретчпада (может исчезнуть), оригиналы на GitHub.

## Состояние шагов

См. `docs/TASKS.md` (галочки). Шаги 1–3 готовы (каркас Next 16, слой БД PGlite/Neon, сид, 21 unit-тест). Шаги 1–8 готовы. Все 10 шагов выполнены. Итог: lint, typecheck, prettier, unit (84), e2e (63), build зелёные; copy-lint 0/0; gate taste-skill: OPEN 34 (раунды использованы, динамика 63 → 47 → 34).

## Журнал решений

- 2026-12-02: PRD/SPEC/TASKS написаны. Модель Gemini: `gemini-3.1-flash-lite` (стабильный ID по документации Google).
- Следующий шаг: 2, каркас Next.js 16.

- Шаги 2–3: схема лежит в `lib/db/schema.ts` (не `db/schema.sql`). `getDb()` бутстрапит схему и сид сам. Контент: `lib/content/{types,defaults,schema,seed-qa}.ts`; `schema.ts` одновременно описывает формы админки и zod-проверку. `getContent()` подставляет defaults вместо битых блоков. Маркер акцента в заголовках: `*слово*`.
- Next 16: вместо middleware файл `proxy.ts` (экспорт `proxy`). Документация лежит в `node_modules/next/dist/docs`.
- Vitest-конфиг: `vitest.config.mts`, env: PGLITE_DIR=memory, LLM_PROVIDER=mock.
- Локальный `.env` создан (в git не попадает): ADMIN_PASSWORD=admin12345, mock LLM.
- Шаги 4–5: сайт в `app/(site)/` (layout с ChatWidget и SiteMotion), компоненты в `components/site/`. Стили в `app/globals.css`. Анимации: `components/site/SiteMotion.tsx` (GSAP + ScrollTrigger + SplitText, импорт динамический); начальные скрытые состояния только под `html.js-motion` (класс ставит inline-скрипт в `app/layout.tsx`, при reduced-motion его нет). Правила taste-skill, которые применили: непрозрачная фиксированная шапка, FAQ открыт целиком, одна формулировка кнопки записи «Записаться на консультацию», ошибки под полями, успех только после 201.
- Скриншоты: `node scripts/shoot.mjs <url> shots/p 1440,390`. Playwright 1.65 ищет chromium-1255, а в `/opt/pw-browsers` лежит 1243: везде указывать `executablePath: '/opt/pw-browsers/chromium'`.
- Запуск сервера для ручной проверки: `pkill -f next` (убивает и next-server!), `PGLITE_DIR=.data/pglite-dev npm run build`, `PGLITE_DIR=.data/pglite-dev npx next start -p 3100`.
- `RATE_LIMIT_OFF=1` отключает лимиты (для e2e).
- Шаг 6 (ассистент): `lib/chat/{match,crisis,booking-flow,engine,session}.ts`, `lib/llm/{types,gemini,groq,mock,prompt,index}.ts`. Порядок: кризис → запись (детерминированный сбор имя/телефон/направление, без LLM) → поиск в БД (порог 0.7) → LLM → запись пары в БД только если `onTopic && confident && shareable`, вопрос обезличен, нет телефонов/ссылок, нет дубля. Правка разрешена только последнему сообщению посетителя (не в ветке записи); удаление сообщения посетителя забирает ответ. API: `/api/chat` (POST, DELETE), `/api/chat/history`, `/api/chat/messages/[id]` (PATCH, DELETE). Сессия: кука `psy_sid`. Виджет: `components/chat/ChatWidget.tsx` (motion), атрибуты `data-chat-*` для e2e.
- Тесты сейчас: 84 (vitest): content, db, match, chat-logic, engine. Gemini-модель `gemini-3.1-flash-lite`, запасной Groq, `LLM_PROVIDER=mock` в тестах.
- Для e2e и ручной проверки: сервер `LLM_PROVIDER=mock RATE_LIMIT_OFF=1`. Скрипты проверки лежат в scratchpad (chat-check.mjs, motion-check.mjs), в репозиторий не входят.
- Админка (шаг 8) должна: `lib/auth.ts` (HMAC-токен, Web Crypto), `proxy.ts` (matcher `/admin/:path*`, `/api/admin/:path*`), `app/admin/*`, `app/api/admin/*`, CSS `app/admin/admin.css`. Генератор форм по `lib/content/schema.ts` (BLOCKS). После PUT контента сайт обновляется сам (страницы `force-dynamic`).
- Шаг 8 (админка) готов: `lib/auth.ts` (HMAC-токен на Web Crypto, кука `psy_admin`, 7 дней), `proxy.ts` (307 на /admin/login для страниц, 401 JSON для /api/admin/*), `lib/admin-api.ts` (guard + zod), маршруты `app/api/admin/{login,logout,content/[key],qa,qa/[id],bookings,bookings/[id],chats,chats/[sid],chats/[sid]/messages/[id]}`, страницы `app/admin/(panel)/*`, клиентские компоненты `components/admin/*` (BlockEditor генерирует формы по `lib/content/schema.ts`, поля `name` = путь вида `items.0.title`). Двухшаговое подтверждение удаления: первая кнопка превращается в «Точно удалить?». Селекторы для e2e: `data-booking-id`, `data-status-select`, `data-delete`, `data-qa-*`, `data-message-*`, `data-to-qa`, `data-block-form`, `data-save`, `data-save-status`.
- Проверено руками: защита маршрутов, вход (неверный пароль 401, верный 200), чужой Origin 403, скриншоты /admin/bookings и /admin/content/services в порядке.
- ПЛАН ШАГА 9: (1) `playwright.config.ts`: chromium `executablePath: '/opt/pw-browsers/chromium'`, webServer = `npm run build && next start -p 3200` (или готовая сборка) с env `PGLITE_DIR=.data/e2e-<timestamp>` (чистая БД), `LLM_PROVIDER=mock`, `RATE_LIMIT_OFF=1`, `ADMIN_PASSWORD=admin12345`, `SESSION_SECRET=...`; workers=1, `--trace off`. (2) Тесты в `e2e/`: landing.spec (якоря, h1, нет горизонтального скролла), booking.spec (форма: ошибки под полями, успех только после 201, заявка видна в админке), chat.spec (кнопка fixed при прокрутке; ответ из БД; новый вопрос → mock AI → сохранён → повтор из БД; запись из чата; кризис; правка и удаление сообщения; очистка), admin.spec (логин, неверный пароль, закрытые маршруты, правка контента меняет сайт и сброс, CRUD вопросов, статусы заявок, правка/удаление сообщения в журнале, «в базу вопросов»), responsive.spec (скриншоты 1440/1024/768/390 + проверка переполнения и что виджет не перекрывает ничего критичного), reduced-motion.spec (всё видно без анимаций). (3) `npm run lint`, `typecheck`, `build`, `test`, `e2e` — всё зелёное. (4) Прогнать gate/copy-lint taste-skill (см. SKILL.md, шаг 6: `node .claude/skills/design-taste-frontend/scripts/copy-lint.mjs <html> --kind service`; для Next-сборки gate с `--start http://localhost:PORT/`), исправить FAIL, WARN объяснить. Правила unslop применить к текстам вручную (русский).
- Важно: если контекст около 200k, дописать сюда прогресс и сделать `/compact` (сам ассистент команду выполнить не может, нужно попросить пользователя или завершить ход с напоминанием).

## Статус шага 9 (обновлено перед возможным /compact)

- Зелёное: `npm run lint`, `typecheck`, `format:check`, `npm test` (84), `npm run e2e` (63, ~1 мин, `npm run build` внутри), `npm run build`. Конфиг Playwright: `playwright.config.ts` (порт 3200, `PGLITE_DIR=memory`, mock LLM, RATE_LIMIT_OFF=1). Спеки: `e2e/{landing,booking,chat,admin,responsive,motion}.spec.ts`, хелперы `e2e/helpers.ts` (`openChat` ждёт `/api/chat/history`, иначе счётчики гонятся).
- copy-lint taste-skill: 0 FAIL, 0 WARN (`node .claude/skills/design-taste-frontend/scripts/copy-lint.mjs <html> --kind service`; html взять `curl localhost:PORT/`).
- gate taste-skill: запуск как root требует обёртку Chrome с `--no-sandbox`: скрипт `chrome-nosandbox` в scratchpad (`exec /opt/pw-browsers/chromium --no-sandbox --disable-dev-shm-usage "$@"`), затем `CHROME_PATH=<обёртка> node .claude/skills/design-taste-frontend/scripts/gate.mjs` (сервер должен работать на :3100, `--start` уже задан в `.taste-skill/build.json`, папка в .gitignore). Раунд 1: 63 FAIL. Исправлено: контраст (--muted #45454d), логотип в одну строку, h2 форм и подвала заменены на p, общие линии 12-колоночной сетки у hero/контактов/подвала, tap-size в подвале, секции min-height 100svh. Раунд 2 запущен.
- Что в gate НЕ чиним, потому что это противоречит ТЗ заказчика или требует kit скилла: `effect-kind` (ScrollTrigger на service-странице; ТЗ просило GSAP и «живой» сайт, оставлена одна scrub-сцена), `no-visual/text-only/card-visual` (заказчик выбрал векторные формы без фото), `hero-enter`/`moment-none` (скилл ждёт свой kit `assets/motion` с `html.m-enter`; у нас свой GSAP-вход), `nav-covers div.chat` (виджет по ТЗ обязан быть fixed), `hero-fold` на 390 (форма записи в hero на телефоне нужна конверсии).
- Правило скилла: не править файлы kit, FAIL, признанный ложным, фиксировать в `.taste-skill/waivers.json` (до 5, с причиной 12+ символов), а не обходить проверку.
- Осталось: дочитать результат gate 2, при необходимости раунд 3, запустить `npm run e2e` ещё раз после правок CSS, закоммитить шаг 9 и 10, финальный отчёт пользователю (честно перечислить открытые FAIL gate).
- Напоминание пользователю: ассистент не может сам выполнить `/compact`, это команда клиента.

## Итог gate (раунд 3 из 3): GATE: OPEN 34

Открыты, исправлять не стали (причины):

- `no-visual`, `text-only`, `card-visual`, `empty-area`, `section-air`, `sparse`: скилл требует фото или UI-макет в каждой секции; заказчик выбрал векторную графику без фото (в окружении нет стоков).
- `effect-kind`, `hero-enter`, `moment-none`: скилл ждёт свой kit (`assets/motion`, `html.m-enter`) и запрещает ScrollTrigger на service-странице; ТЗ просило GSAP и живой сайт, вход героя и сцены сделаны своим кодом.
- `nav-covers div.chat`: виджет по ТЗ закреплён снизу справа.
- `hero-fold` (390): форма записи в hero на телефоне нужна для конверсии, hero выше экрана.
- `section-height`, `screen-height`, `neighbour`, `section-gaps`, `one-section`, `hero-screen`: точная высота секций в целое число экранов; секции сделаны min-height 100svh, но длинные блоки (услуги, FAQ, контакты) превышают экран.
- `container-edges` (скип-ссылка, виджет, декоративные дуги и линия шагов вне `.wrap`), `row-lines`, `spill`: декоративные элементы.
- `focus-visible` на ссылках контактов: кольцо фокуса есть (белый outline), проверка скилла не засчитала; вручную подтвердить табом.
  Копирайт: copy-lint 0 FAIL, 0 WARN.
