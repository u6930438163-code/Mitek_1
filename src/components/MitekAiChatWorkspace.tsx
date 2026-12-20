import React, { useEffect, useRef, useState } from 'react';
import { Bot, Info, Send, Terminal, Trash2 } from 'lucide-react';
import { shieldFetch } from '../core/clientShieldSession';
import { AGENTS, CHANNELS, NAMES, VM_NAMES, withChannels } from '../core/mitekChannels';
import type { ChatChannel, SubagentAgentId, VmAgentStatus } from '../types/transmission';
import { RichMarkdownRenderer } from './ChatInteractiveLibrary';
import type { ChatSendPayload, NikolaChatMessage, VmTransmissionState } from '../types/transmission';

export interface MitekAiChatWorkspaceProps {
  state: {
    endpoint: Pick<VmTransmissionState['endpoint'], 'stationName' | 'vmName'>;
    chatMessages: NikolaChatMessage[];
    vmAgents?: VmAgentStatus[];
  };
  verified?: boolean;
  chatSending: boolean;
  subagentBusy?: boolean;
  onSendChatMessage: (payload: ChatSendPayload) => Promise<{ ok: boolean; error?: string }>;
  onExecuteSubagentCommand?: (payload: {
    agentId?: SubagentAgentId;
    command: string;
    mode?: 'auto' | 'ai' | 'direct';
    runAsRoot?: boolean;
    postToChat?: boolean;
    chatChannel?: ChatChannel;
    skipUserEcho?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onClearChat: (channel: ChatChannel) => Promise<void>;
  externalDraft?: string | null;
  onConsumeExternalDraft?: () => void;
}

const STARTER_PROMPTS = [
  {
    label: 'Opisz statek Mitek_1 i nową maszynę VM',
    text: 'Opisz proszę nową maszynę wirtualną na statku Mitek_1 i wbudowany model SI.',
    runAsRoot: false,
  },
  {
    label: 'Sprawdź system Linux (/root uname -a)',
    text: 'uname -a',
    runAsRoot: true,
  },
  {
    label: 'Pokaż status jądra i zasobów (/root kstatus)',
    text: 'kstatus',
    runAsRoot: true,
  },
  {
    label: 'Przetestuj swobodną rozmowę z SI',
    text: 'Cześć! Działasz na wbudowanym modelu SI w Mitek_1 — w czym możesz mi teraz pomóc?',
    runAsRoot: false,
  },
];

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso.slice(11, 19);
  }
}

