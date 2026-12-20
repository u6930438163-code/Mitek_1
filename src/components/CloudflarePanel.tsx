import React, { useState, useRef, useEffect } from 'react';
import { shieldFetch } from '../core/clientShieldSession';
import { Send, RefreshCw, Maximize2, Minimize2 } from 'lucide-react';

type Item = { source: string; text: string; at: string };
type CloudflareConfig = {
  accountId: string;
  workerUrl: string;
  githubOwner: string;
  githubRepo: string;
  githubBranch: string;
  tokenConfigured: boolean;
};

export function CloudflarePanel() {
  const [items, setItems] = useState<Item[]>([]);
  const [config, setConfig] = useState<CloudflareConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [expanded, toggle] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const feed = useRef<HTMLDivElement>(null);
  const pending = useRef(false);

  async function loadConfig() {
    try {
      const response = await shieldFetch('/api/cloudflare/config');
      if (response.ok) {
        const data = (await response.json()) as CloudflareConfig;
        setConfig(data);
      }
    } catch {
      // ignore non-fatal metadata read error
    }
  }

  async function run(text?: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await shieldFetch(
        '/api/cloudflare/' + (text ? 'chat' : 'status'),
        text
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text }),
            }
          : {}
      );
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'Nie udało się potwierdzić połączenia.');
      const rows: Item[] = text
        ? [{ text, source: 'Ty', at: new Date().toISOString() }, data.reply]
        : [data.worker, data.github];
      if (rows.some((row) => typeof row?.text !== 'string')) throw Error('Brak odczytu.');
      setItems((prev) => [...prev, ...rows]);
      if (text) setDraft('');
    } catch (e) {
      setError(e instanceof Error && e.name === 'Error' ? e.message : 'Nie udało się pobrać danych.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    void loadConfig();
    void run();
  }, []);

  useEffect(() => {
    feed.current?.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, [items]);

  const workerHref = config?.workerUrl || 'https://mitek-1.bastilla-u6930438163.workers.dev';

  return (
    <section
      className={
        (expanded ? 'fixed inset-0 z-50 h-[100dvh]' : 'h-full rounded-xl border border-white/10') +
        ' flex min-h-0 flex-col bg-[#0b0d12]'
      }
    >
      <header className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <a
          className="flex-1 text-sm font-bold text-cyan-300 truncate"
          href={workerHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          Mitek_1 · Cloudflare Workers (Wyłączny hosting) ↗
        </a>
        <button
          type="button"
          className="p-2 text-zinc-300 hover:text-zinc-100 cursor-pointer"
          aria-label="Odśwież stan"
          disabled={busy}
          onClick={() => {
            void loadConfig();
            void run();
          }}
        >
          <RefreshCw size={18} />
        </button>
        <button
          type="button"
          className="p-2 text-zinc-300 hover:text-zinc-100 cursor-pointer"
          aria-label={expanded ? 'Zwiń' : 'Rozwiń'}
          onClick={() => toggle(!expanded)}
        >
          {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </header>

      {config && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-b border-white/10 bg-[#0d1118] px-4 py-3 text-xs">
          <div className="min-w-0">
            <div className="text-zinc-400">Account ID</div>
            <div className="font-mono text-zinc-100 truncate">{config.accountId}</div>
          </div>
          <div className="min-w-0">
            <div className="text-zinc-400">Worker URL</div>
            <div className="font-mono text-cyan-300 truncate">{config.workerUrl}</div>
          </div>
          <div className="min-w-0">
            <div className="text-zinc-400">Repozytorium GitHub</div>
            <div className="font-mono text-zinc-100 truncate">
              {config.githubOwner}/{config.githubRepo} ({config.githubBranch})
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-zinc-400">Sekret MITEK_API_TOKEN</div>
            <div className={config.tokenConfigured ? 'font-medium text-emerald-400' : 'font-medium text-amber-300'}>
              {config.tokenConfigured ? 'Ustawiony w Secrets' : 'Wymaga dodania w Secrets'}
            </div>
          </div>
        </div>
      )}

      <div ref={feed} className="flex-1 overflow-y-auto min-h-0 space-y-4 p-4" role="log">
        {items.length === 0 && !busy && !error && (
          <p className="text-xs text-zinc-400">
            Brak odczytów. Użyj przycisku odświeżania lub wyślij zapytanie, np. /status albo /gh status.
          </p>
        )}
        {items.map((m, i) => (
          <div key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed">
            <div className="text-xs text-cyan-300">
              {m.source} · {new Date(m.at).toLocaleString('pl-PL')}
            </div>
            {m.text}
          </div>
        ))}
      </div>

      {(busy || error) && (
        <p role="status" className="text-xs px-4 py-2 text-amber-200 border-t border-white/5">
          {busy ? 'Pobieranie danych z Cloudflare…' : error}
        </p>
      )}

      <form
        className="flex items-center gap-2 border-t border-white/10 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) void run(draft.trim());
        }}
      >
        <textarea
          className="flex-1 min-w-0 p-2.5 rounded-lg bg-zinc-900 border border-white/10 text-sm text-zinc-100 focus:outline-none focus:border-cyan-400"
          aria-label="Pytanie do Cloudflare"
          rows={1}
          maxLength={4000}
          placeholder="Zapytaj o wdrożenie (np. /status, /gh status)…"
          value={draft}
          disabled={busy}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          type="submit"
          className="rounded-lg p-2.5 bg-cyan-400 text-zinc-950 hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
          aria-label="Wyślij"
          disabled={busy || !draft.trim()}
        >
          <Send size={18} />
        </button>
      </form>
    </section>
  );
}
