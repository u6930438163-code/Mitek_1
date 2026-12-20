import assert from 'node:assert/strict';
import test from 'node:test';
import {
  handleCloudflareApiRequest,
  resetCloudflareEdgeIsolateForTests,
  type CloudflareEdgeEnv,
  type CloudflareKvNamespace,
} from './cloudflareEdgeRuntime.ts';

function createMemoryKv(): CloudflareKvNamespace & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    async get(key: string, type?: 'text' | 'json') {
      const raw = store.get(key);
      if (raw === undefined) return null;
      if (type === 'json') return JSON.parse(raw);
      return raw;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
  };
}

function makeEnv(kv?: CloudflareKvNamespace, extra?: Partial<CloudflareEdgeEnv>): CloudflareEdgeEnv {
  return {
    SHADOW_ADMIN_TOKEN: 'test-shadow-admin-secret-9988',
    SHADOW_SESSION_SECRET: 'test-edge-hmac-signing-key-2026',
    SHADOW_STATE_KV: kv,
    ...extra,
  };
}

async function createSessionToken(env: CloudflareEdgeEnv): Promise<string> {
  const res = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/security/shield/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://shadow-lambda-os.workers.dev',
        Authorization: `Bearer ${env.SHADOW_ADMIN_TOKEN}`,
        'X-Shadow-Mesh-Nonce': cryptoRandomHex(),
        'X-Shadow-Mesh-Ts': String(Date.now()),
      },
      body: JSON.stringify({}),
    }),
    env
  );
  assert.equal(res.status, 200);
  const data = (await res.json()) as { ok: boolean; token?: string; sessionId?: string };
  assert.equal(data.ok, true);
  assert.ok(data.token);
  return data.token;
}

function cryptoRandomHex(): string {
  return Array.from({ length: 16 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
}

function makeMutationHeaders(token: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Origin: 'https://mitek-1.bastilla-u6930438163.workers.dev',
    'X-Shadow-Session': token,
    'X-Shadow-Mesh-Nonce': cryptoRandomHex(),
    'X-Shadow-Mesh-Ts': String(Date.now()),
  };
}

test('Cloudflare Edge GET /api/health returns runtime metadata and stealth headers without wildcard CORS', async () => {
  resetCloudflareEdgeIsolateForTests();
  const env = makeEnv();
  const res = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/health', { method: 'GET' }),
    env
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);
  assert.equal(res.headers.get('Referrer-Policy'), 'no-referrer');
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow, noarchive, nosnippet');
  assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');

  const body = (await res.json()) as {
    ok: boolean;
    runtime: string;
    platform: string;
    hostFqdn: string;
    kvBound: boolean;
  };
  assert.equal(body.ok, true);
  assert.equal(body.runtime, 'cloudflare-edge');
  assert.equal(body.platform, 'cloudflare-workers');
  assert.equal(body.hostFqdn, '0d.earth-binary-electric.sphere.mesh');
  assert.equal(body.kvBound, false);
});

