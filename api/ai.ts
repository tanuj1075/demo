import { GoogleGenAI } from '@google/genai';

type Req = { method?: string; body?: unknown };
type Res = {
  status: (code: number) => Res;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
};

type AiMode = 'summary' | 'quiz' | 'flashcards' | 'study-plan';

type AiBody = {
  type?: AiMode;
  text?: string;
  topic?: string;
  days?: number;
};

function parseBody(body: unknown): AiBody {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as AiBody;
    } catch {
      return {};
    }
  }

  return (body as AiBody) ?? {};
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured' });
  }

  const { type, text, topic, days } = parseBody(req.body);
  const prompts: Record<AiMode, string> = {
    summary: `Summarize these study notes concisely. Use markdown for formatting:\n\n${text ?? ''}`,
    quiz: `Create 5 multiple choice questions from the following text.\nFormat output in markdown with options A-D and the correct answer after each question.\n\nText:\n${text ?? ''}`,
    flashcards: `Create 10 flashcards from the following text.\nFormat each flashcard as:\nQ: [Question]\nA: [Answer]\n---\n\nText:\n${text ?? ''}`,
    'study-plan': `Create a detailed ${days ?? 7}-day study plan for the topic: "${topic ?? ''}". Use markdown.`,
  };

  if (!type || !(type in prompts)) {
    return res.status(400).json({ error: 'Invalid AI request type' });
  }

  if ((type === 'study-plan' && !topic) || (type !== 'study-plan' && !text)) {
    return res.status(400).json({ error: 'Missing required payload' });
  }

  try {
    const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompts[type],
    });

    return res.status(200).json({ text: response.text ?? '' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI request failed';
    return res.status(500).json({ error: message });
  }
}
