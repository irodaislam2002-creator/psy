export interface LlmHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmInput {
  question: string;
  history: LlmHistoryItem[];
  system: string;
}

export interface LlmAnswer {
  answer: string;
  onTopic: boolean;
  confident: boolean;
  shareable: boolean;
  questionGeneralized: string;
}

export interface LlmClient {
  name: string;
  ask(input: LlmInput): Promise<LlmAnswer>;
}

export class LlmError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = 'LlmError';
  }
}

/** Разбирает JSON из ответа модели. Терпит ```json-ограды и лишний текст вокруг объекта. */
export function parseLlmJson(raw: string): LlmAnswer {
  let text = raw.trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new LlmError('Модель вернула не JSON');
  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    throw new LlmError('Не удалось разобрать JSON модели');
  }
  const answer = typeof obj.answer === 'string' ? obj.answer.trim() : '';
  if (!answer) throw new LlmError('Пустой ответ модели');
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  return {
    answer: answer.slice(0, 1500),
    onTopic: bool(obj.on_topic, true),
    confident: bool(obj.confident, false),
    shareable: bool(obj.shareable, false),
    questionGeneralized: typeof obj.question_generalized === 'string' ? obj.question_generalized.trim() : '',
  };
}
