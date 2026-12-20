import type { Express } from 'express';

const DEFAULT_WORKER_URL = 'https://mitek-1.bastilla-u6930438163.workers.dev';
const DEFAULT_ACCOUNT_ID = '8b4fc8cc0b4ff64c37b130683d86face';
const DEFAULT_GITHUB_OWNER = 'u6930438163-code';
const DEFAULT_GITHUB_REPO = 'Mitek_1';
const DEFAULT_GITHUB_BRANCH = 'main';
const WORKER_HOST_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/i;
const TOKEN_PATTERN = /^[\x21-\x7e]{32,256}$/;

type Packet = { source: string; text: string; at: string };
type Status = { worker: Packet; github: Packet };

export type CloudflarePublicConfig = {
  accountId: string;
  workerUrl: string;
  githubOwner: string;
  githubRepo: string;
  githubBranch: string;
  tokenConfigured: boolean;
};

export function resolveCloudflareWorkerUrl(raw = process.env.CLOUDFLARE_WORKER_URL): string {
  const candidate = raw?.trim();
  if (!candidate) return DEFAULT_WORKER_URL;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw Error('CONFIG');
  }
  if (
    parsed.protocol !== 'https:' ||
    parsed.username ||
    parsed.password ||
    parsed.port ||
    parsed.search ||
    parsed.hash ||
    (parsed.pathname && parsed.pathname !== '/') ||
    !WORKER_HOST_PATTERN.test(parsed.hostname)
  ) {
    throw Error('CONFIG');
  }
  return parsed.origin;
}

export function getCloudflarePublicConfig(): CloudflarePublicConfig {
  let workerUrl = DEFAULT_WORKER_URL;
  try {
    workerUrl = resolveCloudflareWorkerUrl();
  } catch {
    workerUrl = DEFAULT_WORKER_URL;
  }
  const token = process.env.MITEK_API_TOKEN?.trim() || '';
  return {
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || DEFAULT_ACCOUNT_ID,
    workerUrl,
    githubOwner: process.env.GITHUB_OWNER?.trim() || DEFAULT_GITHUB_OWNER,
    githubRepo: process.env.GITHUB_REPO?.trim() || DEFAULT_GITHUB_REPO,
    githubBranch: process.env.GITHUB_BRANCH?.trim() || DEFAULT_GITHUB_BRANCH,
    tokenConfigured: TOKEN_PATTERN.test(token),
  };
}

function packet(value: unknown): Packet {
  if (!value || typeof value !== 'object') throw Error('Invalid response');
  const { source, text, at } = value as Packet;
  if (
    typeof source !== 'string' ||
    !source ||
    source.length > 150 ||
    typeof text !== 'string' ||
    !text ||
    text.length > 32000 ||
    typeof at !== 'string' ||
    !Number.isFinite(Date.parse(at))
  ) {
    throw Error('Invalid packet');
  }
  return { source, text, at };
}

async function remote(input?: string) {
  const token = process.env.MITEK_API_TOKEN?.trim();
  if (!token || !TOKEN_PATTERN.test(token)) throw Error('CONFIG');
  const baseUrl = resolveCloudflareWorkerUrl();
  const chat = input !== undefined;
  const response = await fetch(`${baseUrl}/api/studio/${chat ? 'chat' : 'status'}`, {
    method: chat ? 'POST' : 'GET',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: chat ? JSON.stringify({ text: input }) : undefined,
  });
  if (!response.ok) throw Error('HTTP ' + response.status);
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error('Invalid response');
  const body = (await response.json()) as { worker?: unknown; github?: unknown; reply?: unknown };
  return body;
}

export async function cloudflare_get_status(): Promise<Status> {
  const data = await remote();
  return { worker: packet(data.worker), github: packet(data.github) };
}
export async function cloudflare_send_message(text: string) {
  if (typeof text !== 'string' || !text.trim() || text.length > 4000) throw Error('INPUT');
  return packet((await remote(text.trim())).reply);
}
export async function cloudflare_check_connection() {
  return (await cloudflare_get_status()).worker;
}
export async function github_check_deployment_revision() {
  return (await cloudflare_get_status()).github;
}

// Mount only after the existing operator session and request replay middleware.
export function mountCloudflare(app: Express, allowed: () => boolean) {
  app.get('/api/cloudflare/config', (_req, res) => {
    res.set('Cache-Control', 'private, no-store');
    res.json(getCloudflarePublicConfig());
  });

  for (const name of ['status', 'chat', 'connection', 'revision'] as const) {
    const method = name === 'chat' ? 'post' : 'get';
    app[method]('/api/cloudflare/' + name, async (req, res) => {
      res.set('Cache-Control', 'private, no-store');
      if (!allowed()) {
        res.status(403).json({ error: 'Połączenia zewnętrzne zablokowane.' });
        return;
      }
      try {
        if (name === 'chat') res.json({ reply: await cloudflare_send_message(req.body?.text) });
        else if (name === 'connection') res.json({ worker: await cloudflare_check_connection() });
        else if (name === 'revision') res.json({ github: await github_check_deployment_revision() });
        else res.json(await cloudflare_get_status());
      } catch (error) {
        const code = error instanceof Error ? error.message : '';
        const message =
          code === 'CONFIG'
            ? 'Ustaw sekret MITEK_API_TOKEN (min. 32 znaki) w ustawieniach Secrets / Environment variables.'
            : code === 'INPUT'
              ? 'Wpisz od 1 do 4000 znaków.'
              : code === 'HTTP 401'
                ? 'Worker odrzucił token MITEK_API_TOKEN.'
                : code === 'HTTP 403'
                  ? 'Operacja niedostępna dla tego połączenia.'
                  : code === 'HTTP 429'
                    ? 'Limit żądań. Spróbuj ponownie za minutę.'
                    : 'Brak potwierdzonej odpowiedzi z Cloudflare.';
        res.status(code === 'INPUT' ? 400 : code === 'HTTP 429' ? 429 : code === 'CONFIG' ? 503 : 502).json({ error: message });
      }
    });
  }
}
