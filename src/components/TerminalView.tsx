import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, CornerDownLeft, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import type { ShellResult } from '../types';

interface TerminalViewProps {
  initialHistory: string[];
}

interface TerminalEntry {
  id: string;
  command: string;
  cwd: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
}

const QUICK_COMMANDS = [
  'help',
  'sysinfo',
  'uname -a',
  'ls -la',
  'free -h',
  'df -h',
  'ps aux',
  'node -v',
  'env',
];

export const TerminalView: React.FC<TerminalViewProps> = ({ initialHistory }) => {
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 'welcome',
      command: 'help',
      cwd: '/',
      stdout: 'Połączono z bezpieczną powłoką Linux kontenera Mitek_1. Wpisz "help", aby zobaczyć listę poleceń.',
      stderr: '',
      exitCode: 0,
      durationMs: 0,
    },
  ]);
  const [cwd, setCwd] = useState('/');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>(initialHistory);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  const runCommand = async (raw: string) => {
    const cmd = raw.trim();
    if (!cmd || busy) return;
    if (cmd === 'clear') {
      setEntries([]);
      setInput('');
      return;
    }
    setBusy(true);
    setInput('');
    setHistoryIndex(-1);

    const res = await apiFetch<{ ok: boolean; result: ShellResult; history: string[] }>(
      '/api/terminal/exec',
      {
        method: 'POST',
        body: JSON.stringify({ command: cmd }),
      }
    );
    setBusy(false);

    if (!res.ok) {
      setEntries((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          command: cmd,
          cwd,
          stdout: '',
          stderr: res.error,
          exitCode: 1,
          durationMs: 0,
        },
      ]);
      return;
    }

    const r = res.data.result;
    setCwd(r.cwd);
    if (Array.isArray(res.data.history)) {
      setHistory(res.data.history);
    }
    setEntries((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        command: r.command,
        cwd: r.cwd,
        stdout: r.stdout,
        stderr: r.stderr,
        exitCode: r.exitCode,
        durationMs: r.durationMs,
      },
    ]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(history.length - 1, historyIndex + 1);
      if (next >= 0 && history[next]) {
        setHistoryIndex(next);
        setInput(history[next]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = historyIndex - 1;
      if (next < 0) {
        setHistoryIndex(-1);
        setInput('');
      } else if (history[next]) {
        setHistoryIndex(next);
        setInput(history[next]);
      }
    }
  };

  const copyAll = () => {
    const text = entries
      .map((e) => [`$ ${e.command}`, e.stdout, e.stderr].filter(Boolean).join('\n'))
      .join('\n\n');
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <section
      aria-label="Terminal Linux"
      className="flex h-full min-h-0 flex-col rounded-xl border border-white/10 bg-[#0d1016] overflow-hidden"
    >
      {/* Quick commands toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 shrink-0">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              disabled={busy}
              onClick={() => void runCommand(cmd)}
              className="rounded-md border border-white/10 bg-[#141821] px-2.5 py-1 font-mono text-xs text-zinc-300 hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-40 cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyAll}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#141821] px-2.5 py-1 text-xs text-zinc-300 hover:text-white cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Skopiowano' : 'Kopiuj'}</span>
          </button>
          <button
            type="button"
            onClick={() => setEntries([])}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#141821] px-2.5 py-1 text-xs text-zinc-300 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Wyczyść</span>
          </button>
        </div>
      </div>

      {/* Console output */}
      <div
        ref={scrollRef}
        onClick={() => inputRef.current?.focus()}
        className="flex-1 min-h-0 overflow-y-auto bg-[#06080d] p-4 font-mono text-xs sm:text-[13px] leading-relaxed space-y-4 cursor-text"
      >
        {entries.map((entry) => (
          <div key={entry.id} className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-cyan-300">
              <span>mitek@linux:{entry.cwd}$ {entry.command}</span>
              <span className={`text-[11px] tabular-nums ${entry.exitCode === 0 ? 'text-zinc-500' : 'text-amber-300'}`}>
                exit {entry.exitCode} · {entry.durationMs} ms
              </span>
            </div>
            {entry.stdout && (
              <pre className="whitespace-pre-wrap break-words text-zinc-200">{entry.stdout}</pre>
            )}
            {entry.stderr && (
              <pre className="whitespace-pre-wrap break-words text-rose-300">{entry.stderr}</pre>
            )}
          </div>
        ))}
      </div>

      {/* Prompt input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runCommand(input);
        }}
        className="flex items-center gap-2.5 border-t border-white/10 bg-[#0b0d12] px-4 py-3 shrink-0"
      >
        <span className="font-mono text-xs text-emerald-400 shrink-0 max-w-[40vw] truncate">
          mitek@linux:{cwd}$
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Wpisz polecenie Linux…"
          aria-label="Polecenie terminala"
          className="min-w-0 flex-1 bg-transparent font-mono text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 whitespace-nowrap cursor-pointer"
        >
          <CornerDownLeft className="h-3.5 w-3.5" />
          <span>{busy ? '…' : 'Uruchom'}</span>
        </button>
      </form>
    </section>
  );
};
