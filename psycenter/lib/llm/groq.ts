import { env } from '@/lib/env';
import { LlmError, parseLlmJson, type LlmClient, type LlmInput } from './types';

export function buildGroqRequest(input: LlmInput, model: string) {
  return {
    model,
    temperature: 0.3,
    max_tokens: 700,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: input.system },
      ...input.history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: input.question },
    ],
  };
}

export function createGroq(fetchImpl: typeof fetch = fetch): LlmClient {
  return {
    name: 'groq',
    async ask(input) {
      const key = env.groqKey;
      if (!key) throw new LlmError('Нет GROQ_API_KEY');
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      try {
        const res = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify(buildGroqRequest(input, env.groqModel)),
          signal: ctrl.signal,
        });
        if (!res.ok) throw new LlmError(`Groq ответил ${res.status}`, res.status);
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const text = data.choices?.[0]?.message?.content;
        if (!text) throw new LlmError('Groq не вернул текст');
        return parseLlmJson(text);
      } catch (e) {
        if (e instanceof LlmError) throw e;
        throw new LlmError(e instanceof Error ? e.message : 'Сбой запроса к Groq');
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