test('Cloudflare Edge fails closed (403) on unauthenticated protected API endpoints and rejects invalid adminToken (401)', async () => {
  resetCloudflareEdgeIsolateForTests();
  const env = makeEnv();

  const endpoints: Array<{ method: string; path: string; body?: string }> = [
    { method: 'GET', path: '/api/state' },
    { method: 'POST', path: '/api/system/sync', body: '{}' },
    { method: 'POST', path: '/api/kernel/exec', body: JSON.stringify({ command: '/root uname -a' }) },
    { method: 'POST', path: '/api/lambda-os/earth-host', body: JSON.stringify({ action: 'rotate_phantom_circuit' }) },
    { method: 'POST', path: '/api/chat/send', body: JSON.stringify({ text: '/root synchronizuj' }) },
  ];

  for (const ep of endpoints) {
    const res = await handleCloudflareApiRequest(
      new Request(`https://shadow-lambda-os.workers.dev${ep.path}`, {
        method: ep.method,
        headers: ep.body ? { 'Content-Type': 'application/json' } : undefined,
        body: ep.body,
      }),
      env
    );
    assert.equal(res.status, 403, `Expected 403 on unauthenticated ${ep.method} ${ep.path}`);
  }

  const badLogin = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/security/shield/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://shadow-lambda-os.workers.dev',
        Authorization: 'Bearer wrong-token-attempt',
        'X-Shadow-Mesh-Nonce': cryptoRandomHex(),
        'X-Shadow-Mesh-Ts': String(Date.now()),
      },
      body: JSON.stringify({}),
    }),
    env
  );
  assert.equal(badLogin.status, 401);

  const missingOrigin = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/security/shield/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.SHADOW_ADMIN_TOKEN}`,
        'X-Shadow-Mesh-Nonce': cryptoRandomHex(),
        'X-Shadow-Mesh-Ts': String(Date.now()),
      },
      body: JSON.stringify({}),
    }),
    env
  );
  assert.equal(missingOrigin.status, 403);

  const missingAdmin = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/security/shield/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://shadow-lambda-os.workers.dev',
        Authorization: 'Bearer ignored',
        'X-Shadow-Mesh-Nonce': cryptoRandomHex(),
        'X-Shadow-Mesh-Ts': String(Date.now()),
      },
      body: JSON.stringify({}),
    }),
    makeEnv(undefined, { SHADOW_ADMIN_TOKEN: '' })
  );
  assert.equal(missingAdmin.status, 503);
});

test('Cloudflare Edge executes global sync, /root commands, chat commands, Earth Sphere 0D actions, and persists to KV', async () => {
  resetCloudflareEdgeIsolateForTests();
  const kv = createMemoryKv();
  const env = makeEnv(kv);
  const token = await createSessionToken(env);

  // 1. Global sync increments syncRevision immediately
  const syncRes = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/system/sync', {
      method: 'POST',
      headers: makeMutationHeaders(token),
      body: JSON.stringify({ reason: 'Test globalnej synchronizacji' }),
    }),
    env
  );
  assert.equal(syncRes.status, 200);
  const syncBody = (await syncRes.json()) as {
    ok: boolean;
    state: { syncRevision: number; githubSync: { owner: string; repoName: string } };
  };
  assert.equal(syncBody.ok, true);
  assert.ok(syncBody.state.syncRevision >= 2);
  assert.equal(syncBody.state.githubSync.owner, 'u6930438163-code');
  assert.equal(syncBody.state.githubSync.repoName, 'Mitek_1');

  // 2. Kernel /root command executes immediately
  const kernelRes = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/kernel/exec', {
      method: 'POST',
      headers: makeMutationHeaders(token),
      body: JSON.stringify({ command: '/root uname -a' }),
    }),
    env
  );
  assert.equal(kernelRes.status, 200);
  const kernelBody = (await kernelRes.json()) as {
    ok: boolean;
    result: { summary: string; lines: string[] };
    state: { syncRevision: number };
  };
  assert.equal(kernelBody.ok, true);
  assert.ok(
    kernelBody.result.summary.includes('Shadow-λ') ||
      kernelBody.result.summary.includes('0d.earth-binary-electric.sphere.mesh') ||
      kernelBody.result.lines.some((l) => l.includes('Shadow-λ'))
  );
  assert.ok(kernelBody.state.syncRevision > syncBody.state.syncRevision);

  // 3. VM command with /root prefix rotates phantom circuit and issues replacementSession
  const vmRes = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/vm/command', {
      method: 'POST',
      headers: makeMutationHeaders(token),
      body: JSON.stringify({ command: '/root rotuj obwód' }),
    }),
    env
  );
  assert.equal(vmRes.status, 200);
  const vmBody = (await vmRes.json()) as {
    ok: boolean;
    replacementSession?: { token: string; keyEpoch: number };
    state: { lambdaOs: { earthSphereHost: { circuitEpoch: number } } };
  };
  assert.equal(vmBody.ok, true);
  assert.ok(vmBody.state.lambdaOs.earthSphereHost.circuitEpoch >= 2);
  assert.ok(vmBody.replacementSession?.token);

  // Old token from previous keyEpoch must be invalidated immediately
  const staleRes = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/state', {
      method: 'GET',
      headers: { 'X-Shadow-Session': token },
    }),
    env
  );
  assert.equal(staleRes.status, 403);

  // 4. Chat /root command executes immediately and returns full synchronized state
  const chatRes = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/chat/send', {
      method: 'POST',
      headers: makeMutationHeaders(vmBody.replacementSession.token),
      body: JSON.stringify({ text: '/root synchronizuj', runAsRoot: true }),
    }),
    env
  );
  assert.equal(chatRes.status, 200);
  const chatBody = (await chatRes.json()) as {
    ok: boolean;
    liveSynced: boolean;
    state: { syncRevision: number; chatMessages: unknown[] };
    chatMessages: unknown[];
  };
  assert.equal(chatBody.ok, true);
  assert.equal(chatBody.liveSynced, true);
  assert.ok(chatBody.state.chatMessages.length >= 2);

  // 5. Subagent Shadow cloudflare_status command works on Cloudflare Workers
  const subRes = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/subagent/shadow/execute', {
      method: 'POST',
      headers: makeMutationHeaders(vmBody.replacementSession.token),
      body: JSON.stringify({ command: 'cloudflare_status' }),
    }),
    env
  );
  assert.equal(subRes.status, 200);
  const subBody = (await subRes.json()) as { ok: boolean; execution: { output: string } };
  assert.equal(subBody.ok, true);
  assert.ok(subBody.execution.output.includes('Cloudflare Workers + Static Assets'));
  assert.ok(subBody.execution.output.includes('u6930438163-code/Mitek_1'));

  // 6. Verify state persisted into KV survives fresh isolate cold-start
  assert.ok(kv.store.size >= 1);
  resetCloudflareEdgeIsolateForTests();
  const coldStateRes = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/state', {
      method: 'GET',
      headers: { 'X-Shadow-Session': vmBody.replacementSession.token },
    }),
    env
  );
  assert.equal(coldStateRes.status, 200);
  const coldState = (await coldStateRes.json()) as { ok: boolean; state: { syncRevision: number } };
  assert.equal(coldState.ok, true);
  assert.equal(coldState.state.syncRevision, chatBody.state.syncRevision);
});

test('Cloudflare Edge blocks replay attacks (403) and prototype pollution payloads (400)', async () => {
  resetCloudflareEdgeIsolateForTests();
  const env = makeEnv();
  const token = await createSessionToken(env);

  const nonce = 'abcdef0123456789abcdef0123456789';
  const ts = String(Date.now());

  const first = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/system/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://shadow-lambda-os.workers.dev',
        'X-Shadow-Session': token,
        'X-Shadow-Mesh-Nonce': nonce,
        'X-Shadow-Mesh-Ts': ts,
      },
      body: JSON.stringify({ reason: 'First request' }),
    }),
    env
  );
  assert.equal(first.status, 200);

  const replay = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/system/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://shadow-lambda-os.workers.dev',
        'X-Shadow-Session': token,
        'X-Shadow-Mesh-Nonce': nonce,
        'X-Shadow-Mesh-Ts': ts,
      },
      body: JSON.stringify({ reason: 'Replayed request' }),
    }),
    env
  );
  assert.equal(replay.status, 403);
  const replayData = (await replay.json()) as { reasonCode?: string };
  assert.equal(replayData.reasonCode, 'REPLAY_BLOCKED');

  const protoPayload = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/system/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://shadow-lambda-os.workers.dev',
        'X-Shadow-Session': token,
        'X-Shadow-Mesh-Nonce': cryptoRandomHex(),
        'X-Shadow-Mesh-Ts': String(Date.now()),
      },
      body: '{"__proto__":{"polluted":true}}',
    }),
    env
  );
  assert.equal(protoPayload.status, 400);
});

test('Cloudflare Edge exposes Omnipoint 0D Daemon status, autonomous pulse, and configuration routes', async () => {
  resetCloudflareEdgeIsolateForTests();
  const kv = createMemoryKv();
  const env = makeEnv(kv);
  const token = await createSessionToken(env);

  const statusRes = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/daemon/omnipoint/status', {
      method: 'GET',
      headers: { 'X-Shadow-Session': token },
    }),
    env
  );
  assert.equal(statusRes.status, 200);
  const statusData = (await statusRes.json()) as {
    ok: boolean;
    daemon?: { enabled: boolean; pointTopology: string; pulseCount: number };
    statusLines?: string[];
  };
  assert.equal(statusData.ok, true);
  assert.equal(statusData.daemon?.enabled, true);
  assert.equal(statusData.daemon?.pointTopology, '0D_SPHERICAL_SINGULARITY_EVERYWHERE');
  assert.ok((statusData.statusLines?.length ?? 0) >= 8);

  const pulseRes = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/daemon/omnipoint/pulse', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://shadow-lambda-os.workers.dev',
        'X-Shadow-Session': token,
        'X-Shadow-Mesh-Nonce': cryptoRandomHex(),
        'X-Shadow-Mesh-Ts': String(Date.now()),
      },
      body: '{}',
    }),
    env
  );
  assert.equal(pulseRes.status, 200);
  const pulseData = (await pulseRes.json()) as {
    ok: boolean;
    daemon?: { pulseCount: number; mutationsCount: number };
    mutation?: { action: string };
  };
  assert.equal(pulseData.ok, true);
  assert.equal(pulseData.daemon?.pulseCount, 2);
  assert.equal(pulseData.daemon?.mutationsCount, 2);
  assert.ok(pulseData.mutation?.action);

  const cfgRes = await handleCloudflareApiRequest(
    new Request('https://shadow-lambda-os.workers.dev/api/daemon/omnipoint/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://shadow-lambda-os.workers.dev',
        'X-Shadow-Session': token,
        'X-Shadow-Mesh-Nonce': cryptoRandomHex(),
        'X-Shadow-Mesh-Ts': String(Date.now()),
      },
      body: JSON.stringify({ cadenceMs: 6000 }),
    }),
    env
  );
  assert.equal(cfgRes.status, 200);
  const cfgData = (await cfgRes.json()) as {
    ok: boolean;
    daemon?: { cadenceMs: number; enabled: boolean };
  };
  assert.equal(cfgData.ok, true);
  assert.equal(cfgData.daemon?.cadenceMs, 6000);
  assert.equal(cfgData.daemon?.enabled, true);
});

test('Cloudflare Edge processes arbitrary safe /root commands via kernel, Shadow Mitek, and Nikola Mitek while blocking catastrophic host commands', async () => {
  resetCloudflareEdgeIsolateForTests();
  const env = makeEnv(createMemoryKv());
  const token = await createSessionToken(env);

  const customKernel = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/kernel/exec', {
      method: 'POST',
      headers: makeMutationHeaders(token),
      body: JSON.stringify({ command: '/root uruchom własną misję optymalizacji sieci 97' }),
    }),
    env
  );
  assert.equal(customKernel.status, 200);
  const customBody = (await customKernel.json()) as { ok: boolean; result: { exitCode: number; summary: string } };
  assert.equal(customBody.ok, true);
  assert.equal(customBody.result.exitCode, 0);
  assert.match(customBody.result.summary, /Przetworzono polecenie \/root/);

  for (const route of ['/api/subagent/shadow/execute', '/api/subagent/nikola/execute']) {
    const subRes = await handleCloudflareApiRequest(
      new Request(`https://mitek-1.bastilla-u6930438163.workers.dev${route}`, {
        method: 'POST',
        headers: makeMutationHeaders(token),
        body: JSON.stringify({ command: 'dowolne polecenie testowe root', runAsRoot: true }),
      }),
      env
    );
    assert.equal(subRes.status, 200);
    const subBody = (await subRes.json()) as { ok: boolean; execution: { status: string; command: string } };
    assert.equal(subBody.ok, true);
    assert.equal(subBody.execution.status, 'ok');
    assert.match(subBody.execution.command, /^\/root /);
  }

  const catastrophic = await handleCloudflareApiRequest(
    new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/kernel/exec', {
      method: 'POST',
      headers: makeMutationHeaders(token),
      body: JSON.stringify({ command: '/root rm -rf /' }),
    }),
    env
  );
  assert.equal(catastrophic.status, 200);
  const catBody = (await catastrophic.json()) as { ok: boolean; result: { exitCode: number } };
  assert.equal(catBody.ok, false);
  assert.equal(catBody.result.exitCode, 126);
});


