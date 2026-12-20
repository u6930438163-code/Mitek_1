import assert from 'node:assert/strict';
import worker from './mitek.mjs';
import { shieldFetch } from '../src/core/clientShieldSession.ts';
const origin = 'https://mitek-1.bastilla-u6930438163.workers.dev';
const secret = crypto.randomUUID();
const limiter = { limit: async () => ({ success: true }) };
const cache = new Map();
let calls = 0;
const env = {
  AI: {
    async run(model, { input }) {
      calls++;
      assert.equal(model, '@cf/openai/gpt-oss-20b');
      assert.equal(input, 'Porozmawiajmy o VM i Linuxie');
      return { output: [{ type: 'message', content: [{ type: 'output_text', text: 'chat-test-ok' }] }] };
    },
  },
  LOGIN: limiter,
  CHAT_LIMIT: limiter,
  API_LIMIT: limiter,
  WS_LIMIT: limiter,
  SHADOW_ADMIN_TOKEN: secret,
  DEPLOY_SHA: 'a'.repeat(40),
  SHADOW_STATE_KV: {
    get: async (k, t) => (cache.has(k) ? (t === 'json' ? JSON.parse(cache.get(k)) : cache.get(k)) : null),
    put: async (k, v) => cache.set(k, v),
  },
};
const call = (path, init = {}) => worker.fetch(new Request(origin + path, init), env);
const body = new URLSearchParams({ key: secret }).toString();
const r = await call('/_login', {
  method: 'POST',
  headers: {
    Origin: origin,
    'Content-Length': String(body.length),
    'Content-Type': 'application/x-www-form-urlencoded',
  },
  body,
});
assert.equal(r.status, 303);
const cookie = r.headers.get('set-cookie').split(';')[0];
globalThis.window = { location: new URL(origin + '/'), dispatchEvent() {} };
globalThis.fetch = async (path, init) => {
  if (!path.startsWith('/api/')) throw Error('Network disabled');
  const headers = new Headers(init.headers);
  headers.set('Cookie', cookie);
  if (init.method === 'POST') headers.set('Origin', origin);
  const res = await call(path, { ...init, headers });
  console.log(path, res.status);
  return res;
};
const send = async (path, payload) => {
  const res = await shieldFetch(
    '/api/' + path,
    payload
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
      : {},
  );
  assert.equal(res.status, 200);
  return res.json();
};

const before = await send('state');
const result = await send('chat/send', { text: 'Porozmawiajmy o VM i Linuxie', runAsRoot: false });
assert.equal(result.reply.content, 'chat-test-ok');
assert.equal(calls, 1);
const after = await send('state');
assert.equal(after.state.chatMessages.at(-1).content, 'chat-test-ok');
assert.ok(cache.has('shadow:lambda_os:vm_state:v1'));
console.log('Original chat and history OK');
assert.equal(result.reply.senderName, 'Nikola Mitek');
const prompts = [];
env.AI.run = async (_model, { input, instructions }) => {
  prompts.push({ input, instructions });
  return {
    output_text: instructions.includes('Nazywasz się Nikola Mitek.')
      ? 'odpowiedź Nikoli'
      : 'odpowiedź Shadow',
  };
};
const priv = await send('chat/send', {
  text: 'prywatny tekst',
  targetAi: 'linux_shadow_si_vm',
  senderName: 'Inny nadawca',
});
assert.equal(priv.reply.senderName, 'Shadow Mitek');
assert.equal(priv.chatMessages.at(-2).senderName, 'Mateusz Mitek');
const group = await send('chat/send', { text: 'test grupy', targetAi: 'wszyscy' });
assert.deepEqual(
  group.replies.map((r) => r.senderName),
  ['Nikola Mitek', 'Shadow Mitek'],
);
assert.deepEqual(
  group.replies.map((r) => r.content),
  ['odpowiedź Nikoli', 'odpowiedź Shadow'],
);
assert.equal(group.chatMessages.filter((m) => m.channel === 'wszyscy').length, 3);
assert.deepEqual(
  prompts.map((m) => m.input),
  ['prywatny tekst', 'test grupy', 'test grupy'],
);
for (const payload of [
  { text: '/gh write test.txt x', targetAi: 'wszyscy' },
  { text: 'hello', targetAi: 'wrong' },
  { text: 'hello', targetAi: 'linux_shadow_si_vm', runAsRoot: true },
]) {
  const response = await shieldFetch('/api/chat/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  assert.equal(response.status, 400);
}
assert.equal(prompts.length, 3);
let attempts = 0;
const put = env.SHADOW_STATE_KV.put;
env.SHADOW_STATE_KV.put = async (k, v) => {
  if (++attempts === 1) throw Error('KV busy');
  return put(k, v);
};
const clear = await send('chat/clear', { targetAi: 'wszyscy' });
assert.deepEqual(
  clear.state.chatMessages.map((m) => m.channel),
  ['nikola', 'nikola', 'linux_shadow_si_vm', 'linux_shadow_si_vm'],
);
assert.equal(attempts, 2);
assert.equal(prompts.length, 3);
env.SHADOW_STATE_KV.put = put;
const stored = cache.get('shadow:lambda_os:vm_state:v1');
const reviews = [];
const appFetch = globalThis.fetch;
let lookups = 0;
globalThis.fetch = async (input, init) => {
  const req = new Request(input, init);
  assert.equal(req.url, 'https://api.github.com/repos/u6930438163-code/Mitek_1/commits/main');
  assert.equal(req.redirect, 'error');
  assert.equal(req.cache, 'no-store');
  lookups++;
  return Response.json({ sha: env.DEPLOY_SHA });
};
env.AI.run = async (_model, { input, instructions }) => {
  assert.doesNotMatch(input, /prywatny tekst|test grupy/);
  reviews.push(instructions);
  return { output_text: 'ocena testowa' };
};
await new Promise((resolve, reject) =>
  worker.scheduled({}, env, { waitUntil: (promise) => promise.then(resolve, reject) }),
);
await new Promise((resolve, reject) =>
  worker.scheduled({}, env, { waitUntil: (promise) => promise.then(resolve, reject) }),
);
globalThis.fetch = appFetch;
assert.equal(lookups, 2);
assert.equal(reviews.length, 2);
assert.ok(reviews.some((v) => v.includes('Nikola Mitek')));
assert.ok(reviews.some((v) => v.includes('Shadow Mitek')));
assert.equal(cache.get('shadow:lambda_os:vm_state:v1'), stored);
const revision = await send('runtime/revision');
assert.equal(revision.revision, env.DEPLOY_SHA);
assert.equal(revision.vmAgents[0].detail.split('\n')[0], 'GitHub main · aaaaaaa · wdrożono');
assert.deepEqual(
  revision.vmAgents.map((v) => v.status),
  ['unconfigured', 'unconfigured'],
);
assert.ok(revision.vmAgents.every((v) => v.detail.includes('ocena testowa')));
console.log('Dual chat, identity, isolation, private clear and background checks OK');
