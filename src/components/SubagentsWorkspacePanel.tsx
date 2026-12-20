import React, { useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Link2,
  MessageSquare,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import type {
  SubagentAgentId,
  SubagentCommandExecutionRecord,
  SubagentNikolaStatusPayload,
} from '../types/transmission';

type SubagentTarget = 'nikola' | 'linux_shadow_si_vm' | 'both';

interface SubagentsWorkspacePanelProps {
  nikolaStatus: SubagentNikolaStatusPayload | null;
  shadowStatus: SubagentNikolaStatusPayload | null;
  subagentBusy: boolean;
  onRefreshStatus: (agentId?: SubagentAgentId) => Promise<void>;
  onConnectNikola: (postToChat?: boolean) => Promise<{
    ok: boolean;
    execution?: SubagentCommandExecutionRecord;
    error?: string;
  }>;
  onConnectShadow: (postToChat?: boolean) => Promise<{
    ok: boolean;
    execution?: SubagentCommandExecutionRecord;
    error?: string;
  }>;
  onConnectBoth: (postToChat?: boolean) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  onRunHardeningMission: (options?: {
    rotateKeys?: boolean;
    postToChat?: boolean;
  }) => Promise<{
    ok: boolean;
    missionId?: string;
    completedAt?: string;
    durationMs?: number;
    rotatedKeys?: boolean;
    checks?: Array<{
      id: string;
      owner: string;
      label: string;
      ok: boolean;
      detail: string;
    }>;
    executions?: {
      nikola: SubagentCommandExecutionRecord;
      shadow: SubagentCommandExecutionRecord;
    };
    error?: string;
  }>;
  onExecuteCommand: (payload: {
    agentId?: SubagentAgentId;
    command: string;
    mode?: 'auto' | 'ai' | 'direct';
    runAsRoot?: boolean;
    postToChat?: boolean;
    skipUserEcho?: boolean;
  }) => Promise<{
    ok: boolean;
    execution?: SubagentCommandExecutionRecord;
    error?: string;
  }>;
  onOpenChat: () => void;
  onOpenTerminal: () => void;
}

const QUICK_PROJECT_COMMANDS: Array<{ label: string; command: string; mode: 'auto' | 'direct' }> = [
  { label: '/root kstatus', command: '/root kstatus', mode: 'auto' },
  { label: '/root optymalizuj system', command: '/root optymalizuj system', mode: 'auto' },
  { label: 'ls src', command: 'ls src', mode: 'direct' },
  { label: 'host_info', command: 'host_info', mode: 'direct' },
  { label: 'cloudflare_status', command: 'cloudflare_status', mode: 'direct' },
  { label: 'list_endpoints', command: 'list_endpoints', mode: 'direct' },
  { label: 'status', command: 'status', mode: 'direct' },
  { label: 'verify_vault', command: 'verify_vault', mode: 'direct' },
  { label: 'github_sync', command: 'github_sync', mode: 'direct' },
];

function formatTime(iso: string | null | undefined): string {
  if (!iso) return 'brak';
  try {
    return new Date(iso).toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const SubagentsWorkspacePanel: React.FC<SubagentsWorkspacePanelProps> = ({
  nikolaStatus,
  shadowStatus,
  subagentBusy,
  onRefreshStatus,
  onConnectNikola,
  onConnectShadow,
  onConnectBoth,
  onRunHardeningMission,
  onExecuteCommand,
  onOpenChat,
  onOpenTerminal,
}) => {
  const [target, setTarget] = useState<SubagentTarget>('both');
  const [mode, setMode] = useState<'auto' | 'direct' | 'ai'>('auto');
  const [command, setCommand] = useState('');
  const [runAsRoot, setRunAsRoot] = useState(false);
  const [postToChat, setPostToChat] = useState(true);
  const [rotateKeysOnHarden, setRotateKeysOnHarden] = useState(false);
  const [hardeningReport, setHardeningReport] = useState<{
    missionId: string;
    completedAt: string;
    durationMs: number;
    rotatedKeys: boolean;
    checks: Array<{
      id: string;
      owner: string;
      label: string;
      ok: boolean;
      detail: string;
    }>;
  } | null>(null);
  const [localResults, setLocalResults] = useState<SubagentCommandExecutionRecord[]>([]);
  const [pendingCommands, setPendingCommands] = useState<
    Array<{ id: string; command: string; targetLabel: string; ts: string }>
  >([]);

  const combinedHistory = useMemo(() => {
    const merged = [
      ...localResults,
      ...(nikolaStatus?.recentExecutions ?? []),
      ...(shadowStatus?.recentExecutions ?? []),
    ];
    const seen = new Set<string>();
    const unique: SubagentCommandExecutionRecord[] = [];
    for (const item of merged) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      unique.push(item);
    }
    return unique.sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts)).slice(0, 20);
  }, [localResults, nikolaStatus?.recentExecutions, shadowStatus?.recentExecutions]);

  const runCommand = async (rawCommand: string, overrideMode?: 'auto' | 'direct' | 'ai') => {
    const trimmed = rawCommand.trim();
    if (!trimmed || subagentBusy) return;
    const effectiveMode = overrideMode ?? mode;
    const pendingId = `subpend-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const targetLabel =
      target === 'both'
        ? 'Nikola Mitek + Shadow Mitek'
        : target === 'nikola'
          ? 'Nikola Mitek'
          : 'Shadow Mitek';
    setPendingCommands((prev) => [
      { id: pendingId, command: trimmed, targetLabel, ts: new Date().toISOString() },
      ...prev,
    ]);

    try {
      if (target === 'both') {
        const [nikolaRes, shadowRes] = await Promise.all([
          onExecuteCommand({
            agentId: 'nikola',
            command: trimmed,
            mode: effectiveMode,
            runAsRoot,
            postToChat,
          }),
          onExecuteCommand({
            agentId: 'linux_shadow_si_vm',
            command: trimmed,
            mode: effectiveMode,
            runAsRoot,
            postToChat,
            skipUserEcho: true,
          }),
        ]);
        const added = [shadowRes.execution, nikolaRes.execution].filter(
          (rec): rec is SubagentCommandExecutionRecord => Boolean(rec)
        );
        if (added.length > 0) {
          setLocalResults((prev) => [...added, ...prev].slice(0, 20));
        }
        return;
      }

      const res = await onExecuteCommand({
        agentId: target,
        command: trimmed,
        mode: effectiveMode,
        runAsRoot,
        postToChat,
      });
      if (res.execution) {
        setLocalResults((prev) => [res.execution!, ...prev].slice(0, 20));
      }
    } finally {
      setPendingCommands((prev) => prev.filter((p) => p.id !== pendingId));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = command.trim();
    if (!cmd) return;
    setCommand('');
    await runCommand(cmd);
  };

  const renderAgentCard = (
    label: string,
    agentId: 'nikola' | 'linux_shadow_si_vm',
    status: SubagentNikolaStatusPayload | null,
    onConnect: () => void
  ) => {
    const connected = Boolean(status?.active && status?.launched);
    const channels = status?.connectedChannels ?? [];
    const toolsCount = status?.tools?.length ?? 6;
    return (
      <div className="rounded-xl border border-white/10 bg-[#11151e] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-cyan-400 shrink-0" />
              <h3 className="font-display text-sm font-semibold text-zinc-100">{label}</h3>
            </div>
            <p className="font-mono text-[11px] text-zinc-400 truncate">
              {status?.id ?? (agentId === 'nikola' ? 'nikola-aistudio-subagent' : 'linux-vm-rhythm-subagent')}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-mono font-medium ${
              connected
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {connected ? 'Podłączony' : 'Oczekuje'}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-[#0b0e15] border border-white/6 px-2.5 py-2">
            <dt className="text-[11px] text-zinc-400">Narzędzia AI Studio</dt>
            <dd className="font-mono text-zinc-100 mt-0.5">{toolsCount} / 6 aktywnych</dd>
          </div>
          <div className="rounded-lg bg-[#0b0e15] border border-white/6 px-2.5 py-2">
            <dt className="text-[11px] text-zinc-400">Wykonane polecenia</dt>
            <dd className="font-mono tabular-nums text-zinc-100 mt-0.5">
              {status?.totalExecutions ?? 0} · {formatTime(status?.lastExecutedAt)}
            </dd>
          </div>
        </dl>

        {channels.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {channels.map((ch) => (
              <span
                key={ch.id}
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${
                  ch.connected
                    ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
                    : 'border-white/10 bg-white/5 text-zinc-400'
                }`}
              >
                {ch.id} ({ch.executionsCount})
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            disabled={subagentBusy}
            onClick={onConnect}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-45 cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" />
            Połącz i sprawdź
          </button>
          <button
            type="button"
            onClick={() => setTarget(agentId)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              target === agentId
                ? 'border-cyan-400 bg-cyan-400 text-zinc-950 font-semibold'
                : 'border-white/10 bg-[#141821] text-zinc-300 hover:bg-[#1c222e]'
            }`}
          >
            Wybierz do poleceń
          </button>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Subagenci AI Studio Nikola Mitek i Shadow Mitek"
      className="flex h-full min-h-0 flex-col bg-[#0d1016] border border-white/10 rounded-lg overflow-hidden"
    >
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-1.5 sm:px-4 shrink-0">
        <h2 className="font-display text-sm sm:text-base font-semibold text-zinc-100 truncate">
          Subagenci · Nikola Mitek &amp; Shadow Mitek
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={subagentBusy}
            onClick={() => void onConnectBoth(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-2.5 py-1 text-xs font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" />
            Połącz obu
          </button>
          <button
            type="button"
            disabled={subagentBusy}
            onClick={() => void onRefreshStatus()}
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#141821] px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] disabled:opacity-45 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Odśwież
          </button>
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#141821] px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Czat SI
          </button>
          <button
            type="button"
            onClick={onOpenTerminal}
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#141821] px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] cursor-pointer"
          >
            <Terminal className="h-3.5 w-3.5" />
            Terminal
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto scroll-touch-y p-2.5 sm:p-3.5 space-y-3">
        {/* Dual Subagent Status Cards */}
        <details className="rounded-lg border border-white/10 bg-[#11151e] px-3 py-2">
          <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-200">
            <span className="font-medium">
              Stan subagentów: Nikola ({nikolaStatus?.active ? 'Podłączony' : 'Oczekuje'} · {nikolaStatus?.totalExecutions ?? 0}) · Shadow ({shadowStatus?.active ? 'Podłączony' : 'Oczekuje'} · {shadowStatus?.totalExecutions ?? 0})
            </span>
            <span className="text-[11px] text-zinc-400">Rozwiń karty</span>
          </summary>
          <div className="grid gap-3 md:grid-cols-2 pt-3">
            {renderAgentCard('Nikola Mitek', 'nikola', nikolaStatus, () => {
              void onConnectNikola(true);
            })}
            {renderAgentCard('Shadow Mitek', 'linux_shadow_si_vm', shadowStatus, () => {
              void onConnectShadow(true);
            })}
          </div>
        </details>

        {/* Dual-Subagent Security Hardening Mission */}
        <div className="rounded-xl border border-emerald-500/25 bg-[#0f1719] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="font-display text-sm font-semibold text-zinc-100 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                Misja Ochronna · Nikola Mitek &amp; Shadow Mitek
              </h3>
              <p className="text-xs text-zinc-400">
                Wspólna weryfikacja kryptosejfu QVAULT-2.0, tarczy antypodsłuchowej, punktów końcowych i hostingu Cloudflare Workers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rotateKeysOnHarden}
                  onChange={(e) => setRotateKeysOnHarden(e.target.checked)}
                  className="accent-emerald-400"
                />
                <span>Rotuj klucze HMAC</span>
              </label>
              <button
                type="button"
                disabled={subagentBusy}
                onClick={async () => {
                  const res = await onRunHardeningMission({
                    rotateKeys: rotateKeysOnHarden,
                    postToChat,
                  });
                  if (res.ok && res.checks) {
                    setHardeningReport({
                      missionId: res.missionId ?? 'hardening',
                      completedAt: res.completedAt ?? new Date().toISOString(),
                      durationMs: res.durationMs ?? 1,
                      rotatedKeys: Boolean(res.rotatedKeys),
                      checks: res.checks,
                    });
                    const added = [res.executions?.shadow, res.executions?.nikola].filter(
                      (rec): rec is SubagentCommandExecutionRecord => Boolean(rec)
                    );
                    if (added.length > 0) {
                      setLocalResults((prev) => [...added, ...prev].slice(0, 16));
                    }
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-300 disabled:opacity-45 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {subagentBusy ? 'Zabezpieczanie…' : 'Uruchom maksymalne zabezpieczenie'}
              </button>
            </div>
          </div>

          {hardeningReport && (
            <div className="grid gap-2 sm:grid-cols-2 pt-1">
              {hardeningReport.checks.map((check) => (
                <div
                  key={check.id}
                  className="rounded-lg border border-white/8 bg-[#090d11] px-3 py-2 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-zinc-100">{check.label}</span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        check.ok ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {check.ok ? 'OK' : 'UWAGA'}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    <span className="text-cyan-300/90 font-mono">{check.owner}</span> · {check.detail}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Command Runner */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-xl border border-white/10 bg-[#11151e] p-4 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Wybór subagenta do przetwarzania poleceń"
              className="inline-flex flex-wrap items-center rounded-lg bg-[#090c12] p-1 border border-white/8 gap-1"
            >
              {(
                [
                  { id: 'nikola', label: 'Nikola Mitek' },
                  { id: 'linux_shadow_si_vm', label: 'Shadow Mitek' },
                  { id: 'both', label: 'Obaj (Nikola + Shadow)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTarget(opt.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    target === opt.id
                      ? 'bg-cyan-400 text-zinc-950 font-semibold'
                      : 'text-zinc-300 hover:text-zinc-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
              <select
                aria-label="Tryb przetwarzania"
                value={mode}
                onChange={(e) => setMode(e.target.value as 'auto' | 'direct' | 'ai')}
                className="rounded-lg border border-white/10 bg-[#090c12] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-cyan-400 focus:outline-none"
              >
                <option value="auto">Auto (Narzędzia + SI)</option>
                <option value="direct">Bezpośrednie narzędzia</option>
                <option value="ai">Pętla AI Studio</option>
              </select>

              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={runAsRoot}
                  onChange={(e) => setRunAsRoot(e.target.checked)}
                  className="accent-cyan-400"
                />
                <span>/root</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={postToChat}
                  onChange={(e) => setPostToChat(e.target.checked)}
                  className="accent-cyan-400"
                />
                <span>Wyślij wynik na czat</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROJECT_COMMANDS.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={subagentBusy}
                onClick={() => void runCommand(item.command, item.mode)}
                className="rounded-md border border-white/10 bg-[#090c12] px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-45 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-end gap-2.5">
            <input
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder={
                target === 'both'
                  ? 'Wpisz polecenie projektu AI Studio dla Nikoli Mitek i Shadow Mitek (np. ls src, host_info, status)…'
                  : target === 'nikola'
                    ? 'Wpisz polecenie projektu dla Subagenta Nikola Mitek…'
                    : 'Wpisz polecenie projektu dla Subagenta Shadow Mitek…'
              }
              aria-label="Polecenie dla subagenta AI Studio"
              className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#090c12] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={subagentBusy || !command.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              {subagentBusy ? 'Przetwarzanie…' : 'Wykonaj'}
            </button>
          </div>
        </form>

        {/* Execution History */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5 text-cyan-400" />
              Dziennik przetworzonych poleceń ({combinedHistory.length})
            </h3>
          </div>

          {pendingCommands.length === 0 && combinedHistory.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#11151e] p-5 text-center text-xs text-zinc-400">
              Brak zarejestrowanych poleceń. Uruchom szybkie polecenie powyżej, aby przetestować Subagenta Nikola Mitek i Shadow Mitek.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingCommands.map((p) => (
                <article
                  key={p.id}
                  role="status"
                  className="rounded-xl border border-cyan-400/35 bg-[#101824] p-3.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-cyan-200 font-semibold">{p.targetLabel}</span>
                    <span className="font-mono text-[11px] text-cyan-300">
                      {formatTime(p.ts)} · przetwarzanie…
                    </span>
                  </div>
                  <div className="font-mono text-[13px] sm:text-sm text-zinc-100 break-words">
                    {p.command}
                  </div>
                </article>
              ))}
              {combinedHistory.map((rec) => {
                const isNikola = rec.agentId === 'nikola';
                return (
                  <article
                    key={rec.id}
                    className="rounded-xl border border-white/10 bg-[#11151e] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            isNikola
                              ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
                              : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                          }`}
                        >
                          {isNikola ? 'Nikola Mitek' : 'Shadow Mitek'}
                        </span>
                        <span className="font-mono text-zinc-100 text-[13px]">{rec.command}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400 tabular-nums">
                        <span className={rec.status === 'ok' ? 'text-emerald-400' : 'text-rose-400'}>
                          {rec.status === 'ok' ? 'OK' : 'BŁĄD'}
                        </span>
                        <span>· {rec.latencyMs} ms</span>
                        <span>· {formatTime(rec.ts)}</span>
                      </div>
                    </div>

                    {rec.toolCalls.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {rec.toolCalls.map((tc) => (
                          <span
                            key={tc.id}
                            className="rounded border border-white/10 bg-[#090c12] px-2 py-0.5 font-mono text-[11px] text-zinc-300"
                          >
                            {tc.toolName}
                          </span>
                        ))}
                      </div>
                    )}

                    <pre className="max-h-72 overflow-auto rounded-lg border border-white/8 bg-[#080b10] p-3 font-mono text-[13px] sm:text-[13.5px] leading-relaxed text-zinc-100 whitespace-pre-wrap break-words">
                      {rec.output}
                    </pre>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
