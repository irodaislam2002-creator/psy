import { env } from '@/lib/env';
import { createGemini } from './gemini';
import { createGroq } from './groq';
import { createMock } from './mock';
import type { LlmAnswer, LlmClient, LlmInput } from './types';

/** Цепочка провайдеров: выбранный в LLM_PROVIDER, затем запасной, если у него есть ключ. */
export function llmChain(): LlmClient[] {
  const p = env.llmProvider;
  if (p === 'mock') return [createMock()];
  const gemini = env.geminiKey ? [createGemini()] : [];
  const groq = env.groqKey ? [createGroq()] : [];
  return p === 'groq' ? [...groq, ...gemini] : [...gemini, ...groq];
}

export function llmAvailable(): boolean {
  return llmChain().length > 0;
}

export async function askLlm(input: LlmInput): Promise<{ answer: LlmAnswer; provider: string } | null> {
  for (const client of llmChain()) {
    try {
      return { answer: await client.ask(input), provider: client.name };
    } catch (e) {
      console.error(`LLM ${client.name} недоступна:`, e instanceof Error ? e.message : e);
    }
  }
  return null;
}
