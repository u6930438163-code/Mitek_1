import React, { useState } from 'react';
import { Bot, Play, ShieldCheck } from 'lucide-react';
import {
  formatTime,
  type AgentSummary,
  type AuditReport,
  type ExecutionRecord,
} from '../types';

interface SubagentsViewProps {
  agents: AgentSummary[];
  executions: ExecutionRecord[];
  lastAudit: AuditReport | null;
  busy: boolean;
  onExecute: (target: 'nikola' | 'linux_shadow_si_vm' | 'both', command: string, postToChat: boolean) => Promise<void>;
  onRunAudit: () => Promise<void>;
}

const QUICK_COMMANDS = [
  'sysinfo',
  'audit',
  'files',
  'github',
  'cloudflare',
  'uname -a',
  'free -h',
  'df -h',
];

export const SubagentsView: React.FC<SubagentsViewProps> = ({
  agents,
  executions,
  lastAudit,
  busy,
  onExecute,
  onRunAudit,
}) => {
  const [target, setTarget] = useState<'nikola' | 'linux_shadow_si_vm' | 'both'>('both');
  const [command, setCommand] = useState('');
  const [postToChat, setPostToChat] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = command.trim();
    if (!cmd || busy) return;
    setCommand('');
    await onExecute(target, cmd, postToChat);
  };

  return (
    <div className="h-full overflow-y-auto scroll-touch-y space-y-5 pr-1">
      {/* Agent Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="rounded-xl border border-white/10 bg-[#0d1016] p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-base font-semibold text-zinc-100 flex items-center gap-2">
                  <Bot className="h-4 w-4 text-cyan-400 shrink-0" />
                  <span>{agent.name}</span>
                </h2>
                <p className="text-xs text-zinc-400">{agent.role}</p>
              </div>
              <span className={`text-xs font-medium shrink-0 ${agent.shellAvailable ? 'text-emerald-400' : 'text-zinc-500'}`}>
                Narzędzia gotowe
              </span>
            </div>

            <div className="text-xs text-zinc-400 space-y-1 border-t border-white/8 pt-3">
              <div className="flex justify-between gap-2">
                <span>Silnik rozmowy SI</span>
                <span className={agent.aiAvailable ? 'font-mono text-cyan-300' : 'text-amber-300'}>
                  {agent.aiModelLabel}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Wykonane zadania</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {agent.totalExecutions} · {formatTime(agent.lastExecutedAt)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dual Audit Mission */}
      <section className="rounded-xl border border-white/10 bg-[#0d1016] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="font-display text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Wspólny audyt systemu (Nikola Mitek + Shadow Mitek)</span>
            </h3>
            <p className="text-xs text-zinc-400">
              Sprawdza rzeczywisty host Linux, zabezpieczenia logowania, klucz Gemini API, repozytorium, GitHub i Cloudflare.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onRunAudit()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-300 disabled:opacity-45 whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{busy ? 'Sprawdzanie…' : 'Uruchom audyt'}</span>
          </button>
        </div>

        {lastAudit && (
          <div className="divide-y divide-white/8 border-t border-white/8">
            {lastAudit.checks.map((c) => (
              <div key={c.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-medium text-zinc-100">
                    {c.label} <span className="text-zinc-500 font-normal">· {c.owner}</span>
                  </div>
                  <div className="text-zinc-400 break-words">{c.detail}</div>
                </div>
                <span className={`font-mono font-semibold shrink-0 ${c.ok ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {c.ok ? 'OK' : 'UWAGA'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Command Runner */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-xl border border-white/10 bg-[#0d1016] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Cel polecenia" className="inline-flex flex-wrap gap-1 rounded-lg bg-[#090b10] p-1">
            {(
              [
                { id: 'both', label: 'Obaj (Nikola + Shadow)' },
                { id: 'nikola', label: 'Nikola Mitek' },
                { id: 'linux_shadow_si_vm', label: 'Shadow Mitek' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTarget(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  target === opt.id
                    ? 'bg-cyan-400 text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={postToChat}
              onChange={(e) => setPostToChat(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Zapisz wynik na czacie</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              disabled={busy}
              onClick={() => void onExecute(target, cmd, postToChat)}
              className="rounded-md border border-white/10 bg-[#121620] px-2.5 py-1.5 font-mono text-xs text-zinc-300 hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-40 cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>

        <div className="flex gap-2.5">
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Wpisz polecenie (np. sysinfo, files server, read package.json, ls -la)…"
            aria-label="Polecenie dla subagenta"
            className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#090b10] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={busy || !command.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 whitespace-nowrap cursor-pointer"
          >
            <Play className="h-4 w-4" />
            <span>Wykonaj</span>
          </button>
        </div>
      </form>

      {/* Execution History */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-zinc-300">
          Dziennik wykonanych zadań ({executions.length})
        </h3>
        {executions.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#0d1016] p-6 text-center text-xs text-zinc-400">
            Brak wykonanych zadań. Uruchom polecenie powyżej lub wspólny audyt.
          </div>
        ) : (
          <div className="space-y-2.5">
            {executions.map((rec) => (
              <article key={rec.id} className="rounded-xl border border-white/10 bg-[#0d1016] p-4 space-y-2">
                <header className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-zinc-100">{rec.agentName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-cyan-300">{rec.command}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{rec.engine}</span>
                  </div>
                  <span className="font-mono tabular-nums">
                    <span className={rec.ok ? 'text-emerald-400' : 'text-amber-300'}>
                      exit {rec.exitCode}
                    </span>
                    {' · '}
                    {rec.durationMs} ms · {formatTime(rec.ts)}
                  </span>
                </header>
                <pre className="max-h-56 overflow-auto rounded-lg border border-white/8 bg-[#07090d] p-3 font-mono text-xs leading-relaxed text-zinc-200 whitespace-pre-wrap break-words">
                  {rec.output}
                </pre>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
