import { z } from 'zod';

export const MAX_MESSAGE = 600;

/** Количество цифр в номере: от 9 до 15. */
export function phoneDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function isValidPhone(raw: string): boolean {
  const d = phoneDigits(raw);
  return d.length >= 9 && d.length <= 15 && /^[+\d\s()\-.]+$/.test(raw.trim());
}

export function cleanPhone(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function isValidName(raw: string): boolean {
  const n = raw.trim();
  return n.length >= 2 && n.length <= 60 && !/\d/.test(n) && /^[\p{L}\s'’.\-]+$/u.test(n);
}

export const bookingInput = z.object({
  name: z
    .string()
    .trim()
    .refine(isValidName, 'Напишите имя буквами, от 2 до 60 символов'),
  phone: z.string().trim().refine(isValidPhone, 'Укажите номер из 9–15 цифр, например +998 90 123 45 67'),
  service: z.string().trim().min(1, 'Выберите направление').max(80),
  comment: z.string().trim().max(500).optional().default(''),
  consent: z.literal(true, { error: 'Нужно согласие с политикой конфиденциальности' }),
});

export type BookingInput = z.infer<typeof bookingInput>;

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
