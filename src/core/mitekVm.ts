import { callRealMcpTool } from './realMcpBridge';
import { AGENTS, VM_NAMES, type Respond } from './mitekChannels';
import type { MitekAgent, VmAgentStatus } from '../types/transmission';

type Transport = Exclude<VmAgentStatus['transport'], 'local'>;
type VmTool = 'mitek_status' | 'mitek_chat' | 'mitek_tick';
export type VmRequest = { name: VmTool; arguments: Record<string, unknown> };
export type SshCall = (alias: string, mode: 'ssh' | 'ssh+mcp', request: VmRequest) => Promise<unknown>;
export type VmSettings = Partial<
  Record<
    `${'NIKOLA' | 'SHADOW'}_VM_${'TRANSPORT' | 'MCP_URL' | 'MCP_TOKEN' | 'SSH_ALIAS' | 'BACKGROUND_TASK'}`,
    string
  >
>;

export function vmRoute(env: VmSettings, agent: MitekAgent) {
  const prefix = agent === 'nikola' ? 'NIKOLA_VM' : 'SHADOW_VM';
  const address = env[`${prefix}_MCP_URL`]?.trim();
  const token = env[`${prefix}_MCP_TOKEN`]?.trim();
  const alias = env[`${prefix}_SSH_ALIAS`]?.trim();
  const task = env[`${prefix}_BACKGROUND_TASK`]?.trim().slice(0, 2000);
  const transport =
    env[`${prefix}_TRANSPORT`]?.trim() ||
    (address ? 'mcp' : alias ? 'ssh+mcp' : token || task ? 'mcp' : undefined);
  return { address, token, alias, transport, task };
}

// Check the remote identity before sending private text, including on the first turn.
async function invoke(
  env: VmSettings,
  agent: MitekAgent,
  name: VmTool,
  args: Record<string, unknown>,
  ssh?: SshCall,
) {
  const { transport, address, token, alias } = vmRoute(env, agent);
  const nonce = crypto.randomUUID();
  const request: VmRequest = { name, arguments: { ...args, vm: VM_NAMES[agent], nonce } };
  let value: unknown;
  if (transport === 'mcp' && address && token && token.length >= 32) {
    const url = new URL(address);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw Error(`Nieprawidłowy adres MCP dla ${VM_NAMES[agent]} (wymagany czysty HTTPS).`);
    }
    const res = await callRealMcpTool({
      endpointUrl: address,
      apiKey: token,
      timeoutMs: name === 'mitek_status' ? 6000 : 30000,
      toolName: name,
      args: request.arguments,
      fetchImpl: (input, init) => fetch(input, { ...init, redirect: 'error' }),
    });
    if (!res.ok) {
      throw Error(res.error || `Wywołanie MCP ${name} nie powiodło się.`);
    }
    value = res.data;
  } else if (
    (transport === 'ssh' || transport === 'ssh+mcp') &&
    ssh &&
    alias &&
    /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,62}$/.test(alias)
  ) {
    value = await ssh(alias, transport, request);
  } else {
    throw Error(`Brak pełnej konfiguracji transportu ${transport ?? 'VM'} dla ${VM_NAMES[agent]}.`);
  }
  const data = value as { vm?: string; nonce?: string; text?: string; ok?: boolean };
  if (data?.vm !== VM_NAMES[agent] || data.nonce !== nonce || data.ok !== true) {
    throw Error(`Niezgodna odpowiedź lub tożsamość VM dla ${VM_NAMES[agent]}.`);
  }
  return typeof data.text === 'string' ? data.text.trim().slice(0, 120000) : '';
}

export function vmResponder(env: VmSettings, local: Respond, blocked: boolean, ssh?: SshCall): Respond {
  return async (agent, text, history) => {
    const { transport } = vmRoute(env, agent);
    if (!transport) return local(agent, text, history);
    if (blocked) throw Error(`Połączenie z ${VM_NAMES[agent]} jest zablokowane (Air-Gap / zatrzymana VM).`);
    await invoke(env, agent, 'mitek_status', {}, ssh);
    const content = await invoke(
      env,
      agent,
      'mitek_chat',
      {
        text,
        history: history
          .slice(-8)
          .map((m) => ({ role: m.role, senderName: m.senderName, content: m.content.slice(0, 3000) })),
      },
      ssh,
    );
    if (!content) throw Error(`VM ${VM_NAMES[agent]} zwróciła pustą odpowiedź.`);
    return { content, sourceLabel: VM_NAMES[agent] + ' · ' + transport.toUpperCase() };
  };
}

export async function runVmCycles(
  env: VmSettings,
  blocked: boolean,
  ssh?: SshCall,
  now = new Date().toISOString(),
) {
  return Promise.all(
    AGENTS.map(async (agent): Promise<VmAgentStatus> => {
      const { transport, task } = vmRoute(env, agent);
      const base: Omit<VmAgentStatus, 'status'> = {
        agent,
        checkedAt: now,
        transport: ['ssh', 'mcp', 'ssh+mcp'].includes(transport ?? '') ? (transport as Transport) : 'local',
      };
      if (blocked) return { ...base, status: 'disabled' };
      if (!transport) return { ...base, status: 'unconfigured' };
      try {
        if (task) await invoke(env, agent, 'mitek_status', {}, ssh);
        const detail = await invoke(env, agent, 'mitek_tick', task ? { task } : {}, ssh);
        return { ...base, status: 'online', detail: detail.slice(0, 1200) };
      } catch (err) {
        const detail =
          err instanceof Error && err.message.trim()
            ? err.message.trim().slice(0, 300)
            : `Brak odpowiedzi z ${VM_NAMES[agent]}.`;
        return { ...base, status: 'offline', detail };
      }
    }),
  );
}