export const MitekAiChatWorkspace: React.FC<MitekAiChatWorkspaceProps> = ({
  state,
  chatSending,
  subagentBusy = false,
  onSendChatMessage,
  onExecuteSubagentCommand,
  onClearChat,
  externalDraft,
  onConsumeExternalDraft,
}) => {
  const [channel, setChannel] = useState<ChatChannel>('nikola');
  const [checks, setChecks] = useState<VmAgentStatus[]>();
  const [newRelease, setNewRelease] = useState(false);
  const deployed = useRef<string | undefined>(import.meta.env.VITE_MITEK_SHA || undefined);
  const [drafts, setDrafts] = useState<Partial<Record<ChatChannel, string>>>({});
  const draft = drafts[channel] ?? '';
  const setDraft = (value: string) => setDrafts((prev) => ({ ...prev, [channel]: value }));
  const messages = withChannels(state.chatMessages).filter((m) => m.channel === channel);
  const agents = channel === 'wszyscy' ? AGENTS : [channel];
  const canRun = channel === 'nikola' || Boolean(onExecuteSubagentCommand);
  const [composerMode, setComposerMode] = useState<'chat' | 'root' | 'subagent'>('chat');
  const runAsRoot = composerMode === 'root';
  const isBusy = chatSending || subagentBusy;
  const [clearing, setClearing] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [pendingTurns, setPendingTurns] = useState<
    Array<{
      id: string;
      channel: ChatChannel;
      text: string;
      isRoot: boolean;
      modeLabel: string;
      ts: string;
    }>
  >([]);
  const endRef = useRef<HTMLDivElement | null>(null);
  const hasDraft = Object.values(drafts).some((t) => Boolean(t?.length));

  useEffect(() => {
    let active = true;
    const poll = async () => {
      if (document.hidden || !navigator.onLine) return;
      try {
        const response = await shieldFetch('/api/runtime/revision');
        if (!response.ok) return;
        const data = await response.json();
        if (!active || !data.ok) return;
        if (Array.isArray(data.vmAgents)) setChecks(data.vmAgents);
        if (!data.deployed || !/^[a-f0-9]{40}$/.test(data.revision)) return;
        deployed.current ??= data.revision;
        if (deployed.current !== data.revision) {
          setNewRelease(true);
          if (
            !chatSending &&
            !clearing &&
            !hasDraft &&
            sessionStorage.getItem('mitek:last-reload') !== data.revision
          ) {
            sessionStorage.setItem('mitek:last-reload', data.revision);
            window.location.reload();
          }
        }
      } catch {
        /* Retry after the next interval. */
      }
    };
    const timer = window.setInterval(poll, 15_000);
    document.addEventListener('visibilitychange', poll);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [chatSending, clearing, hasDraft]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (externalDraft) {
      setChannel('nikola');
      setComposerMode('chat');
      setDrafts((prev) => ({ ...prev, nikola: externalDraft }));
      onConsumeExternalDraft?.();
      textareaRef.current?.focus();
    }
  }, [externalDraft, onConsumeExternalDraft]);

  const visiblePending = pendingTurns.filter((p) => p.channel === channel);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [channel, messages.length, visiblePending.length, isBusy]);

  const handleSend = async (customText?: string, forceRoot?: boolean) => {
    const raw = (customText ?? draft).trim();
    if (!raw || clearing || isBusy) return;
    const targetChannel = channel;
    const explicitRootSyntax = /^(?:\/root\s+|root:\s*|sudo\s+|#\s*)/i.test(raw);
    const isRootIntent =
      forceRoot === true ||
      composerMode === 'root' ||
      (forceRoot !== false && explicitRootSyntax);
    const displayText =
      isRootIntent && !explicitRootSyntax ? `/root ${raw}` : raw;

    const shouldUseSubagentBridge =
      Boolean(onExecuteSubagentCommand) &&
      ((composerMode === 'subagent' && forceRoot === undefined) ||
        (isRootIntent && targetChannel !== 'nikola'));

    const pendingId = `pend-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const modeLabel = shouldUseSubagentBridge
      ? targetChannel === 'wszyscy'
        ? 'Nikola Mitek + Shadow Mitek · przetwarzanie równoległe'
        : `${NAMES[targetChannel]} · Subagent AI Studio`
      : isRootIntent
        ? `${NAMES[targetChannel]} · /root (SHADOW-KERNEL-OMEGA)`
        : `${NAMES[targetChannel]} · przetwarzanie`;

    setPendingTurns((prev) => [
      ...prev,
      {
        id: pendingId,
        channel: targetChannel,
        text: displayText,
        isRoot: isRootIntent,
        modeLabel,
        ts: new Date().toISOString(),
      },
    ]);
    if (customText === undefined) {
      setDrafts((prev) => (prev[targetChannel] === draft ? { ...prev, [targetChannel]: '' } : prev));
    }

    const restoreDraftIfEmpty = () => {
      if (customText === undefined) {
        setDrafts((prev) => (!prev[targetChannel] ? { ...prev, [targetChannel]: raw } : prev));
      }
    };

    try {
      if (shouldUseSubagentBridge && onExecuteSubagentCommand) {
        let ok = false;
        if (targetChannel === 'wszyscy') {
          const [r1, r2] = await Promise.all([
            onExecuteSubagentCommand({
              agentId: 'nikola',
              command: raw,
              mode: 'auto',
              runAsRoot: isRootIntent,
              postToChat: true,
              chatChannel: 'wszyscy',
            }),
            onExecuteSubagentCommand({
              agentId: 'linux_shadow_si_vm',
              command: raw,
              mode: 'auto',
              runAsRoot: isRootIntent,
              postToChat: true,
              chatChannel: 'wszyscy',
              skipUserEcho: true,
            }),
          ]);
          ok = r1.ok || r2.ok;
        } else {
          const res = await onExecuteSubagentCommand({
            agentId: targetChannel,
            command: raw,
            mode: 'auto',
            runAsRoot: isRootIntent,
            postToChat: true,
            chatChannel: targetChannel,
          });
          ok = res.ok;
        }
        if (!ok) {
          restoreDraftIfEmpty();
        }
        return;
      }

      const sent = await onSendChatMessage({
        text: raw,
        operatorName: 'Mateusz Mitek',
        targetAi: targetChannel,
        runAsRoot: (targetChannel === 'nikola' || targetChannel === 'linux_shadow_si_vm') && isRootIntent,
      });
      if (!sent.ok) {
        restoreDraftIfEmpty();
      }
    } finally {
      setPendingTurns((prev) => prev.filter((p) => p.id !== pendingId));
    }
  };

  const handleClear = async () => {
    if (clearing || isBusy) return;
    setClearing(true);
    try {
      await onClearChat(channel);
    } finally {
      setClearing(false);
    }
  };

  return (
    <section
      aria-label="Czat na wbudowanym modelu SI"
      className="flex h-full min-h-0 flex-col bg-[#0d1016] border-0 sm:border sm:border-white/10 rounded-none sm:rounded-lg overflow-hidden"
    >
      {/* Ultra-compact single-row subheader */}
      <div className="border-b border-white/10 px-2 py-1 sm:px-3.5 sm:py-1.5 shrink-0">
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0 overflow-x-auto no-scrollbar">
            <div role="group" aria-label="Kanały czatu" className="flex items-center gap-1 shrink-0">
              {CHANNELS.map((id) => {
                const shortName =
                  id === 'nikola' ? 'Nikola' : id === 'linux_shadow_si_vm' ? 'Shadow' : 'Wszyscy';
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={id === channel}
                    onClick={() => setChannel(id)}
                    className={`rounded-md px-2 py-1 sm:px-2.5 text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      id === channel
                        ? 'bg-cyan-400 text-zinc-950'
                        : 'bg-[#141821] text-zinc-300 hover:bg-[#1c222e]'
                    }`}
                  >
                    <span className="sm:hidden">{shortName}</span>
                    <span className="hidden sm:inline">{NAMES[id]}</span>
                  </button>
                );
              })}
            </div>
            <div className="hidden lg:flex items-center gap-x-2.5 text-[11px] text-zinc-400 min-w-0">
              {newRelease && (
                <span role="status" className="text-amber-300 whitespace-nowrap">
                  Nowa wersja · odświeżenie po wysłaniu szkiców
                </span>
              )}
              {agents.map((id) => {
                const vm = (checks ?? state.vmAgents)?.find((v) => v.agent === id);
                const fresh = vm && Date.now() - Date.parse(vm.checkedAt) < 12 * 60_000;
                const status =
                  !vm || !fresh
                    ? 'brak potwierdzenia'
                    : vm.status === 'online'
                      ? vm.transport.toUpperCase() + ' · online'
                      : vm.status === 'offline'
                        ? 'offline'
                        : vm.status === 'disabled'
                          ? 'wstrzymano'
                          : 'brak konfiguracji';
                const line = (
                  <>
                    <span className="font-mono text-cyan-300">{VM_NAMES[id]}</span> · {status}
                    {vm && ' · ' + formatTime(vm.checkedAt)}
                  </>
                );
                return vm?.detail ? (
                  <details key={id} className="max-w-full">
                    <summary className="cursor-pointer truncate">{line}</summary>
                    <p className="mt-1 whitespace-pre-wrap break-words">{vm.detail}</p>
                  </details>
                ) : (
                  <span key={id} className="truncate">
                    {line}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-expanded={statusOpen}
              aria-label="Pokaż status połączenia VM"
              title="Status połączenia VM"
              onClick={() => setStatusOpen((open) => !open)}
              className={`lg:hidden inline-flex h-7 w-7 items-center justify-center rounded-md border text-xs cursor-pointer ${
                statusOpen || newRelease
                  ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                  : 'border-white/10 bg-[#141821] text-zinc-300 hover:bg-[#1c222e]'
              }`}
            >
              <Info className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleClear()}
              disabled={clearing || chatSending || messages.length === 0}
              aria-label="Wyczyść kanał"
              title="Wyczyść kanał"
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/10 bg-[#141821] px-2 md:px-2.5 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] hover:border-white/20 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5 text-zinc-400" />
              <span className="hidden md:inline">{clearing ? 'Czyszczenie…' : 'Wyczyść kanał'}</span>
            </button>
          </div>
        </div>

        {statusOpen && (
          <div className="lg:hidden mt-1.5 pt-1.5 border-t border-white/10 space-y-1 text-[11px] text-zinc-400">
            {newRelease && (
              <div role="status" className="text-amber-300">
                Nowa wersja · odświeżenie po wysłaniu szkiców
              </div>
            )}
            {agents.map((id) => {
              const vm = (checks ?? state.vmAgents)?.find((v) => v.agent === id);
              const fresh = vm && Date.now() - Date.parse(vm.checkedAt) < 12 * 60_000;
              const status =
                !vm || !fresh
                  ? 'brak potwierdzenia'
                  : vm.status === 'online'
                    ? vm.transport.toUpperCase() + ' · online'
                    : vm.status === 'offline'
                      ? 'offline'
                      : vm.status === 'disabled'
                        ? 'wstrzymano'
                        : 'brak konfiguracji';
              return (
                <div key={id} className="break-words">
                  <span className="font-mono text-cyan-300">{VM_NAMES[id]}</span> · {status}
                  {vm && ' · ' + formatTime(vm.checkedAt)}
                  {vm?.detail && <p className="mt-0.5 text-zinc-500 whitespace-pre-wrap">{vm.detail}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 min-h-0 overflow-y-auto scroll-touch-y px-1.5 py-2 sm:px-4 sm:py-3">
        {messages.length === 0 && visiblePending.length === 0 ? (
          <div className="mx-auto max-w-2xl py-10 space-y-6">
            <div className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-zinc-100">
                {channel === 'wszyscy' ? 'Nikola Mitek i Shadow Mitek' : NAMES[channel]}
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-prose">
                {channel === 'wszyscy'
                  ? 'Obie SI dostaną tę wiadomość i historię wspólnego kanału. Każda odpowie osobno.'
                  : 'Prywatna rozmowa. Stan połączenia z maszyną widać nad czatem.'}
              </p>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {STARTER_PROMPTS.filter((item) => canRun || !item.runAsRoot).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => void handleSend(item.text, item.runAsRoot)}
                  className="text-left rounded-lg border border-white/10 bg-[#12161f] px-4 py-3 text-xs text-zinc-200 hover:border-cyan-400/50 hover:bg-[#161c28] transition-colors cursor-pointer"
                >
                  <div className="font-medium text-zinc-100">{item.label}</div>
                  <div className="mt-1 font-mono text-[11px] text-zinc-400 truncate">
                    {item.runAsRoot ? `/root ${item.text}` : item.text}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[1440px] space-y-2 sm:space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const terminalWidgets = (msg.widgets ?? []).filter((w) => w.kind === 'terminal');

              return (
                <article
                  key={msg.id}
                  className={`rounded-lg sm:rounded-xl border px-2.5 py-2 sm:px-4 sm:py-3 ${
                    isUser
                      ? 'border-cyan-500/30 bg-[#111924] ml-auto max-w-[96%] sm:max-w-[82%]'
                      : 'border-white/10 bg-[#11141b] mr-auto w-full sm:w-auto sm:max-w-[94%]'
                  }`}
                >
                  <header className="mb-1 flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs text-zinc-400">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                      <span className="font-semibold text-zinc-100">
                        {isUser ? msg.senderName || 'Mateusz Mitek' : msg.senderName || 'Nikola Mitek'}
                      </span>
                      {!isUser && msg.sourceLabel && <span className="truncate">{msg.sourceLabel}</span>}
                      {!isUser && msg.vllmMeta?.model && (
                        <>
                          <span aria-hidden="true" className="hidden sm:inline">·</span>
                          <span className="hidden sm:inline font-mono text-zinc-400">{msg.vllmMeta.model}</span>
                        </>
                      )}
                    </div>
                    <time className="font-mono tabular-nums text-[10px] sm:text-[11px] text-zinc-500 shrink-0">
                      {formatTime(msg.ts)}
                    </time>
                  </header>

                  <div className="text-zinc-100 max-w-none">
                    <RichMarkdownRenderer
                      content={msg.content}
                      className="text-[14.5px] sm:text-[16px] leading-[1.58] sm:leading-[1.65]"
                    />
                  </div>

                  {terminalWidgets.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                      {terminalWidgets.map((tw) =>
                        tw.kind === 'terminal' ? (
                          <div key={tw.id} className="font-mono text-xs">
                            <div className="text-zinc-400 mb-1.5">
                              {tw.executedAs}@Mitek_1:~# {tw.command} · exit {tw.exitCode}
                            </div>
                            <pre className="max-h-72 overflow-auto rounded-lg bg-[#07090d] p-3 text-[12px] leading-relaxed text-zinc-200 border border-white/8">
                              {tw.lines.map((l) => l.text).join('\n')}
                            </pre>
                          </div>
                        ) : null,
                      )}
                    </div>
                  )}
                </article>
              );
            })}

            {visiblePending.map((pending) => (
              <React.Fragment key={pending.id}>
                <article className="rounded-lg sm:rounded-xl border border-cyan-500/40 bg-[#111924] px-2.5 py-2 sm:px-4 sm:py-3 ml-auto max-w-[96%] sm:max-w-[82%]">
                  <header className="mb-1 flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs text-zinc-400">
                    <span className="font-semibold text-zinc-100">
                      {pending.isRoot ? 'Mateusz Mitek (root)' : 'Mateusz Mitek'}
                    </span>
                    <time className="font-mono tabular-nums text-[10px] sm:text-[11px] text-cyan-300">
                      {formatTime(pending.ts)} · wysłano
                    </time>
                  </header>
                  <div className="text-[14.5px] sm:text-[16px] leading-[1.58] text-zinc-100 break-words whitespace-pre-wrap">
                    {pending.text}
                  </div>
                </article>
                <div
                  role="status"
                  className="rounded-xl border border-cyan-400/25 bg-[#11141b] px-3.5 py-2.5 text-xs text-cyan-200 max-w-lg"
                >
                  Przetwarzanie na żywo: {pending.modeLabel}…
                </div>
              </React.Fragment>
            ))}

            {isBusy && visiblePending.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-[#11141b] px-4 py-3 text-xs text-zinc-400 max-w-md">
                {composerMode === 'subagent'
                  ? 'Przetwarzanie polecenia przez Subagenta AI Studio…'
                  : 'Oczekiwanie na odpowiedź…'}
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Compact Single-Row Mode + Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="border-t border-white/10 bg-[#0b0d12] px-2 py-1.5 sm:px-3.5 sm:py-2 space-y-1.5 shrink-0"
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div
            role="group"
            aria-label="Tryb wiadomości"
            className="inline-flex flex-nowrap items-center gap-0.5 overflow-x-auto no-scrollbar rounded-md bg-[#141821] p-0.5 border border-white/8 max-w-full"
          >
            <button
              type="button"
              onClick={() => setComposerMode('chat')}
              className={`px-2 py-1 sm:px-2.5 text-[11px] sm:text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                composerMode === 'chat'
                  ? 'bg-cyan-400 text-zinc-950 font-semibold'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <span className="sm:hidden">Czat</span>
              <span className="hidden sm:inline">Rozmowa z SI</span>
            </button>
            {onExecuteSubagentCommand && (
              <button
                type="button"
                onClick={() => setComposerMode('subagent')}
                className={`inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 text-[11px] sm:text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  composerMode === 'subagent'
                    ? 'bg-cyan-400 text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Bot className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Subagent</span>
                <span className="hidden sm:inline">Subagent AI Studio</span>
              </button>
            )}
            <button
              type="button"
              disabled={!canRun}
              hidden={!canRun}
              onClick={() => setComposerMode('root')}
              className={`inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 text-[11px] sm:text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                composerMode === 'root'
                  ? 'bg-cyan-400 text-zinc-950 font-semibold'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Terminal className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">/root</span>
              <span className="hidden sm:inline">Polecenie /root</span>
            </button>
          </div>

          <span className="hidden md:inline text-[11px] text-zinc-500 whitespace-nowrap shrink-0">
            Enter wysyła · Shift+Enter nowa linia
          </span>
        </div>

        <div className="flex items-end gap-1.5 sm:gap-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={
              composerMode === 'subagent'
                ? `Polecenie dla ${channel === 'wszyscy' ? 'Nikoli i Shadow' : NAMES[channel]}…`
                : runAsRoot
                  ? 'Polecenie Linuxa /root…'
                  : `Wiadomość · ${NAMES[channel]}…`
            }
            aria-label="Wiadomość"
            className="min-w-0 flex-1 min-h-[38px] sm:min-h-[42px] max-h-32 resize-y rounded-lg border border-white/12 bg-[#11141b] px-2.5 py-2 sm:px-3 text-[14.5px] sm:text-[15px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-400"
          />

          <button
            type="submit"
            disabled={clearing || isBusy || !draft.trim()}
            aria-label={isBusy ? 'Przetwarzanie' : 'Wyślij'}
            className="inline-flex h-[38px] sm:h-[42px] items-center justify-center gap-1.5 rounded-lg bg-cyan-400 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{isBusy ? 'Przetwarzanie…' : 'Wyślij'}</span>
          </button>
        </div>
      </form>
    </section>
  );
};
