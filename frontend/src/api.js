const API_ORIGIN = import.meta.env.VITE_API_URL
  || (import.meta.env.DEV ? 'http://localhost:5000' : '');
const BASE = `${API_ORIGIN}/api`;

export async function api(path, options = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(BASE + path, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));

  // Expired or invalid token: send the user back to login
  if (res.status === 401 && token) {
    localStorage.removeItem('token');
    window.location.reload();
  }
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}