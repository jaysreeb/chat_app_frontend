import { useState } from 'react';
import type { FormEvent } from 'react';
import type { User } from '../types';

type AuthFormProps = {
  apiUrl: string;
  onSuccess: (token: string, user?: User) => Promise<void>;
};

export function AuthForm({ apiUrl, onSuccess }: AuthFormProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      const path = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login' ? { email, password } : { email, username, password };

      const res = await fetch(`${apiUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || body.message || 'Request failed');

      if (mode === 'register') {
        setMode('login');
        setPassword('');
        setNotice('Account created. Sign in to continue.');
        return;
      }

      if (!body.accessToken) throw new Error('Login response did not include accessToken');

      const loggedInUser = body.user
        ? { id: body.user.id, email: body.user.email, username: body.user.username || username }
        : undefined;

      await onSuccess(body.accessToken, loggedInUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <div className="mark">m</div>
        <p className="eyebrow">PRIVATE MESSAGING</p>
        <h1>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1>
        <p className="sub">A quiet space for your conversations.</p>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'register' && (
            <label>
              Username
              <input required value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" />
            </label>
          )}
          <label>
            Email
            <input required type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>

          {error && <p className="error">{error}</p>}
          {notice && <p className="notice">{notice}</p>}

          <button className="primary" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <button
          type="button"
          className="switch"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
            setNotice('');
          }}
        >
          {mode === 'login' ? 'New here? Create an account' : 'Already registered? Sign in'}
        </button>
      </section>
    </main>
  );
}
