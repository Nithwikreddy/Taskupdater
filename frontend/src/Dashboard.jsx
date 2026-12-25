import { useEffect, useState } from 'react';
import { api } from './api';
import Avatar from './Avatar';
import Profile from './Profile';

const FILTERS = ['all', 'pending', 'in-progress', 'completed'];

const fetchDashboard = (filter) => {
  const query = filter === 'all' ? '' : `?status=${filter}`;
  return Promise.all([api(`/tasks${query}`), api('/tasks/stats')]);
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

export default function Dashboard({ user, onLogout, onUserUpdate }) {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ title: '', description: '', deadline: '', priority: 'medium' });
  const [error, setError] = useState('');
  const [showProfile, setShowProfile] = useState(false);

  const load = async () => {
    try {
      const [t, s] = await fetchDashboard(filter);
      setTasks(t);
      setStats(s);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    let current = true;
    fetchDashboard(filter).then(([t, s]) => {
      if (!current) return;
      setTasks(t);
      setStats(s);
    }).catch((err) => {
      if (current) setError(err.message);
    });
    return () => { current = false; };
  }, [filter]);

  const addTask = async (e) => {
    e.preventDefault();
    try {
      const priority = new FormData(e.currentTarget).get('priority');
      const body = { title: form.title, description: form.description, priority };
      if (form.deadline) body.deadline = form.deadline;
      const task = await api('/tasks', { method: 'POST', body });
      if (filter === 'all' || filter === 'pending')
        setTasks((currentTasks) => [task, ...currentTasks]);
      setForm({ title: '', description: '', deadline: '', priority: 'medium' });
      setStats(await api('/tasks/stats'));
    } catch (err) {
      setError(err.message);
    }
  };

  const setStatus = async (id, status) => {
    await api(`/tasks/${id}`, { method: 'PUT', body: { status } });
    load();
  };

  const setPriority = async (id, priority) => {
    try {
      const task = await api(`/tasks/${id}`, { method: 'PUT', body: { priority } });
      setTasks((currentTasks) =>
        currentTasks.map((currentTask) => currentTask._id === id ? task : currentTask)
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this task?')) return;
    await api(`/tasks/${id}`, { method: 'DELETE' });
    load();
  };

  const isOverdue = (t) =>
    t.deadline && t.status !== 'completed' && new Date(t.deadline) < new Date();

  return (
    <div className="container">
      <header className="topbar">
        <div className="brand"><span className="logo">✓</span> TaskFlow</div>
        <div className="user">
          <button className="avatar-btn" onClick={() => setShowProfile(true)} title="Edit profile">
            <Avatar src={user.avatar} name={user.name} size={40} />
            <span>{user.name}</span>
          </button>
          <button className="ghost" onClick={onLogout}>Log out</button>
        </div>
      </header>

      <div className="hero">
        <h2>{greeting()}, {user.name.split(' ')[0]} 👋</h2>
        <p>Here's what's on your plate today.</p>
      </div>

      {stats && (
        <div className="stats">
          <div className="stat total"><b>{stats.total}</b>Total</div>
          <div className="stat pending"><b>{stats.pending}</b>Pending</div>
          <div className="stat progress"><b>{stats['in-progress']}</b>In progress</div>
          <div className="stat done"><b>{stats.completed}</b>Completed</div>
          <div className="stat late"><b>{stats.overdue}</b>Overdue</div>
        </div>
      )}

      <form className="card add" onSubmit={addTask}>
        <h3>Add a new task</h3>
        <input placeholder="What needs to be done?" value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <input placeholder="Description (optional)" value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div className="row">
          <input type="date" value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          <select name="priority" aria-label="Task priority" value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
          </select>
          <button type="submit">+ Add task</button>
        </div>
      </form>

      {error && <p className="error">{error}</p>}

      <div className="filters">
        {FILTERS.map((f) => (
          <button key={f} className={filter === f ? 'pill active' : 'pill'} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {tasks.length === 0 && <p className="empty">🎉 No tasks here yet.</p>}

      {tasks.map((t) => (
        <div key={t._id} className={`card task ${t.status}`}>
          <div className="info">
            <h3>{t.title}</h3>
            {t.description && <p>{t.description}</p>}
            <small className={`priority ${t.priority || 'medium'}`}>
              {t.priority || 'medium'} priority
            </small>
            {t.deadline && (
              <small className={isOverdue(t) ? 'overdue' : ''}>
                📅 Due {t.deadline.slice(0, 10)} {isOverdue(t) && '(overdue)'}
              </small>
            )}
          </div>
          <div className="actions">
            <select aria-label={`Priority for ${t.title}`} value={t.priority || 'medium'}
              onChange={(e) => setPriority(t._id, e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <select value={t.status} onChange={(e) => setStatus(t._id, e.target.value)}>
              <option value="pending">pending</option>
              <option value="in-progress">in-progress</option>
              <option value="completed">completed</option>
            </select>
            <button className="danger-btn" onClick={() => remove(t._id)}>Delete</button>
          </div>
        </div>
      ))}

      {showProfile && (
        <Profile user={user} onClose={() => setShowProfile(false)} onSave={onUserUpdate} />
      )}
    </div>
  );
}