import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { addDoc, collection, getDocs, orderBy, query, serverTimestamp, where } from 'firebase/firestore';
import { auth, db } from './firebase';

type Page = 'login' | 'dashboard' | 'history';

type SavedNote = {
  id: string;
  title: string;
  content: string;
  createdAt?: { seconds: number };
};

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<Page>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [topic, setTopic] = useState('');
  const [generatedNotes, setGeneratedNotes] = useState('');
  const [history, setHistory] = useState<SavedNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setPage(nextUser ? 'dashboard' : 'login');
    });

    return () => unsub();
  }, []);

  const firstName = useMemo(() => {
    if (!user?.displayName) return user?.email ?? 'Student';
    return user.displayName.split(' ')[0];
  }, [user]);

  const handleEmailLogin = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      try {
        await createUserWithEmailAndPassword(auth, email, password);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google login failed');
    } finally {
      setLoading(false);
    }
  };

  const generateNotes = async (event: FormEvent) => {
    event.preventDefault();
    if (!topic.trim()) return;

    setError('');
    setGeneratedNotes('');
    setLoading(true);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim() }),
      });

      const data = (await response.json()) as { notes?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? 'Generation failed');

      setGeneratedNotes(data.notes ?? 'No notes generated.');

      if (user) {
        await addDoc(collection(db, 'studyNotes'), {
          uid: user.uid,
          title: topic.trim(),
          content: data.notes ?? '',
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    if (!user) return;
    setError('');
    setLoading(true);

    try {
      const notesQuery = query(
        collection(db, 'studyNotes'),
        where('uid', '==', user.uid),
        orderBy('createdAt', 'desc'),
      );
      const snapshot = await getDocs(notesQuery);

      const items: SavedNote[] = snapshot.docs.map((doc) => {
        const data = doc.data() as Omit<SavedNote, 'id'>;
        return {
          id: doc.id,
          title: data.title,
          content: data.content,
          createdAt: data.createdAt,
        };
      });

      setHistory(items);
      setPage('history');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <main className="layout">
        <section className="panel auth-panel">
          <h1>StudyFlow AI</h1>
          <p>Login to generate and save AI study notes.</p>

          <form className="form" onSubmit={handleEmailLogin}>
            <label>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <button type="submit" disabled={loading}>
              {loading ? 'Processing...' : 'Login / Sign up'}
            </button>
          </form>

          <button onClick={handleGoogleLogin} disabled={loading} className="secondary">
            Continue with Google
          </button>
          {error && <p className="error">{error}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="layout">
      <section className="panel">
        <header className="topbar">
          <div>
            <h1>Welcome, {firstName}</h1>
            <p>Full MVP: auth, generate notes, save, and history.</p>
          </div>
          <div className="actions">
            <button className="secondary" onClick={() => setPage('dashboard')}>
              Dashboard
            </button>
            <button className="secondary" onClick={loadHistory}>
              Notes History
            </button>
            <button onClick={() => signOut(auth)}>Logout</button>
          </div>
        </header>

        {page === 'dashboard' && (
          <>
            <form className="form" onSubmit={generateNotes}>
              <label>
                Study Topic
                <input
                  placeholder="e.g. Operating Systems Scheduling"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  required
                />
              </label>
              <button type="submit" disabled={loading}>
                {loading ? 'Generating...' : 'Generate Notes'}
              </button>
            </form>

            <article className="output">
              <h2>AI Response</h2>
              <pre>{generatedNotes || 'Your generated notes will appear here.'}</pre>
            </article>
          </>
        )}

        {page === 'history' && (
          <section className="output">
            <h2>My Notes</h2>
            {history.length === 0 && <p>No saved notes yet.</p>}
            <ul className="history-list">
              {history.map((note) => (
                <li key={note.id}>
                  <h3>{note.title}</h3>
                  <small>
                    {note.createdAt
                      ? new Date(note.createdAt.seconds * 1000).toLocaleString()
                      : 'Pending timestamp'}
                  </small>
                  <pre>{note.content}</pre>
                </li>
              ))}
            </ul>
          </section>
        )}

        {error && <p className="error">{error}</p>}
      </section>
    </main>
  );
}
