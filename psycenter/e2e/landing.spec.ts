import { expect, test } from '@playwright/test';
import { noHorizontalScroll } from './helpers';

test.describe('Лендинг', () => {
  test('первый экран называет предмет и содержит форму записи', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/ОПОРА/);
    const h1 = page.locator('h1');
    await expect(h1).toContainText('Психологический центр');
    await expect(h1).not.toContainText('*');
    const form = page.locator('#top-form');
    await expect(form).toBeVisible();
    const box = await form.boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(900);
    await expect(page.locator('meta[name="page-type"]')).toHaveAttribute('content', 'service');
  });

  test('есть все разделы и работают якоря меню', async ({ page }) => {
    await page.goto('/');
    for (const id of ['services', 'approach', 'team', 'reviews', 'faq', 'contacts']) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
    await expect(page.locator('.cards .card')).toHaveCount(6);
    await page.locator('.nav__links a', { hasText: 'Специалисты' }).click();
    await expect(page.locator('#team h2')).toBeInViewport();
    await page.locator('.nav__links a', { hasText: 'Вопросы' }).click();
    await expect(page.locator('#faq h2')).toBeInViewport();
  });

  test('шапка закреплена и одинакова при прокрутке', async ({ page }) => {
    await page.goto('/');
    const before = await page.locator('header.nav').boundingBox();
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(400);
    const after = await page.locator('header.nav').boundingBox();
    expect(after).toEqual(before);
  });

  test('FAQ открыт целиком, без аккордеона', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.faq__item dd').first()).toBeVisible();
    await expect(page.locator('.faq__item')).toHaveCount(6);
  });

  test('страница политики открывается и ведёт назад', async ({ page }) => {
    await page.goto('/');
    await page.locator('footer a', { hasText: 'Политика конфиденциальности' }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.locator('h1')).toHaveText('Политика конфиденциальности');
    await expect(page.locator('.doc__body p').first()).toBeVisible();
    await page.getByRole('link', { name: 'Вернуться на главную' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('нет горизонтальной прокрутки и ошибок в консоли', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/');
    await page.waitForTimeout(1500);
    expect(await noHorizontalScroll(page)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test('закрытые заголовки безопасности на месте', async ({ request }) => {
    const res = await request.get('/');
    expect(res.headers()['x-frame-options']).toBe('DENY');
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['x-powered-by']).toBeUndefined();
  });
});
