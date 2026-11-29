import { useState } from 'react';
import Auth from './Auth';
import Dashboard from './Dashboard';

const readUser = () => {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
};

export default function App() {
  const [user, setUser] = useState(readUser);

  const updateUser = (u) => {
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (!user || !localStorage.getItem('token')) return <Auth onLogin={setUser} />;
  return <Dashboard user={user} onLogout={logout} onUserUpdate={updateUser} />;
}