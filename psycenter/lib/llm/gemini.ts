import { env } from '@/lib/env';
import { LlmError, parseLlmJson, type LlmClient, type LlmInput } from './types';

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    answer: { type: 'STRING' },
    on_topic: { type: 'BOOLEAN' },
    confident: { type: 'BOOLEAN' },
    shareable: { type: 'BOOLEAN' },
    question_generalized: { type: 'STRING' },
  },
  required: ['answer', 'on_topic', 'confident', 'shareable', 'question_generalized'],
};

export function buildGeminiRequest(input: LlmInput) {
  const contents = [
    ...input.history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: input.question }] },
  ];
  return {
    systemInstruction: { parts: [{ text: input.system }] },
    contents,
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 700,
      responseMimeType: 'application/json',
      responseSchema: SCHEMA,
    },
  };
}

export function extractGeminiText(data: unknown): string {
  const parts = (data as { candidates?: { content?: { parts?: { text?: string }[] } }[] })?.candidates?.[0]
    ?.content?.parts;
  const text = parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text) throw new LlmError('Gemini не вернул текст');
  return text;
}

export function createGemini(fetchImpl: typeof fetch = fetch): LlmClient {
  return {
    name: 'gemini',
    async ask(input) {
      const key = env.geminiKey;
      if (!key) throw new LlmError('Нет GEMINI_API_KEY');
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      try {
        const res = await fetchImpl(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(buildGeminiRequest(input)),
          signal: ctrl.signal,
        });
        if (!res.ok) throw new LlmError(`Gemini ответил ${res.status}`, res.status);
        return parseLlmJson(extractGeminiText(await res.json()));
      } catch (e) {
        if (e instanceof LlmError) throw e;
        throw new LlmError(e instanceof Error ? e.message : 'Сбой запроса к Gemini');
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
