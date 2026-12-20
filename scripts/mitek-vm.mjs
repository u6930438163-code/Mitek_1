#!/usr/bin/env node
// Run locally on the intended VM. All modes share the same fixed read/chat tools.
// Never take identity, an endpoint or a shell command from a chat message.
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { timingSafeEqual } from 'node:crypto';
import { freemem, totalmem, uptime } from 'node:os';
import { pathToFileURL } from 'node:url';

const names = new Map([
  ['Mitek1_Linux_SI_VM', 'Nikola Mitek'],
  ['Linux_shadow_si_vm', 'Shadow Mitek'],
]);
const tools = ['mitek_status', 'mitek_tick', 'mitek_chat'];
const maxBytes = 524288;
const status = () =>
  'Linux · uptime ' +
  Math.floor(uptime()) +
  ' s · wolna pamięć ' +
  Math.round((100 * freemem()) / totalmem()) +
  '%';

export async function execute({ name, arguments: args }, env = process.env) {
  const vm = env.MITEK_VM_NAME;
  const identity = names.get(vm);
  if (!identity || !tools.includes(name) || args?.vm !== vm || !/^[a-f0-9-]{36}$/.test(args?.nonce))
    throw Error('VM');
  const result = { ok: true, vm, nonce: args.nonce };
  if (name === 'mitek_status') return result;
  if (name === 'mitek_tick' && !args.task) return { ...result, text: status() };
  const prompt = name === 'mitek_tick' ? args.task : args.text;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 120000) throw Error('Input');
  const url = new URL(env.MITEK_MODEL_URL);
  if (
    !['127.0.0.1', '[::1]'].includes(url.hostname) ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    !env.MITEK_MODEL
  )
    throw Error('Model');
  const history = Array.isArray(args.history)
    ? args.history.slice(-8).map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: String(m.senderName ?? '').slice(0, 64) + ' · ' + String(m.content).slice(0, 3000),
      }))
    : [];
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(24000),
    headers: {
      'Content-Type': 'application/json',
      ...(env.MITEK_MODEL_TOKEN ? { Authorization: 'Bearer ' + env.MITEK_MODEL_TOKEN } : {}),
    },
    body: JSON.stringify({
      model: env.MITEK_MODEL,
      stream: false,
      messages: [
        {
          role: 'system',
          content:
            'Twoja nazwa to ' +
            identity +
            '. Odpowiadaj po polsku. Nie masz narzędzi wykonawczych. Stan maszyny ' +
            vm +
            ' · ' +
            status(),
        },
        ...history,
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) throw Error('Model');
  const text = (await res.json()).choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw Error('Model');
  return { ...result, text: text.slice(0, 120000) };
}

export async function rpc(message, env = process.env) {
  const { id, method, params } = message;
  if (message.jsonrpc !== '2.0') throw Error('RPC');
  const reply = { jsonrpc: '2.0', id };
  if (method === 'notifications/initialized') return null;
  if (method === 'initialize')
    return {
      ...reply,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: { name: 'mitek-vm', version: '1.0' },
      },
    };
  if (method === 'tools/list')
    return {
      ...reply,
      result: {
        tools: tools.map((name) => ({
          name,
          inputSchema: {
            type: 'object',
            properties: {
              vm: { type: 'string' },
              nonce: { type: 'string' },
              text: { type: 'string' },
              task: { type: 'string' },
              history: { type: 'array' },
            },
            required: ['vm', 'nonce', ...(name === 'mitek_chat' ? ['text'] : [])],
          },
        })),
      },
    };
  if (method !== 'tools/call') return { ...reply, error: { code: -32601, message: 'Method not found' } };
  try {
    const data = await execute(params, env);
    return {
      ...reply,
      result: { structuredContent: data, content: [{ type: 'text', text: JSON.stringify(data) }] },
    };
  } catch {
    return { ...reply, error: { code: -32602, message: 'VM or model unavailable' } };
  }
}

export function mcpServer(env = process.env) {
  const token = env.MITEK_VM_TOKEN;
  if (!token || token.length < 32 || !names.has(env.MITEK_VM_NAME))
    throw Error('Set MITEK_VM_TOKEN and MITEK_VM_NAME');
  const expected = Buffer.from('Bearer ' + token);
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const end = (code, body) => {
      res.writeHead(code, { 'Content-Type': 'application/json' });
      res.end(body);
    };
    const auth = Buffer.from(req.headers.authorization || '');
    if (req.headers.origin || auth.length !== expected.length || !timingSafeEqual(auth, expected))
      return end(403);
    if (req.url !== '/mcp' || req.method !== 'POST') return end(404);
    if (!req.headers['content-type']?.startsWith('application/json')) return end(415);
    const chunks = [];
    let size = 0;
    try {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > maxBytes) return end(413);
        chunks.push(chunk);
      }
      const result = await rpc(JSON.parse(Buffer.concat(chunks).toString('utf8')), env);
      return result ? end(200, JSON.stringify(result)) : end(202);
    } catch {
      return end(400);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  if (mode === '--http') mcpServer().listen(Number(process.env.MITEK_VM_PORT || 8765), '127.0.0.1');
  else if (mode === '--stdio' || mode === '--once') {
    for await (const line of createInterface({ input: process.stdin })) {
      try {
        if (Buffer.byteLength(line) > maxBytes) throw Error();
        const message = JSON.parse(line);
        const result = mode === '--once' ? await execute(message) : await rpc(message);
        if (result) process.stdout.write(JSON.stringify(result) + '\n');
        if (mode === '--once') break;
      } catch {
        process.exitCode = 1;
        break;
      }
    }
  } else throw Error('Use --once, --stdio or --http');
}
