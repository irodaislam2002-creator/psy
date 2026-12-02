import { expect, test } from '@playwright/test';
import { adminLogin, openChat, say, uniq, uniqName } from './helpers';

test.describe('Доступ в админку', () => {
  test('без входа страницы ведут на форму входа, API отвечает 401', async ({ page, request }) => {
    await page.goto('/admin/qa');
    await expect(page).toHaveURL(/\/admin\/login$/);
    expect((await request.get('/api/admin/qa')).status()).toBe(401);
    expect((await request.get('/api/admin/bookings')).status()).toBe(401);
    expect((await request.put('/api/admin/content/hero', { data: {} })).status()).toBe(401);
    expect((await request.delete('/api/admin/chats/00000000-0000-4000-8000-000000000000')).status()).toBe(
      401,
    );
  });

  test('неверный пароль не пускает, верный пускает, выход закрывает доступ', async ({ page }) => {
    await page.goto('/admin/login');
    await page.fill('#password', 'неверный');
    await page.click('button[type=submit]');
    await expect(page.locator('#login-error')).toHaveText('Неверный пароль');
    await expect(page).toHaveURL(/\/admin\/login$/);

    await adminLogin(page);
    await expect(page.locator('h1')).toHaveText('Обзор');
    await page.getByRole('button', { name: 'Выйти' }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto('/admin/bookings');
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test('подделанная кука не даёт доступа', async ({ context, page }) => {
    await context.addCookies([
      { name: 'psy_admin', value: 'eyJleHAiOjk5OTk5OTk5OTl9.подделка', url: 'http://localhost:3200' },
    ]);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test('админка закрыта от индексации', async ({ page }) => {
    await page.goto('/admin/login');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('виджет ассистента не показывается в админке', async ({ page }) => {
    await adminLogin(page);
    await expect(page.locator('[data-chat-toggle]')).toHaveCount(0);
  });
});

test.describe('Контент сайта', () => {
  test('правка заголовка сразу видна на сайте, сброс возвращает исходный', async ({ page }) => {
    await adminLogin(page);
    await page.goto('/admin/content/hero');
    await page.fill('input[name="title"]', 'Тестовый центр *Опора* для всех');
    await page.click('[data-save]');
    await expect(page.locator('[data-save-status]')).toContainText('Сохранено');

    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Тестовый центр Опора для всех');
    await expect(page.locator('h1 em.accent')).toHaveText('Опора');

    await page.goto('/admin/content/hero');
    await page.getByRole('button', { name: 'Сбросить к исходному' }).click();
    await page.getByRole('button', { name: 'Точно сбросить?' }).click();
    await expect(page.locator('[data-save-status]')).toContainText('сброшен');
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Психологический центр в Ташкенте');
  });

  test('услуги: добавление и удаление карточки меняет сайт и форму записи', async ({ page }) => {
    const title = uniqName('Услуга');
    await adminLogin(page);
    await page.goto('/admin/content/services');
    await page.click('[data-item-add]');
    await page.fill('input[name="items.6.title"]', title);
    await page.fill('textarea[name="items.6.text"]', 'Описание тестовой услуги.');
    await page.fill('input[name="items.6.price"]', 'от 1 000 сум');
    await page.click('[data-save]');
    await expect(page.locator('[data-save-status]')).toContainText('Сохранено');

    await page.goto('/');
    await expect(page.locator('.cards .card')).toHaveCount(7);
    await expect(page.locator('.cards .card', { hasText: title })).toContainText('от 1 000 сум');
    await expect(page.locator('[data-booking-form="hero"] select option', { hasText: title })).toHaveCount(1);

    await page.goto('/admin/content/services');
    await page.locator('[data-item-delete]').last().click();
    await page.click('[data-save]');
    await expect(page.locator('[data-save-status]')).toContainText('Сохранено');
    await page.goto('/');
    await expect(page.locator('.cards .card')).toHaveCount(6);
  });

  test('контакты: новый телефон попадает в шапку, подвал и ссылку tel', async ({ page }) => {
    await adminLogin(page);
    await page.goto('/admin/content/contacts');
    await page.fill('input[name="phone"]', '+998 71 555 00 11');
    await page.click('[data-save]');
    await expect(page.locator('[data-save-status]')).toContainText('Сохранено');
    await page.goto('/');
    await expect(page.locator('header .nav__phone')).toHaveText('+998 71 555 00 11');
    await expect(page.locator('footer a[href^="tel:"]')).toHaveAttribute('href', 'tel:+998715550011');
    await page.goto('/admin/content/contacts');
    await page.fill('input[name="phone"]', '+998 90 123 45 67');
    await page.click('[data-save]');
    await expect(page.locator('[data-save-status]')).toContainText('Сохранено');
  });

  test('пустой список отзывов скрывает раздел', async ({ page }) => {
    await adminLogin(page);
    await page.goto('/admin/content/testimonials');
    const count = await page.locator('[data-item-delete]').count();
    for (let i = 0; i < count; i++) await page.locator('[data-item-delete]').first().click();
    await page.click('[data-save]');
    await expect(page.locator('[data-save-status]')).toContainText('Сохранено');
    await page.goto('/');
    await expect(page.locator('#reviews')).toHaveCount(0);
    await page.goto('/admin/content/testimonials');
    await page.getByRole('button', { name: 'Сбросить к исходному' }).click();
    await page.getByRole('button', { name: 'Точно сбросить?' }).click();
    await expect(page.locator('[data-save-status]')).toContainText('сброшен');
    await page.goto('/');
    await expect(page.locator('#reviews')).toBeAttached();
  });

  test('сервер отклоняет неверный блок и неизвестный ключ', async ({ page }) => {
    await adminLogin(page);
    const bad = await page.request.put('/api/admin/content/seo', {
      data: { title: 'x'.repeat(100), description: 'd' },
    });
    expect(bad.status()).toBe(400);
    const unknown = await page.request.put('/api/admin/content/hacker', { data: {} });
    expect(unknown.status()).toBe(404);
  });
});

test.describe('База вопросов', () => {
  test('вопрос из админки: ответ выдаётся посетителю, правка и удаление меняют ответ', async ({ page }) => {
    await adminLogin(page);
    await page.goto('/admin/qa');
    await page.click('[data-qa-add]');
    await page.fill('#new-q', 'Принимаете ли вы карты Visa?');
    await page.fill('#new-a', 'Да, принимаем карты Visa и Mastercard.');
    await page.fill('#new-k', 'карта карты visa оплата оплатить');
    await page.click('[data-qa-submit]');
    const entry = page.locator('[data-qa-id]', { hasText: 'Принимаете ли вы карты Visa?' });
    await expect(entry).toBeVisible();
    await expect(entry.locator('.a-tag')).toHaveText('Админ');

    await openChat(page);
    expect(await say(page, 'можно оплатить картой Visa?')).toContain('Visa и Mastercard');

    await page.goto('/admin/qa');
    await page.locator('[data-qa-id]', { hasText: 'Visa' }).locator('[data-qa-edit]').click();
    await page.fill('[id^="e"][id$="-a"]', 'Теперь принимаем только наличные.');
    await page.locator('[data-qa-submit]').click();
    await expect(page.locator('[data-qa-id]', { hasText: 'только наличные' })).toBeVisible();

    await openChat(page);
    expect(await say(page, 'можно оплатить картой Visa?')).toContain('только наличные');

    await page.goto('/admin/qa');
    const row = page.locator('[data-qa-id]', { hasText: 'только наличные' });
    await row.locator('[data-qa-delete]').click();
    await row.locator('[data-qa-delete]').click();
    await expect(row).toHaveCount(0);

    await openChat(page);
    expect(await say(page, 'можно оплатить картой Visa?')).toContain('Тестовый ответ');
  });

  test('поиск и фильтр по источнику', async ({ page }) => {
    await adminLogin(page);
    await page.goto('/admin/qa');
    const total = await page.locator('[data-qa-id]').count();
    expect(total).toBeGreaterThanOrEqual(15);
    await page.fill('#qa-search', 'конфиденциально');
    await expect(page.locator('[data-qa-id]')).toHaveCount(1);
    await page.fill('#qa-search', '');
    await page.selectOption('#qa-source', 'ai');
    for (const tag of await page.locator('[data-qa-id] .a-tag').allInnerTexts()) expect(tag).toBe('AI');
  });

  test('проверка полей: слишком короткий вопрос отклоняется', async ({ page }) => {
    await adminLogin(page);
    const res = await page.request.post('/api/admin/qa', { data: { question: 'а', answer: 'б' } });
    expect(res.status()).toBe(400);
    expect((await res.json()).fields.question).toBeTruthy();
  });
});

test.describe('Заявки', () => {
  test('статусы, фильтр и удаление', async ({ page, request }) => {
    const name = uniqName('Заявка');
    const created = await request.post('/api/bookings', {
      data: { name, phone: '+998 90 000 11 22', service: 'Групповая терапия', consent: true },
    });
    expect(created.status()).toBe(201);

    await adminLogin(page);
    await page.goto('/admin/bookings');
    const row = page.locator('tr[data-booking-id]', { hasText: name });
    await expect(row).toBeVisible();
    await expect(row.locator('[data-status-select]')).toHaveValue('new');

    await row.locator('[data-status-select]').selectOption('in_progress');
    await expect(row.locator('[data-status-select]')).toHaveValue('in_progress');
    await page.reload();
    await expect(
      page.locator('tr[data-booking-id]', { hasText: name }).locator('[data-status-select]'),
    ).toHaveValue('in_progress');

    await page.locator('[data-filter="new"]').click();
    await expect(page.locator('tr[data-booking-id]', { hasText: name })).toHaveCount(0);
    await page.locator('[data-filter="in_progress"]').click();
    await expect(page.locator('tr[data-booking-id]', { hasText: name })).toBeVisible();

    await page
      .locator('tr[data-booking-id]', { hasText: name })
      .locator('[data-status-select]')
      .selectOption('done');
    await page.locator('[data-filter="all"]').click();
    const done = page.locator('tr[data-booking-id]', { hasText: name });
    await done.locator('[data-delete]').click();
    await expect(done.locator('[data-delete]')).toHaveText('Точно удалить?');
    await done.locator('[data-delete]').click();
    await expect(done).toHaveCount(0);
  });

  test('счётчик новых заявок в меню', async ({ page, request }) => {
    await request.post('/api/bookings', {
      data: {
        name: uniqName('Счёт'),
        phone: '+998 90 333 44 55',
        service: 'Онлайн-консультации',
        consent: true,
      },
    });
    await adminLogin(page);
    await expect(page.locator('.a-side .a-badge')).toBeVisible();
  });
});

test.describe('Журнал чатов', () => {
  test('диалог виден, сообщения правятся и удаляются, ответ уходит в базу вопросов', async ({ page }) => {
    const marker = uniq('маркер');
    await openChat(page);
    await say(page, `Есть ли у вас детская комната ${marker}?`);
    await say(page, 'Где вы находитесь?');

    await adminLogin(page);
    await page.goto('/admin/chats');
    await expect(page.locator('tr[data-chat-id]').first()).toContainText('Ташкент');
    await page.locator('tr[data-chat-id]').first().getByRole('link', { name: 'Открыть' }).click();
    await expect(page.locator('[data-message-id]')).toHaveCount(4);

    const first = page.locator('[data-message-id]').first();
    await first.locator('[data-message-edit]').click();
    await page.locator('[data-message-edit-input]').fill('Исправленный вопрос администратором');
    await page.locator('[data-message-save]').click();
    await expect(page.locator('[data-message-id]').first()).toContainText(
      'Исправленный вопрос администратором',
    );
    await expect(page.locator('[data-message-id]').first()).toContainText('изменено');
    await page.reload();
    await expect(page.locator('[data-message-id]').first()).toContainText(
      'Исправленный вопрос администратором',
    );

    const aiReply = page.locator('[data-message-id]').nth(1);
    await aiReply.locator('[data-to-qa]').click();
    await page.fill('#toqa-q', 'Есть ли у центра детская комната?');
    await page.locator('[data-to-qa-save]').click();
    await expect(page.locator('[role=status]', { hasText: 'Добавлено в базу вопросов' })).toBeVisible();
    await page.goto('/admin/qa');
    await expect(page.locator('[data-qa-id]', { hasText: 'детская комната' }).first()).toBeVisible();

    await page.goBack();
    const del = page.locator('[data-message-id]').nth(2);
    await del.locator('[data-message-delete]').click();
    await del.locator('[data-message-delete]').click();
    await expect(page.locator('[data-message-id]')).toHaveCount(3);

    await page.locator('[data-chat-delete-all]').click();
    await page.locator('[data-chat-delete-all]').click();
    await expect(page).toHaveURL(/\/admin\/chats$/);
    await expect(page.locator('tr[data-chat-id]', { hasText: 'Ташкент' })).toHaveCount(0);
  });

  test('несуществующий диалог даёт 404', async ({ page }) => {
    await adminLogin(page);
    const res = await page.goto('/admin/chats/00000000-0000-4000-8000-000000000000');
    expect(res?.status()).toBe(404);
  });
});
