import { z } from 'zod';
import { isAdmin } from '@/lib/auth';
import { fail, sameOrigin } from '@/lib/request';

/** Проверка для каждого админского маршрута (вторая линия защиты после proxy.ts). Вернёт ответ-ошибку или null. */
export async function guard(req: Request, mutating: boolean) {
  if (!(await isAdmin())) return fail(401, 'Нужен вход в админку');
  if (mutating && !sameOrigin(req)) return fail(403, 'Запрос отклонён');
  return null;
}

export async function parseId(
  ctx: { params: Promise<Record<string, string>> },
  name = 'id',
): Promise<number | null> {
  const n = Number((await ctx.params)[name]);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export const qaInput = z.object({
  question: z
    .string()
    .trim()
    .min(3, 'Вопрос не короче 3 символов')
    .max(200, 'Вопрос не длиннее 200 символов'),
  answer: z.string().trim().min(1, 'Напишите ответ').max(1500, 'Ответ не длиннее 1500 символов'),
  keywords: z.string().trim().max(300, 'Ключевые слова не длиннее 300 символов').default(''),
});

export const messageInput = z.object({ content: z.string().trim().min(1, 'Напишите текст').max(1500) });
