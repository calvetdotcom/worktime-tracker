const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('worktime-token');
}

function setToken(token: string | null) {
  if (token) {
    localStorage.setItem('worktime-token', token);
  } else {
    localStorage.removeItem('worktime-token');
  }
}

async function request(method: string, path: string, body?: unknown) {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  getToken,
  setToken,

  // Auth
  login(name: string, password: string) {
    return request('POST', '/users/login', { name, password });
  },
  setPassword(name: string, password: string) {
    return request('POST', '/users/set-password', { name, password });
  },
  getMe() {
    return request('GET', '/users/me');
  },

  // Users (admin)
  getUsers() {
    return request('GET', '/users');
  },
  resetPassword(name: string) {
    return request('POST', `/users/${encodeURIComponent(name)}/reset-password`);
  },

  // Records
  getRecords(params?: { date?: string; engineer?: string; start?: string; end?: string }) {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : '';
    return request('GET', `/records${query}`);
  },
  createRecord(record: {
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    engineer?: string;
    level1: string;
    level2: string;
    level3: string;
    note: string;
  }) {
    return request('POST', '/records', record);
  },
  deleteRecord(id: string) {
    return request('DELETE', `/records/${id}`);
  },
};
