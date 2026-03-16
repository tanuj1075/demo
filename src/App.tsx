import { FormEvent, useState } from 'react';

type AiMode = 'summary' | 'quiz' | 'flashcards' | 'study-plan';

export function App() {
  const [notes, setNotes] = useState('Paste your study notes here...');
  const [topic, setTopic] = useState('');
  const [days, setDays] = useState(7);
  const [mode, setMode] = useState<AiMode>('summary');
  const [result, setResult] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  const onGenerate = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('loading');
    setResult('');

    try {
      const payload =
        mode === 'study-plan'
          ? { type: mode, topic, days }
          : { type: mode, text: notes };

      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { text?: string; error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? 'Request failed');
      }

      setResult(data.text ?? 'No output returned.');
      setStatus('idle');
    } catch (error) {
      setResult(error instanceof Error ? error.message : 'Unexpected error');
      setStatus('error');
    }
  };

  return (
    <main className="app">
      <section className="card">
        <h1>StudyFlow AI</h1>
        <p>Create summaries, quizzes, flashcards, and study plans from your notes.</p>

        <form onSubmit={onGenerate} className="form">
          <label>
            AI Mode
            <select value={mode} onChange={(e) => setMode(e.target.value as AiMode)}>
              <option value="summary">Summary</option>
              <option value="quiz">Quiz</option>
              <option value="flashcards">Flashcards</option>
              <option value="study-plan">Study plan</option>
            </select>
          </label>

          {mode === 'study-plan' ? (
            <>
              <label>
                Topic
                <input value={topic} onChange={(e) => setTopic(e.target.value)} required />
              </label>
              <label>
                Days
                <input
                  value={days}
                  type="number"
                  min={1}
                  max={60}
                  onChange={(e) => setDays(Number(e.target.value))}
                  required
                />
              </label>
            </>
          ) : (
            <label>
              Notes
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={10} required />
            </label>
          )}

          <button type="submit" disabled={status === 'loading'}>
            {status === 'loading' ? 'Generating...' : 'Generate'}
          </button>
        </form>

        <article className="output">
          <h2>Output</h2>
          <pre>{result || 'Your generated response will appear here.'}</pre>
        </article>
      </section>
    </main>
  );
}
