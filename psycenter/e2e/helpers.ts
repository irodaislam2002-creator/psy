import { expect, type Page } from '@playwright/test';

export const ADMIN_PASSWORD = 'admin12345';

export async function adminLogin(page: Page) {
  await page.goto('/admin/login');
  await page.fill('#password', ADMIN_PASSWORD);
  await page.click('button[type=submit]');
  await page.waitForURL('**/admin');
}

export async function openChat(page: Page) {
  await page.goto('/');
  // История подгружается при первом открытии: ждём её, чтобы счётчики сообщений были точными.
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/chat/history')),
    page.click('[data-chat-toggle]'),
  ]);
  await expect(page.locator('[data-chat-panel]')).toBeVisible();
}

/** Отправляет сообщение и ждёт ответ ассистента. Возвращает текст ответа. */
export async function say(page: Page, text: string): Promise<string> {
  const replies = page.locator('[data-msg-role="assistant"]');
  const before = await replies.count();
  await page.fill('[data-chat-input]', text);
  await page.press('[data-chat-input]', 'Enter');
  await expect(replies).toHaveCount(before + 1);
  await expect(page.locator('[data-chat-typing]')).toHaveCount(0);
  return (await replies.last().locator('p').innerText()).trim();
}

export function uniq(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

export async function noHorizontalScroll(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

/** Уникальное имя только из букв: подходит под проверку имени в заявке. */
export function uniqName(prefix = 'Тест'): string {
  const letters = (Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36)).replace(
    /\d/g,
    (d) => 'абвгдежзик'[Number(d)],
  );
  return prefix + letters;
}
