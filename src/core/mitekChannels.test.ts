import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialVmState } from './vmEngine';
import { processNikolaChatMessage } from './nikolaChat';
import { provisionNewMitek1VmState } from './mitek1VmProvisioner';
import {
  channelError,
  chatTurn,
  clearChannel,
  NAMES,
  VM_NAMES,
  withChannels,
  type Respond,
} from './mitekChannels';
import { mergeClientVmStatePreservingChat } from './serverChatMerge';
import { runVmCycles, vmResponder, type SshCall } from './mitekVm';
import { mcpServer } from '../../scripts/mitek-vm.mjs';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';

const local: Respond = async (agent, text) => ({ content: NAMES[agent] + ' · ' + text, sourceLabel: 'test' });
const start = '2026-12-20T05:30:00Z';
const makeState = () =>
  provisionNewMitek1VmState(createInitialVmState(start), { resetChat: true, nowIso: start });

test('one group post gets two genuine generator calls with no private history and no tool side effects', async () => {
  const state = makeState();
  const turn = await chatTurn('linux_shadow_si_vm', 'prywatne', [], local, start);
  state.chatMessages.push(turn.user, ...turn.replies);
  const calls: string[] = [];
  const result = await processNikolaChatMessage(
    state,
    { text: '@Shadow i Nikola, co słychać?', targetAi: 'wszyscy' },
    {
      llmGenerator: async (input) => {
        assert.equal(input.history.length, 0);
        assert.equal(input.state.chatMessages.length, 0);
        assert.equal(input.forceTools, false);
        calls.push(input.chatAgent!);
        return { ok: true, text: input.chatAgent!, latencyMs: 1 };
      },
    },
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(calls, ['nikola', 'linux_shadow_si_vm']);
  assert.deepEqual(
    result.state.chatMessages.slice(-3).map((m) => m.senderName),
    ['Mateusz Mitek', 'Nikola Mitek', 'Shadow Mitek'],
  );
  assert.equal(result.state.chatMessages.filter((m) => m.channel === 'wszyscy').length, 3);
  assert.equal(result.state.chatMessages.filter((m) => m.channel === 'linux_shadow_si_vm').length, 2);
  assert.equal(result.channelOnly, true);
});

test('per-channel clear survives delayed WS snapshot and old Shadow pairs migrate together', async () => {
  const state = makeState();
  const turn = await chatTurn('linux_shadow_si_vm', 'prywatne', [], local, start);
  const legacy = withChannels([
    { ...turn.user, channel: undefined },
    { ...turn.replies[0], channel: undefined, senderName: 'Shadow' },
  ]);
  assert.deepEqual(
    legacy.map((m) => m.channel),
    ['linux_shadow_si_vm', 'linux_shadow_si_vm'],
  );
  assert.equal(legacy[1].senderName, 'Shadow Mitek');
  state.chatMessages.push(turn.user, ...turn.replies);
  const clean = clearChannel(state, 'linux_shadow_si_vm', '2026-12-20T05:35:00Z');
  const merged = mergeClientVmStatePreservingChat(clean, state);
  assert.deepEqual(
    merged.chatMessages.map((m) => m.senderName),
    ['Nikola Mitek'],
  );
});

test('unknown targets, group writes, root and spoofed tools are rejected before agent selection', () => {
  for (const text of [
    '/gh write secrets.txt example',
    ' /root uptime',
    '/subagent hello',
    '/github status',
  ]) {
    assert.ok(channelError({ text, targetAi: 'wszyscy' }));
  }
  assert.ok(channelError({ text: 'test', targetAi: 'dual', forceTools: true }));
  assert.ok(channelError({ text: 'test', targetAi: 'linux_shadow_si_vm', runAsRoot: true }));
  assert.ok(channelError({ text: 'test', targetAi: 'aegis2' }));
  assert.equal(channelError({ text: 'test', targetAi: 'nikola' }), null);
});

test('wrong VM cannot receive a prompt, SSH failure is isolated, no silent alternative backend', async () => {
  const calls: string[] = [];
  const ssh: SshCall = async (alias, mode, request) => {
    calls.push(alias + ':' + mode + ':' + request.name);
    return { ok: true, vm: VM_NAMES.nikola, nonce: request.arguments.nonce, text: 'ok' };
  };
  const env = {
    NIKOLA_VM_TRANSPORT: 'ssh',
    NIKOLA_VM_SSH_ALIAS: 'n',
    SHADOW_VM_TRANSPORT: 'ssh+mcp',
    SHADOW_VM_SSH_ALIAS: 's',
  };
  const turn = await chatTurn('wszyscy', 'test', [], vmResponder(env, local, false, ssh));
  assert.equal(turn.replies[0].content, 'ok');
  assert.equal(turn.replies[1].role, 'system');
  assert.ok(!calls.includes('s:ssh+mcp:mitek_chat'));
  assert.ok(calls.includes('n:ssh:mitek_chat'));
  const check = await runVmCycles(env, false, ssh);
  assert.deepEqual(
    check.map((v) => v.status),
    ['online', 'offline'],
  );
  const partial = await chatTurn(
    'nikola',
    'test',
    [],
    vmResponder({ NIKOLA_VM_MCP_TOKEN: 'not-configured' }, local, false, ssh),
  );
  assert.equal(partial.replies[0].role, 'system');
  const before = calls.length;
  assert.deepEqual(
    (await runVmCycles(env, true, ssh)).map((v) => v.status),
    ['disabled', 'disabled'],
  );
  assert.equal(calls.length, before);
  assert.deepEqual(
    (await runVmCycles({}, false, ssh)).map((v) => v.status),
    ['unconfigured', 'unconfigured'],
  );
});

test('streamable MCP initializes over an authenticated loopback test bridge and rejects unknown hosts', async () => {
  const token = crypto.randomUUID();
  const server = mcpServer({ MITEK_VM_TOKEN: token, MITEK_VM_NAME: VM_NAMES.nikola });
  const real = globalThis.fetch;
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/mcp';
    const calls: string[] = [];
    globalThis.fetch = async (input, init) => {
      assert.equal(String(input), 'https://vm.example.org/mcp');
      assert.equal(init?.redirect, 'error');
      calls.push(JSON.parse(String(init?.body)).method);
      return real(address, init);
    };
    assert.equal((await real(address, { method: 'POST' })).status, 403);
    const agents = await runVmCycles(
      {
        NIKOLA_VM_MCP_URL: 'https://vm.example.org/mcp',
        NIKOLA_VM_MCP_TOKEN: token,
        SHADOW_VM_MCP_URL: 'http://127.0.0.1/unsafe',
        SHADOW_VM_MCP_TOKEN: token,
      },
      false,
    );
    assert.deepEqual(calls, ['initialize', 'notifications/initialized', 'tools/call']);
    assert.deepEqual(
      agents.map((v) => v.status),
      ['online', 'offline'],
    );
    assert.match(agents[0].detail!, /uptime/);
  } finally {
    globalThis.fetch = real;
    server.close();
  }
});
