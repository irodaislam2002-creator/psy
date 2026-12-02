import { expect, test } from '@playwright/test';
import { adminLogin, uniq, uniqName } from './helpers';

test.describe('Форма записи', () => {
  test('пустая форма показывает ошибки под полями и ничего не отправляет', async ({ page }) => {
    let posted = false;
    page.on('request', (r) => r.url().endsWith('/api/bookings') && (posted = true));
    await page.goto('/');
    const form = page.locator('[data-booking-form="hero"]');
    await form.getByRole('button', { name: 'Записаться на консультацию' }).click();
    await expect(form.locator('.field__error')).toHaveCount(4);
    await expect(form.locator('[name="name"]')).toBeFocused();
    await expect(form.locator('[name="name"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(form.locator('[data-form-status]')).toContainText('Исправьте 4 поля');
    await expect(form.locator('[data-sent]')).toHaveCount(0);
    expect(posted).toBe(false);
  });

  test('неверный телефон отклоняется, верная заявка принимается и видна в админке', async ({ page }) => {
    const okName = uniqName();
    await page.goto('/');
    const form = page.locator('[data-booking-form="hero"]');
    await form.locator('[name="name"]').fill('Анна');
    await form.locator('[name="phone"]').fill('12345');
    await form.locator('[name="service"]').selectOption({ index: 1 });
    await form.locator('[name="consent"]').check();
    await form.getByRole('button', { name: 'Записаться на консультацию' }).click();
    await expect(form.locator('.field__error')).toContainText('9–15 цифр');

    await form.locator('[name="name"]').fill(okName);
    await form.locator('[name="phone"]').fill('+998 90 123 45 67');
    await form.getByRole('button', { name: 'Записаться на консультацию' }).click();
    await expect(form.locator('[data-form-status][data-sent]')).toContainText('Заявка принята');
    await expect(form.locator('[name="name"]')).toHaveValue('');

    await adminLogin(page);
    await page.goto('/admin/bookings');
    const row = page.locator('tr[data-booking-id]', { hasText: okName }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('+998 90 123 45 67');
    await expect(row).toContainText('Форма');
  });

  test('вторая форма в контактах отправляет комментарий', async ({ page }) => {
    await page.goto('/');
    const comment = uniq('Комментарий');
    const form = page.locator('[data-booking-form="contacts"]');
    await form.scrollIntoViewIfNeeded();
    await form.locator('[name="name"]').fill('Дилноза');
    await form.locator('[name="phone"]').fill('+998 71 200 30 40');
    await form.locator('[name="service"]').selectOption('Не знаю, нужна помощь в выборе');
    await form.locator('[name="comment"]').fill(comment);
    await form.locator('[name="consent"]').check();
    await form.getByRole('button', { name: 'Записаться на консультацию' }).click();
    await expect(form.locator('[data-sent]')).toContainText('Заявка принята');
    await adminLogin(page);
    await page.goto('/admin/bookings');
    await expect(page.locator('tr[data-booking-id]', { hasText: comment })).toBeVisible();
  });

  test('API отклоняет заявку без согласия', async ({ request }) => {
    const res = await request.post('/api/bookings', {
      data: { name: 'Анна', phone: '+998901234567', service: 'Индивидуальная терапия', consent: false },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.fields.consent).toBeTruthy();
  });

  test('API отклоняет чужой Origin', async ({ request }) => {
    const res = await request.post('/api/bookings', {
      headers: { Origin: 'https://evil.example' },
      data: { name: 'Анна', phone: '+998901234567', service: 'Индивидуальная терапия', consent: true },
    });
    expect(res.status()).toBe(403);
  });
});
