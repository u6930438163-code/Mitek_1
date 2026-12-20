// Session token stays strictly in JS memory (never written to localStorage/sessionStorage).
let sessionToken: string | null = null;

export function setSessionToken(token: string | null): void {
  sessionToken = token;
}

export function getSessionToken(): string | null {
  return sessionToken;
}

export async function getAuthMode(): Promise<'env' | 'claimed' | 'setup-required'> {
  try {
    const res = await fetch('/api/auth/mode', { cache: 'no-store' });
    const data = (await res.json()) as { mode?: 'env' | 'claimed' | 'setup-required' };
    return data.mode ?? 'env';
  } catch {
    return 'env';
  }
}

export async function setupInitialAdmin(
  password: string
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
  if (res.ok && data.ok && data.token) {
    sessionToken = data.token;
    return { ok: true, token: data.token };
  }
  return { ok: false, error: data.error || 'Nie udało się skonfigurować hasła administratora.' };
}

export async function loginWithToken(
  token: string
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const res = await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ token, label: 'Mateusz Mitek' }),
  });
  const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
  if (res.ok && data.ok && data.token) {
    sessionToken = data.token;
    return { ok: true, token: data.token };
  }
  return { ok: false, error: data.error || 'Nieprawidłowy token lub hasło administratora.' };
}

export async function logoutSession(): Promise<void> {
  const current = sessionToken;
  sessionToken = null;
  if (!current) return;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${current}` },
    });
  } catch {
    // ignore logout network error
  }
}

export async function apiFetch<T = unknown>(
  url: string,
  init?: RequestInit
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const headers = new Headers(init?.headers);
  if (sessionToken) {
    headers.set('Authorization', `Bearer ${sessionToken}`);
  }
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  try {
    const res = await fetch(url, {
      ...init,
      headers,
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (res.status === 401) {
      sessionToken = null;
      window.dispatchEvent(new Event('mitek:auth-required'));
      return { ok: false, status: 401, error: 'Sesja wygasła. Zaloguj się ponownie.' };
    }
    const data = (await res.json()) as T & { ok?: boolean; error?: string };
    if (!res.ok) {
      return { ok: false, status: res.status, error: data?.error || `Błąd serwera (${res.status}).` };
    }
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Błąd połączenia z serwerem.',
    };
  }
}

export function buildWsConnection(): { url: string; protocols: string[] } {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return {
    url: `${protocol}//${window.location.host}/ws`,
    protocols: sessionToken ? ['mitek-auth', `token.${sessionToken}`] : [],
  };
}
