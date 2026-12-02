/** Чтение переменных окружения. Значения читаются лениво, чтобы тесты могли их менять. */
export type LlmProvider = 'gemini' | 'groq' | 'mock';

export const env = {
  get databaseUrl(): string {
    return process.env.DATABASE_URL?.trim() ?? '';
  },
  get pgliteDir(): string {
    return process.env.PGLITE_DIR?.trim() || '.data/pglite';
  },
  get adminPassword(): string {
    return process.env.ADMIN_PASSWORD ?? '';
  },
  get sessionSecret(): string {
    return process.env.SESSION_SECRET ?? '';
  },
  get llmProvider(): LlmProvider {
    const v = (process.env.LLM_PROVIDER ?? 'gemini').toLowerCase();
    return v === 'groq' || v === 'mock' ? v : 'gemini';
  },
  get geminiKey(): string {
    return process.env.GEMINI_API_KEY?.trim() ?? '';
  },
  get geminiModel(): string {
    return process.env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite';
  },
  get groqKey(): string {
    return process.env.GROQ_API_KEY?.trim() ?? '';
  },
  get groqModel(): string {
    return process.env.GROQ_MODEL?.trim() || 'llama-3.1-8b-instant';
  },
  get siteUrl(): string {
    return process.env.SITE_URL?.trim() || 'http://localhost:3000';
  },
};
