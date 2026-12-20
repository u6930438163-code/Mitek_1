import type {
  ChatChannel,
  ChatSendPayload,
  MitekAgent,
  NikolaChatMessage,
  VmTransmissionState,
} from '../types/transmission';

export const AGENTS = ['nikola', 'linux_shadow_si_vm'] as const;
export const CHANNELS = [...AGENTS, 'wszyscy'] as const;
export const NAMES = {
  nikola: 'Nikola Mitek',
  linux_shadow_si_vm: 'Shadow Mitek',
  wszyscy: 'Wszyscy',
} as const;
export const VM_NAMES = { nikola: 'Mitek1_Linux_SI_VM', linux_shadow_si_vm: 'Linux_shadow_si_vm' } as const;

export function resolveChannel(raw: unknown): ChatChannel | null {
  if (raw === undefined) return 'nikola';
  if (raw === 'dual') return 'wszyscy';
  return raw === 'nikola' || raw === 'linux_shadow_si_vm' || raw === 'wszyscy' ? raw : null;
}

export function channelError(payload: ChatSendPayload): string | null {
  const channel = resolveChannel(payload.targetAi);
  if (!channel) return 'Nieznany kanał czatu.';
  if (typeof payload.text !== 'string') return 'Nieprawidłowa wiadomość.';
  if (
    channel !== 'nikola' &&
    (payload.runAsRoot ||
      payload.forceTools ||
      /^\/(?:root|gh|github|subagent|exec)\b/i.test(payload.text?.trim()))
  ) {
    return 'Polecenia administracyjne są dostępne tylko w prywatnym kanale Nikoli.';
  }
  return null;
}

// Legacy cloud replies were labelled Shadow, even for the Mitek client. Keep
// each old user/reply pair together and never forward unscoped text to a VM.
export function withChannels(messages: NikolaChatMessage[]): NikolaChatMessage[] {
  return messages.map((m, i) => {
    if (m.channel) {
      if (
        m.role === 'nikola' &&
        m.aiIdentity === 'linux_shadow_si_vm' &&
        m.senderName !== NAMES.linux_shadow_si_vm
      )
        return { ...m, senderName: NAMES.linux_shadow_si_vm };
      return m;
    }
    const author = m.role === 'user' ? messages[i + 1] : m;
    const shadow = !author?.channel && author?.role !== 'user' && /^Shadow\b/i.test(author?.senderName || '');
    const channel = shadow ? 'linux_shadow_si_vm' : 'nikola';
    if (shadow && m.role !== 'user')
      return {
        ...m,
        role: 'nikola',
        aiIdentity: 'linux_shadow_si_vm',
        senderName: NAMES.linux_shadow_si_vm,
        channel,
        sourceLabel: 'Archiwum',
      };
    if (m.role !== 'user' && /^Mitek_1 SI\b/.test(m.senderName)) {
      return { ...m, channel, senderName: NAMES.nikola, aiIdentity: 'nikola', sourceLabel: 'Archiwum' };
    }
    return { ...m, channel, sourceLabel: m.sourceLabel ?? 'Archiwum' };
  });
}

export function channelHistory(messages: NikolaChatMessage[], channel: ChatChannel) {
  return messages.filter((m) => m.channel === channel && m.role !== 'system' && m.sourceLabel !== 'Archiwum');
}

export function clearChannel(
  state: VmTransmissionState,
  channel: ChatChannel,
  now = new Date().toISOString(),
): VmTransmissionState {
  return {
    ...state,
    chatMessages: withChannels(state.chatMessages).filter((m) => m.channel !== channel),
    chatClearedAt: { ...state.chatClearedAt, [channel]: now },
    lastSyncedAt: now,
    syncRevision: state.syncRevision + 1,
  };
}

export type AgentAnswer = { content: string; sourceLabel: string };
export type Respond = (agent: MitekAgent, text: string, history: NikolaChatMessage[]) => Promise<AgentAnswer>;

export async function chatTurn(
  channel: ChatChannel,
  text: string,
  messages: NikolaChatMessage[],
  respond: Respond,
  now = new Date().toISOString(),
) {
  const agents = channel === 'wszyscy' ? AGENTS : [channel];
  const history = channelHistory(messages, channel).slice(-16);
  const user: NikolaChatMessage = {
    id: crypto.randomUUID(),
    channel,
    role: 'user',
    senderName: 'Mateusz Mitek',
    avatarKey: 'avatar_operator',
    content: text,
    ts: now,
    attachments: [],
    widgets: [],
  };
  const replies = await Promise.all(
    agents.map(async (agent): Promise<NikolaChatMessage> => {
      const base = { id: crypto.randomUUID(), channel, ts: now, attachments: [], widgets: [] };
      try {
        const result = await respond(agent, text, history);
        if (!result.content?.trim()) throw new Error();
        return {
          ...base,
          role: 'nikola',
          aiIdentity: agent,
          senderName: NAMES[agent],
          avatarKey: agent === 'nikola' ? 'avatar_nikola' : 'avatar_shadow',
          content: result.content,
          sourceLabel: result.sourceLabel,
        };
      } catch (err) {
        const reason =
          err instanceof Error && err.message.trim()
            ? err.message.trim().slice(0, 260)
            : '';
        return {
          ...base,
          role: 'system',
          senderName: 'System',
          avatarKey: 'avatar_operator',
          content:
            'Brak odpowiedzi · ' +
            NAMES[agent] +
            ' (' +
            VM_NAMES[agent] +
            '). ' +
            (reason ? `Błąd: ${reason}` : 'Sprawdź stan połączenia i konfigurację modelu.'),
        };
      }
    }),
  );
  return { user, replies };
}
