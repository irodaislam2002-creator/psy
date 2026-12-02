import type { LlmClient } from './types';

/** Детерминированная «модель» для тестов и локальной разработки без ключей. */
export function createMock(): LlmClient {
  return {
    name: 'mock',
    async ask({ question }) {
      const q = question.toLowerCase();
      if (/погод|футбол|биткоин|курс валют|анекдот|рецепт борща/.test(q)) {
        return {
          answer: 'Я помогаю только с вопросами о центре «ОПОРА» и психологической помощи.',
          onTopic: false,
          confident: true,
          shareable: false,
          questionGeneralized: '',
        };
      }
      if (/не знаю ответ|секретн/.test(q)) {
        return {
          answer: 'Точно не знаю. Позвоните нам, и администратор ответит.',
          onTopic: true,
          confident: false,
          shareable: false,
          questionGeneralized: '',
        };
      }
      const personal = /\bмой муж\b|\bмоя жена\b|меня зовут|\bмой сын\b/.test(q);
      const clean = question.trim().replace(/\s+/g, ' ');
      return {
        answer: `Тестовый ответ ассистента: по вопросу «${clean.slice(0, 80)}» администратор центра расскажет подробнее при записи.`,
        onTopic: true,
        confident: true,
        shareable: !personal,
        questionGeneralized: clean.endsWith('?') ? clean : `${clean}?`,
      };
    },
  };
}
