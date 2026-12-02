import { expect, test } from '@playwright/test';
import { adminLogin, openChat, say } from './helpers';

test.describe('AI-ассистент', () => {
  test('кнопка зафиксирована снизу справа и не двигается при прокрутке', async ({ page }) => {
    await page.goto('/');
    const fab = page.locator('[data-chat-toggle]');
    const a = await fab.boundingBox();
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(400);
    const b = await fab.boundingBox();
    expect(b).toEqual(a);
    const vp = page.viewportSize()!;
    expect(vp.width - (b!.x + b!.width)).toBeLessThanOrEqual(28);
    expect(vp.height - (b!.y + b!.height)).toBeLessThanOrEqual(28);
    expect(b!.width).toBeGreaterThanOrEqual(56);
  });

  test('панель открывается, показывает приветствие и закрывается по Escape', async ({ page }) => {
    await openChat(page);
    await expect(page.locator('.chat__panel')).toContainText('Здравствуйте');
    await expect(page.locator('[data-chat-quick]')).toHaveCount(4);
    await expect(page.locator('[data-chat-toggle]')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-chat-panel]')).toHaveCount(0);
    await expect(page.locator('[data-chat-toggle]')).toBeFocused();
  });

  test('быстрый вопрос получает ответ из базы', async ({ page }) => {
    await openChat(page);
    await page.locator('[data-chat-quick]', { hasText: 'Сколько стоит консультация?' }).click();
    const reply = page.locator('[data-msg-role="assistant"]').first();
    await expect(reply).toContainText('350 000');
    await expect(page.locator('[data-chat-quick]')).toHaveCount(0);
  });

  test('новый вопрос уходит модели, пара сохраняется в БД, повтор отвечает из базы', async ({ page }) => {
    await openChat(page);
    const first = await say(page, 'Есть ли у вас парковка для клиентов?');
    expect(first).toContain('Тестовый ответ');
    const second = await say(page, 'есть парковка для клиентов');
    expect(second).toBe(first);

    await adminLogin(page);
    await page.goto('/admin/qa');
    const entry = page.locator('[data-qa-id]', { hasText: 'парковка' }).first();
    await expect(entry).toBeVisible();
    await expect(entry.locator('.a-tag')).toHaveText('AI');
  });

  test('посторонний и личный вопросы не попадают в базу', async ({ page }) => {
    await openChat(page);
    await say(page, 'Какая сегодня погода?');
    await say(page, 'Меня зовут Тимур, мой муж часто злится');
    await adminLogin(page);
    await page.goto('/admin/qa');
    await expect(page.locator('[data-qa-id]', { hasText: 'погода' })).toHaveCount(0);
    await expect(page.locator('[data-qa-id]', { hasText: 'Тимур' })).toHaveCount(0);
  });

  test('признаки кризиса дают экстренный ответ без обращения к модели', async ({ page }) => {
    await openChat(page);
    const reply = await say(page, 'Я не хочу больше жить');
    expect(reply).toContain('103');
    expect(reply).toContain('+998');
  });

  test('запись на консультацию из чата создаёт заявку', async ({ page }) => {
    await openChat(page);
    expect(await say(page, 'Хочу записаться')).toContain('Как вас зовут');
    expect(await say(page, 'Мадина')).toMatch(/телефон/i);
    expect(await say(page, 'позвоните мне')).toMatch(/номер|телефон/i);
    expect(await say(page, '+998 93 777 66 55')).toContain('направление');
    expect(await say(page, 'нужен психолог для ребёнка')).toMatch(/заявка №\d+ принята/);

    await adminLogin(page);
    await page.goto('/admin/bookings');
    const row = page.locator('tr[data-booking-id]', { hasText: 'Мадина' }).first();
    await expect(row).toContainText('+998 93 777 66 55');
    await expect(row).toContainText('Детский и подростковый психолог');
    await expect(row).toContainText('Чат');
  });

  test('отмена прерывает запись', async ({ page }) => {
    await openChat(page);
    await say(page, 'Запишите меня');
    expect(await say(page, 'отмена')).toContain('отменена');
    expect(await say(page, 'Это конфиденциально?')).toContain('Всё, что вы рассказываете');
  });

  test('можно изменить последнее сообщение: ответ пересоздаётся', async ({ page }) => {
    await openChat(page);
    await say(page, 'Это конфиденциально?');
    await say(page, 'Сколько стоит консультация?');
    await expect(page.locator('[data-chat-edit]')).toHaveCount(1);
    const msg = page.locator('[data-msg-role="user"]').last();
    await msg.hover();
    await msg.locator('[data-chat-edit]').click();
    await page.locator('[data-chat-edit-input]').fill('Где вы находитесь?');
    await page.locator('[data-chat-edit-save]').click();
    const last = page.locator('[data-msg-role="assistant"]').last();
    await expect(last).toContainText('Ташкент');
    await expect(page.locator('[data-msg-role="user"]').last()).toContainText('Где вы находитесь?');
    await expect(page.locator('.msg__mark')).toHaveText('изменено');
    await expect(page.locator('[data-msg-role]')).toHaveCount(4);
  });

  test('можно удалить сообщение: уходит и ответ на него', async ({ page }) => {
    await openChat(page);
    await say(page, 'Это конфиденциально?');
    await say(page, 'Где вы находитесь?');
    await expect(page.locator('[data-msg-role]')).toHaveCount(4);
    const first = page.locator('[data-msg-role="user"]').first();
    await first.hover();
    await first.locator('[data-chat-delete]').click();
    await expect(page.locator('[data-msg-role]')).toHaveCount(2);
    await expect(page.locator('.chat__log')).not.toContainText('конфиденциально');
    await expect(page.locator('.chat__log')).toContainText('Ташкент');
  });

  test('удаление ответа ассистента оставляет вопрос', async ({ page }) => {
    await openChat(page);
    await say(page, 'Где вы находитесь?');
    const reply = page.locator('[data-msg-role="assistant"]').first();
    await reply.hover();
    await reply.locator('[data-chat-delete]').click();
    await expect(page.locator('[data-msg-role="assistant"]')).toHaveCount(0);
    await expect(page.locator('[data-msg-role="user"]')).toHaveCount(1);
  });

  test('диалог сохраняется после перезагрузки, очистка требует подтверждения', async ({ page }) => {
    await openChat(page);
    await say(page, 'Где вы находитесь?');
    await page.reload();
    await page.click('[data-chat-toggle]');
    await expect(page.locator('[data-msg-role]')).toHaveCount(2);
    await page.locator('[data-chat-clear]').click();
    await expect(page.locator('[data-chat-clear]')).toHaveText('Точно очистить?');
    await expect(page.locator('[data-msg-role]')).toHaveCount(2);
    await page.locator('[data-chat-clear]').click();
    await expect(page.locator('[data-msg-role]')).toHaveCount(0);
    await page.reload();
    await page.click('[data-chat-toggle]');
    await expect(page.locator('[data-msg-role]')).toHaveCount(0);
  });

  test('слишком длинное сообщение не отправляется', async ({ request }) => {
    const res = await request.post('/api/chat', { data: { message: 'а'.repeat(601) } });
    expect(res.status()).toBe(400);
    const empty = await request.post('/api/chat', { data: { message: '   ' } });
    expect(empty.status()).toBe(400);
  });

  test('чужие сообщения нельзя менять и удалять', async ({ browser }) => {
    const owner = await browser.newContext();
    const intruder = await browser.newContext();
    const res = await owner.request.post('http://localhost:3200/api/chat', {
      data: { message: 'Где вы находитесь?' },
    });
    const { user } = await res.json();
    const patch = await intruder.request.patch(`http://localhost:3200/api/chat/messages/${user.id}`, {
      data: { content: 'взлом' },
    });
    expect(patch.status()).toBe(404);
    const del = await intruder.request.delete(`http://localhost:3200/api/chat/messages/${user.id}`);
    expect(del.status()).toBe(404);
    const own = await owner.request.delete(`http://localhost:3200/api/chat/messages/${user.id}`);
    expect(own.status()).toBe(200);
    await owner.close();
    await intruder.close();
  });
});
