import { useState } from 'react';
import { api } from './api';

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const body = mode === 'login' ? { email: form.email, password: form.password } : form;
      const data = await api(`/auth/${mode}`, { method: 'POST', body });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="land">
      <div className="blob b1" />
      <div className="blob b2" />

      {/* ---------- LEFT: pitch + preview ---------- */}
      <section className="land-left">
        <div className="land-brand"><span className="logo">✓</span> TaskFlow</div>

        <span className="join-badge">🚀 Join us. It's free</span>
        <h1 className="land-title">
          Plan smarter.<br /><span className="grad">Finish faster.</span>
        </h1>
        <p className="land-sub">
          Create tasks, set deadlines, and watch your progress grow, all in one beautiful dashboard.
        </p>

        <div className="preview">
          <div className="chip chip1">✅ Task completed!</div>
          <div className="chip chip2">⏰ 2 due today</div>

          <div className="window">
            <div className="win-bar"><i /><i /><i /></div>

            <div className="win-body">
              <div className="pv-hello">
                <div className="pv-avatar">N</div>
                <div>
                  <b>Good morning 👋</b>
                  <small>Here's what's on your plate</small>
                </div>
              </div>

              <div className="pv-stats">
                <div className="pv-stat s-total"><b>12</b>Total</div>
                <div className="pv-stat s-pending"><b>4</b>Pending</div>
                <div className="pv-stat s-done"><b>7</b>Done</div>
                <div className="pv-stat s-late"><b>1</b>Overdue</div>
              </div>

              <div className="pv-task t-progress">
                <div><b>Design landing page</b><small>📅 Due tomorrow</small></div>
                <span className="tag tag-blue">in-progress</span>
              </div>
              <div className="pv-task t-pending">
                <div><b>Prepare project demo</b><small>📅 Due Friday</small></div>
                <span className="tag tag-amber">pending</span>
              </div>
              <div className="pv-task t-done">
                <div><b className="strike">Set up database</b><small>✔ Finished</small></div>
                <span className="tag tag-green">completed</span>
              </div>
            </div>
          </div>
        </div>

        <ul className="perks">
          <li>📊 Live dashboard</li>
          <li>🔍 Smart filters</li>
          <li>⚡ Fast and secure</li>
        </ul>
      </section>

      {/* ---------- RIGHT: auth card ---------- */}
      <section className="land-right">
        <div className="auth-box">
          <h2>{mode === 'login' ? 'Welcome back 👋' : 'Join TaskFlow today 🎉'}</h2>
          <p className="auth-sub">
            {mode === 'login'
              ? 'Log in to see your tasks.'
              : 'Create your free account in seconds.'}
          </p>

          <form onSubmit={submit}>
            {mode === 'register' && (
              <input name="name" placeholder="👤  Full name" value={form.name} onChange={change} required />
            )}
            <input name="email" type="email" placeholder="✉️  Email address" value={form.email}
              onChange={change} required />
            <input name="password" type="password" placeholder="🔒  Password (min 6)" value={form.password}
              onChange={change} required minLength={6} />
            {error && <p className="error">{error}</p>}
            <button type="submit" disabled={loading}>
              {loading ? 'Please wait…' : mode === 'login' ? 'Log in →' : 'Join us, it\'s free →'}
            </button>
          </form>

          <div className="divider"><span>or</span></div>

          <button type="button" className="ghost wide"
            onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }}>
            {mode === 'login' ? 'New here? Create an account' : 'Already a member? Log in'}
          </button>
        </div>
      </section>
    </div>
  );
}