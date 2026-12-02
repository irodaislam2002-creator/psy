import { expect, test } from '@playwright/test';
import { noHorizontalScroll } from './helpers';

const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 768, h: 1024 },
  { w: 390, h: 844 },
  { w: 320, h: 640 },
];

for (const { w, h } of SIZES) {
  test.describe(`Адаптив ${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('нет горизонтальной прокрутки, заголовок и форма на месте', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(1500);
      expect(await noHorizontalScroll(page)).toBeLessThanOrEqual(0);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('#top-form')).toBeAttached();
      await page.screenshot({ path: `shots/e2e-${w}-fold.png` });
      await page.screenshot({ path: `shots/e2e-${w}-full.png`, fullPage: true });
    });

    test('кнопки не ниже 44 px, поля не ниже 48 px', async ({ page }) => {
      await page.goto('/');
      const small = await page.evaluate(() => {
        const bad: string[] = [];
        document
          .querySelectorAll<HTMLElement>('.btn, .field input:not([type=checkbox]), .field select')
          .forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return;
            const min = el.matches('.btn') ? 44 : 48;
            if (r.height < min - 0.5) bad.push(`${el.className || el.tagName}: ${Math.round(r.height)}`);
          });
        return bad;
      });
      expect(small).toEqual([]);
    });

    test('кнопка чата в углу, панель целиком в окне и без выхода за край', async ({ page }) => {
      await page.goto('/');
      const fab = await page.locator('[data-chat-toggle]').boundingBox();
      expect(fab!.x + fab!.width).toBeLessThanOrEqual(w);
      expect(fab!.y + fab!.height).toBeLessThanOrEqual(h);
      await page.click('[data-chat-toggle]');
      const panel = page.locator('[data-chat-panel]');
      await expect(panel).toBeVisible();
      await page.waitForTimeout(400);
      const box = await panel.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(w);
      expect(box!.y + box!.height).toBeLessThanOrEqual(h);
      await expect(page.locator('[data-chat-input]')).toBeInViewport();
      await expect(page.locator('[data-chat-send]')).toBeInViewport();
      await page.screenshot({ path: `shots/e2e-${w}-chat.png` });
    });
  });
}

test.describe('Мобильное меню', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('открывается, ведёт по якорю и закрывается', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Меню' });
    await expect(page.locator('.nav__links')).toBeHidden();
    await toggle.click();
    await expect(page.locator('#mobile-menu')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Закрыть' })).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#mobile-menu a', { hasText: 'Услуги' }).click();
    await expect(page.locator('#mobile-menu')).toBeHidden();
    await expect(page.locator('#services h2')).toBeInViewport();
    await page.getByRole('button', { name: 'Меню' }).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-menu')).toBeHidden();
  });
});
