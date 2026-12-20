import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bot, MessageSquare, Send, Terminal, Trash2 } from 'lucide-react';
import {
  CHANNEL_LABELS,
  formatTime,
  type AgentSummary,
  type ChatChannel,
  type ChatMessage,
  type ChatMode,
} from '../types';

interface ChatViewProps {
  messages: ChatMessage[];
  agents: AgentSummary[];
  busy: boolean;
  onSend: (channel: ChatChannel, text: string, mode: ChatMode) => Promise<boolean>;
  onClearChannel: (channel: ChatChannel) => Promise<void>;
}

const STARTERS: Array<{ label: string; text: string; mode: ChatMode }> = [
  { label: 'Diagnostyka systemu Linux', text: 'sysinfo', mode: 'subagent' },
  { label: 'Audyt systemu i bezpieczeństwa', text: 'audit', mode: 'subagent' },
  { label: 'Lista plików projektu', text: 'files', mode: 'subagent' },
  { label: 'Status GitHub (Mitek_1)', text: 'github', mode: 'subagent' },
];

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  agents,
  busy,
  onSend,
  onClearChannel,
}) => {
  const [channel, setChannel] = useState<ChatChannel>('nikola');
  const [mode, setMode] = useState<ChatMode>('subagent');
  const [drafts, setDrafts] = useState<Partial<Record<ChatChannel, string>>>({});
  const endRef = useRef<HTMLDivElement>(null);

  const draft = drafts[channel] ?? '';
  const visible = messages.filter((m) => m.channel === channel);
  const aiAvailable = agents.some((a) => a.aiAvailable);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [channel, visible.length, busy]);

  const submit = async (customText?: string, customMode?: ChatMode) => {
    const text = (customText ?? draft).trim();
    const effectiveMode = customMode ?? mode;
    if (!text || busy) return;
    if (customText === undefined) {
      setDrafts((prev) => ({ ...prev, [channel]: '' }));
    }
    const ok = await onSend(channel, text, effectiveMode);
    if (!ok && customText === undefined) {
      setDrafts((prev) => ({ ...prev, [channel]: prev[channel] || text }));
    }
  };

  return (
    <section
      aria-label="Czat Nikola Mitek i Shadow Mitek"
      className="flex h-full min-h-0 flex-col bg-[#0d1016] border border-white/10 rounded-xl overflow-hidden"
    >
      {/* Channel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-4 min-w-0">
          <div role="group" aria-label="Kanał rozmowy" className="flex flex-wrap gap-1 bg-[#090b10] p-1 rounded-lg">
            {(['nikola', 'linux_shadow_si_vm', 'wszyscy'] as ChatChannel[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={channel === id}
                onClick={() => setChannel(id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  channel === id
                    ? 'bg-cyan-400 text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {CHANNEL_LABELS[id]}
              </button>
            ))}
          </div>

          <span className="text-xs text-zinc-400 truncate">
            {aiAvailable
              ? `Gemini API aktywne (${agents[0]?.aiModelLabel})`
              : 'Rozmowa SI wymaga GEMINI_API_KEY w Settings → Secrets · Subagent i Terminal działają od razu'}
          </span>
        </div>

        <button
          type="button"
          disabled={busy || visible.length === 0}
          onClick={() => void onClearChannel(channel)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141821] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white hover:border-white/20 disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Wyczyść kanał</span>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto scroll-touch-y px-4 py-4">
        {visible.length === 0 ? (
          <div className="mx-auto max-w-2xl py-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-semibold text-zinc-100">
                {channel === 'wszyscy' ? 'Kanał wspólny: Nikola Mitek i Shadow Mitek' : CHANNEL_LABELS[channel]}
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                {channel === 'wszyscy'
                  ? 'Każde polecenie lub wiadomość trafi niezależnie do Nikoli Mitek i Shadow Mitek.'
                  : 'Wybierz gotowe zadanie poniżej lub wpisz polecenie Linuxa albo wiadomość.'}
              </p>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {STARTERS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  disabled={busy}
                  onClick={() => void submit(s.text, s.mode)}
                  className="text-left rounded-lg border border-white/10 bg-[#121620] px-4 py-3 hover:border-cyan-400/50 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-zinc-100">{s.label}</div>
                  <div className="mt-1 font-mono text-[11px] text-cyan-300">{s.text}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-5xl space-y-3">
            {visible.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <article
                  key={msg.id}
                  className={`rounded-xl border px-4 py-3 ${
                    isUser
                      ? 'border-cyan-500/30 bg-[#111924] ml-auto max-w-[90%] sm:max-w-[78%]'
                      : msg.isError
                        ? 'border-amber-500/35 bg-[#1b1510] mr-auto max-w-[96%] sm:max-w-[90%]'
                        : 'border-white/10 bg-[#11151d] mr-auto max-w-[96%] sm:max-w-[90%]'
                  }`}
                >
                  <header className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-semibold text-zinc-100">{msg.senderName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-cyan-300/90">{msg.engine}</span>
                      {typeof msg.exitCode === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={msg.exitCode === 0 ? 'text-emerald-400 font-mono' : 'text-amber-300 font-mono'}>
                            exit {msg.exitCode}
                          </span>
                        </>
                      )}
                      {typeof msg.durationMs === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{msg.durationMs} ms</span>
                        </>
                      )}
                    </div>
                    <time className="font-mono tabular-nums text-[11px] text-zinc-500">
                      {formatTime(msg.ts)}
                    </time>
                  </header>

                  <div className="text-sm leading-relaxed text-zinc-100 [&_pre]:mt-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-white/8 [&_pre]:bg-[#07090d] [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:leading-relaxed [&_code]:font-mono [&_code]:text-cyan-200 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_p+p]:mt-2">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>
                </article>
              );
            })}
            {busy && (
              <div role="status" className="text-xs text-cyan-300 px-1 py-1">
                Przetwarzanie odpowiedzi…
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="border-t border-white/10 bg-[#0b0d12] px-4 py-3 space-y-2.5 shrink-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Tryb wysyłania" className="inline-flex flex-wrap gap-1 rounded-lg bg-[#141821] p-1">
            {(
              [
                { id: 'subagent', label: 'Subagent', Icon: Bot },
                { id: 'shell', label: 'Terminal Linux', Icon: Terminal },
                { id: 'chat', label: 'Rozmowa SI', Icon: MessageSquare },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  mode === id
                    ? 'bg-cyan-400 text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <span className="hidden sm:inline text-[11px] text-zinc-500">
            Enter wysyła · Shift+Enter nowa linia
          </span>
        </div>

        <div className="flex items-end gap-2.5">
          <textarea
            rows={1}
            value={draft}
            onChange={(e) => setDrafts((prev) => ({ ...prev, [channel]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            placeholder={
              mode === 'subagent'
                ? `Polecenie dla ${CHANNEL_LABELS[channel]} (np. sysinfo, audit, files, github, cloudflare)…`
                : mode === 'shell'
                  ? 'Polecenie Linux (np. uname -a, ls -la, free -h, df -h)…'
                  : `Napisz do ${CHANNEL_LABELS[channel]}…`
            }
            aria-label="Treść wiadomości"
            className="min-w-0 flex-1 min-h-[44px] max-h-36 resize-y rounded-lg border border-white/12 bg-[#11151d] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="inline-flex h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>Wyślij</span>
          </button>
        </div>
      </form>
    </section>
  );
};
