import app from './index.ts';
import { runVmCycles, vmResponder } from '../src/core/mitekVm.ts';
import { VM_STATUS_KEY } from '../src/core/cloudflareEdgeRuntime.ts';
import { protect } from './protect.mjs';
import { ask } from './github.mjs';
import { NAMES } from '../src/core/mitekChannels.ts';
import { studio } from './live.mjs';

const guarded = protect(app);

// Run at most once per isolate on first visit. Only non-sensitive results go to private KV.
let checked = false;
async function verifyDeployment(env) {
  const sha = env.DEPLOY_SHA;
  const kv = env.SHADOW_STATE_KV;
  if (!kv || !/^[0-9a-f]{40}$/.test(sha)) return;
  const key = 'deploy-check-' + sha;
  if (await kv.get(key)) return;
  const report = {
    sha,
    at: new Date().toISOString(),
    status: null,
    chat: null,
    github: null,
    matching: null,
    pushPermission: null,
  };
  const headers = { Authorization: 'Bearer ' + env.MITEK_API_TOKEN, 'Content-Type': 'application/json' };
  const base = 'https://mitek-1.bastilla-u6930438163.workers.dev/api/studio/';
  try {
    const status = await studio(new Request(base + 'status', { headers }), env);
    report.status = status.status;
    const result = await status.json();
    const head = result.github?.text?.match(/main: ([a-f0-9]{40})/)?.[1];
    if (head) report.matching = head === sha;
    const chat = await studio(
      new Request(base + 'chat', { method: 'POST', headers, body: JSON.stringify({ text: '/status' }) }),
      env,
    );
    const response = await chat.json();
    report.chat = chat.ok && response.reply?.text?.includes(sha) === true;
  } catch {
    report.studioError = true;
  }
  if (env.GITHUB_TOKEN)
    try {
      const repo = await fetch('https://api.github.com/repos/u6930438163-code/Mitek_1', {
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
        headers: {
          'User-Agent': 'Mitek-1-deployment-check',
          Authorization: 'Bearer ' + env.GITHUB_TOKEN,
          Accept: 'application/vnd.github+json',
        },
      });
      report.github = repo.status;
      if (repo.ok) {
        const data = await repo.json();
        if (data.id === 1503904138 && typeof data.permissions?.push === 'boolean')
          report.pushPermission = data.permissions.push;
      }
    } catch (e) {
      report.githubError = ['TypeError', 'TimeoutError', 'AbortError'].includes(e?.name)
        ? e.name
        : 'request failed';
    }
  await kv.put(key, JSON.stringify(report), { expirationTtl: 86400 });
}

// One read-only review per release and agent. Never pass operator history,
// configuration values or repository content to background inference.
async function reviewDeployment(agent, env, kv) {
  if (!env.AI || !/^[0-9a-f]{40}$/.test(env.DEPLOY_SHA)) return;
  const key = 'mitek:review:v1:' + agent.agent;
  const previous = await kv.get(key, 'json');
  const sha = env.DEPLOY_SHA;
  let review = previous;
  if (previous?.sha !== sha) {
    review = { sha, at: agent.checkedAt };
    // Reserve this release even if inference fails, to avoid repeated billing.
    await kv.put(key, JSON.stringify(review));
    const instructions =
      'Nazywasz się ' +
      NAMES[agent.agent] +
      '. W jednym krótkim zdaniu po polsku oceń podany wynik kontroli z chwili wdrożenia. Podaj jeden następny krok, jeśli jest potrzebny. Nie masz dostępu do VM ani narzędzi.';
    const summary = await ask(env, agent.detail, instructions);
    review.summary = summary.trim().slice(0, 350);
    await kv.put(key + ':result', JSON.stringify(review));
  } else {
    review = await kv.get(key + ':result', 'json');
  }
  if (review?.sha === sha && review.summary)
    agent.detail += '\n' + NAMES[agent.agent] + ' · po wdrożeniu ' + sha.slice(0, 7) + ' · ' + review.summary;
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      (async () => {
        const kv = env.SHADOW_STATE_KV;
        if (!kv) return;
        const state = await kv.get('shadow:lambda_os:vm_state:v1', 'json');
        const blocked = Boolean(
          state?.localLockdown?.active ||
          state?.doubleVpn?.killSwitchEngaged ||
          state?.powerState === 'STOPPED' ||
          env.MITEK_BACKGROUND === 'false',
        );
        const agents = await runVmCycles(env, blocked);
        // Until a VM is linked, both agents can still monitor the application.
        // A review is tied to the deployment, not to the frequency of the timer.
        await Promise.all(
          agents.map(async (agent) => {
            if (agent.status !== 'unconfigured') return;
            if (agent.agent === 'nikola') {
              agent.detail = 'Kontrola wdrożenia · brak potwierdzenia main';
              try {
                const res = await fetch(
                  'https://api.github.com/repos/u6930438163-code/Mitek_1/commits/main',
                  {
                    headers: {
                      'User-Agent': 'Mitek-1-deployment-monitor',
                      Accept: 'application/vnd.github+json',
                      ...(env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + env.GITHUB_TOKEN } : {}),
                    },
                    redirect: 'error',
                    cache: 'no-store',
                    signal: AbortSignal.timeout(8000),
                  },
                );
                if (res.ok) {
                  const head = (await res.json()).sha;
                  if (/^[a-f0-9]{40}$/.test(head))
                    agent.detail =
                      'GitHub main · ' +
                      head.slice(0, 7) +
                      (head === env.DEPLOY_SHA ? ' · wdrożono' : ' · wersja na Cloudflare jest inna');
                } else {
                  agent.detail = 'Nie potwierdzono main · GitHub HTTP ' + res.status;
                }
              } catch (error) {
                agent.detail =
                  error?.name === 'TimeoutError'
                    ? 'Przekroczono czas odczytu main'
                    : 'Nie udało się połączyć z GitHubem';
              }
            } else {
              const configured = [
                'AI',
                'LOGIN',
                'CHAT_LIMIT',
                'WS_LIMIT',
                'API_LIMIT',
                'ASSETS',
                'SHADOW_STATE_KV',
              ].filter((k) => !env[k]);
              agent.detail = configured.length
                ? 'Brak powiązań · ' + configured.join(', ')
                : 'Kontrola aplikacji · skonfigurowano magazyn KV, model AI i limity żądań';
            }
            try {
              await reviewDeployment(agent, env, kv);
            } catch {
              /* Leave the primary diagnostic visible. */
            }
          }),
        );
        // Independent KV key: a background check never writes an old snapshot over chat.
        await kv.put(VM_STATUS_KEY, JSON.stringify(agents), { expirationTtl: 900 });
      })(),
    );
  },
  async fetch(req, env, ctx) {
    if (!checked && req.method === 'GET' && new URL(req.url).pathname === '/' && ctx?.waitUntil) {
      checked = true;
      ctx.waitUntil(
        verifyDeployment(env).catch(() => {
          checked = false;
        }),
      );
    }
    if (new URL(req.url).pathname.startsWith('/api/studio/')) {
      try {
        return await studio(req, env);
      } catch {
        return new Response(null, { status: 503 });
      }
    }
    return guarded.fetch(req, { ...env, vmChat: (local, blocked) => vmResponder(env, local, blocked) });
  },
};
