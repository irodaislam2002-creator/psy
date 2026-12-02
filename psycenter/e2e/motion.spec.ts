import { expect, test } from '@playwright/test';

test.describe('Анимации', () => {
  test('герой входит один раз, сцена «Подход» прорисовывается со скроллом', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/js-motion/);
    await expect(page.locator('[data-hero-form]')).toHaveCSS('opacity', '1', { timeout: 6000 });
    await expect(page.locator('.split-line').first()).toBeAttached();
    await expect(page.locator('[data-hero-title]')).toBeVisible();

    const fillAt = () =>
      page.evaluate(
        () => new DOMMatrix(getComputedStyle(document.querySelector('[data-path-fill]')!).transform).a,
      );
    expect(await fillAt()).toBeLessThan(0.2);
    await page.locator('#approach').scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(1500);
    expect(await fillAt()).toBeGreaterThan(0.3);
    expect(await page.locator('.step.is-active').count()).toBeGreaterThanOrEqual(2);
  });

  test('карточка услуги поднимается при наведении', async ({ page }) => {
    await page.goto('/');
    const card = page.locator('.cards .card').first();
    await card.scrollIntoViewIfNeeded();
    const y0 = (await card.boundingBox())!.y;
    await card.hover();
    await page.waitForTimeout(500);
    const y1 = (await card.boundingBox())!.y;
    expect(y1).toBeLessThan(y0);
  });

  test('кнопка запускает видимое изменение при наведении', async ({ page }) => {
    await page.goto('/');
    const btn = page.locator('.hero .btn--secondary');
    const before = await btn.evaluate((el) => getComputedStyle(el).backgroundColor);
    await btn.hover();
    await page.waitForTimeout(400);
    const after = await btn.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(after).not.toBe(before);
  });
});

test.describe('Без анимаций (prefers-reduced-motion)', () => {
  test.use({ reducedMotion: 'reduce' });

  test('всё видно сразу, сцены в конечном состоянии, скрытых состояний нет', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/js-motion/);
    await expect(page.locator('[data-hero-title]')).toBeVisible();
    await expect(page.locator('[data-hero-form]')).toHaveCSS('opacity', '1');
    await expect(page.locator('.split-line')).toHaveCount(0);
    const fill = await page.evaluate(
      () => new DOMMatrix(getComputedStyle(document.querySelector('[data-path-fill]')!).transform).a,
    );
    expect(fill).toBe(1);
    await page.waitForTimeout(800);
    expect(
      await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length),
    ).toBeLessThanOrEqual(1);
  });
});
