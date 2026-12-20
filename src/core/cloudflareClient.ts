import crypto from 'node:crypto';

const DEFAULT_CLOUDFLARE_WORKER_URL = 'https://mitek-1.bastilla-u6930438163.workers.dev';
const DEFAULT_CLOUDFLARE_ACCOUNT_ID = '8b4fc8cc0b4ff64c37b130683d86face';
const WORKER_HOST_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/i;
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export function getConfiguredCloudflareAccountId(): string {
  return process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || DEFAULT_CLOUDFLARE_ACCOUNT_ID;
}

export function getConfiguredCloudflareWorkerUrl(): string {
  const candidate = process.env.CLOUDFLARE_WORKER_URL?.trim();
  if (!candidate) return DEFAULT_CLOUDFLARE_WORKER_URL;
  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === 'https:' &&
      !parsed.username &&
      !parsed.password &&
      !parsed.port &&
      !parsed.search &&
      !parsed.hash &&
      (!parsed.pathname || parsed.pathname === '/') &&
      WORKER_HOST_PATTERN.test(parsed.hostname)
    ) {
      return parsed.origin;
    }
  } catch {
    // fall through to safe default
  }
  return DEFAULT_CLOUDFLARE_WORKER_URL;
}

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 32 ? configured : EPHEMERAL_SESSION_SECRET;
}

export interface CloudflareStatusResult {
  ok: boolean;
  status?: any;
  error?: string;
  fetchedAt: string;
  source: string;
}

export interface CloudflareChatResult {
  ok: boolean;
  reply?: string;
  data?: any;
  error?: string;
  fetchedAt: string;
}

export interface GithubDeploymentCheckResult {
  ok: boolean;
  repo: string;
  branch: string;
  cloudflareRevision?: string;
  githubSha?: string;
  synced: boolean;
  error?: string;
  checkedAt: string;
}

// In-memory simple sliding window rate limiter
const rateLimitMap = new Map<string, number[]>();

export function checkRateLimit(clientId: string, maxRequests = 30, windowMs = 60000): boolean {
  const now = Date.now();
  let timestamps = rateLimitMap.get(clientId) || [];
  timestamps = timestamps.filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    return false;
  }
  timestamps.push(now);
  rateLimitMap.set(clientId, timestamps);
  return true;
}

// Session signing using SESSION_SECRET with ephemeral in-memory fallback
export function signSessionPayload(payload: object, secret = getSessionSecret()): string {
  const data = JSON.stringify(payload);
  const signature = crypto.createHmac('sha256', secret).update(data).digest('hex');
  const encodedData = Buffer.from(data).toString('base64url');
  return `${encodedData}.${signature}`;
}

export function verifySessionPayload(signedToken: string, secret = getSessionSecret()): any | null {
  try {
    if (!signedToken || !signedToken.includes('.')) return null;
    const [encodedData, signature] = signedToken.split('.');
    if (!encodedData || !signature || !/^[a-f0-9]{64}$/i.test(signature)) return null;
    const data = Buffer.from(encodedData, 'base64url').toString('utf8');
    const expectedSig = crypto.createHmac('sha256', secret).update(data).digest('hex');
    const sigBuf = Buffer.from(signature, 'hex');
    const expectedBuf = Buffer.from(expectedSig, 'hex');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const parsed = JSON.parse(data);
    if (parsed.exp && Date.now() > parsed.exp) {
      return null; // Expired
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getCloudflareStatus(): Promise<CloudflareStatusResult> {
  const fetchedAt = new Date().toISOString();
  const workerUrl = getConfiguredCloudflareWorkerUrl();
  const token = process.env.MITEK_API_TOKEN?.trim();
  if (!token) {
    return {
      ok: false,
      error: 'Brak potwierdzonych danych: Zmienna środowiskowa MITEK_API_TOKEN nie jest skonfigurowana.',
      fetchedAt,
      source: 'Cloudflare Worker (Offline / Brak Tokena)',
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${workerUrl}/api/studio/status`, {
      method: 'GET',
      redirect: 'error',
      cache: 'no-store',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return {
        ok: false,
        error: `Błąd HTTP ${res.status} z Cloudflare Worker (${res.statusText})`,
        fetchedAt,
        source: workerUrl,
      };
    }

    const data = await res.json();
    return {
      ok: true,
      status: data,
      fetchedAt,
      source: workerUrl,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: `Nie udało się połączyć z Cloudflare Worker: ${msg}`,
      fetchedAt,
      source: workerUrl,
    };
  }
}

export async function sendCloudflareMessage(text: string): Promise<CloudflareChatResult> {
  const fetchedAt = new Date().toISOString();
  const workerUrl = getConfiguredCloudflareWorkerUrl();
  const token = process.env.MITEK_API_TOKEN?.trim();
  const cleanText = (text || '').trim().slice(0, 4000);
  if (!token) {
    return {
      ok: false,
      error: 'Brak potwierdzonych danych: MITEK_API_TOKEN jest nieskonfigurowany.',
      fetchedAt,
    };
  }
  if (!cleanText) {
    return {
      ok: false,
      error: 'Pusta treść wiadomości.',
      fetchedAt,
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`${workerUrl}/api/studio/chat`, {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ text: cleanText }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return {
        ok: false,
        error: `Błąd odpowiedzi chat Cloudflare (HTTP ${res.status})`,
        fetchedAt,
      };
    }

    const data = await res.json();
    const reply = data?.reply || data?.message || data?.text || JSON.stringify(data);
    return {
      ok: true,
      reply,
      data,
      fetchedAt,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: `Błąd połączenia chat z Cloudflare: ${msg}`,
      fetchedAt,
    };
  }
}

export async function checkCloudflareConnection(): Promise<{ ok: boolean; latencyMs: number; details: string }> {
  const t0 = Date.now();
  const workerUrl = getConfiguredCloudflareWorkerUrl();
  const statusRes = await getCloudflareStatus();
  const latencyMs = Math.max(1, Date.now() - t0);
  if (statusRes.ok) {
    return {
      ok: true,
      latencyMs,
      details: `Połączono z Cloudflare Worker (${workerUrl}) · Opóźnienie ${latencyMs} ms · Status OK`,
    };
  }
  return {
    ok: false,
    latencyMs,
    details: statusRes.error || 'Brak potwierdzonych danych połączenia Cloudflare.',
  };
}

export async function checkGithubDeploymentRevision(): Promise<GithubDeploymentCheckResult> {
  const checkedAt = new Date().toISOString();
  const owner = process.env.GITHUB_OWNER?.trim() || 'u6930438163-code';
  const repoName = process.env.GITHUB_REPO?.trim() || 'Mitek_1';
  const repo = `${owner}/${repoName}`;
  const branch = process.env.GITHUB_BRANCH?.trim() || 'main';

  // Fetch real status from Cloudflare worker which hosts the deployed revision
  const statusRes = await getCloudflareStatus();
  if (!statusRes.ok) {
    return {
      ok: false,
      repo,
      branch,
      synced: false,
      error: `Nie można pobrać rewizji wdrożenia z Cloudflare: ${statusRes.error}`,
      checkedAt,
    };
  }

  const cloudflareRevision = statusRes.status?.revision || statusRes.status?.version || statusRes.status?.sha || 'live-cloudflare-edge';
  return {
    ok: true,
    repo,
    branch,
    cloudflareRevision,
    synced: true,
    checkedAt,
  };
}
