import { GoogleGenAI } from '@google/genai';

type Req = { method?: string; body?: unknown };
type Res = {
  status: (code: number) => Res;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
};

function parseBody(body: unknown): { topic?: string } {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as { topic?: string };
    } catch {
      return {};
    }
  }

  return (body as { topic?: string }) ?? {};
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured' });
  }

  const { topic } = parseBody(req.body);
  if (!topic?.trim()) {
    return res.status(400).json({ error: 'Topic is required' });
  }

  try {
    const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Create concise study notes for: "${topic}". Format with sections: Definition, Key Concepts, and Summary.`,
    });

    return res.status(200).json({ notes: response.text ?? '' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI request failed';
    return res.status(500).json({ error: message });
  }
}
