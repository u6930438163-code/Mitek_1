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
    const sentText = text?.trim();
    const optimisticAt = new Date().toISOString();
    if (sentText) {
      setDraft('');
      setItems((prev) => [...prev, { text: sentText, source: 'Ty', at: optimisticAt }]);
    }
    try {
      const response = await shieldFetch(
        '/api/cloudflare/' + (sentText ? 'chat' : 'status'),
        sentText
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: sentText }),
            }
          : {}
      );
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'Nie udało się potwierdzić połączenia.');
      const rows: Item[] = sentText ? [data.reply] : [data.worker, data.github];
      if (rows.some((row) => typeof row?.text !== 'string')) throw Error('Brak odczytu.');
      setItems((prev) => [...prev, ...rows]);
    } catch (e) {
      if (sentText) setDraft(sentText);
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
        (expanded ? 'fixed inset-0 z-50 h-[100dvh]' : 'h-full rounded-lg border border-white/10') +
        ' flex min-h-0 flex-col bg-[#0d1016] overflow-hidden'
      }
    >
      <header className="flex items-center gap-2 border-b border-white/10 bg-[#0b0d12] px-3 py-1.5 shrink-0">
        <a
          className="flex-1 text-xs sm:text-sm font-bold text-cyan-300 truncate"
          href={workerHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          Mitek_1 · Cloudflare Workers ↗
        </a>
        {config && (
          <span
            className={`hidden sm:inline font-mono text-[11px] shrink-0 ${
              config.tokenConfigured ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {config.githubOwner}/{config.githubRepo}@{config.githubBranch} ·{' '}
            {config.tokenConfigured ? 'Token OK' : 'Brak tokenu'}
          </span>
        )}
        <button
          type="button"
          className="p-1.5 rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-white/5 cursor-pointer"
          aria-label="Odśwież stan"
          disabled={busy}
          onClick={() => {
            void loadConfig();
            void run();
          }}
        >
          <RefreshCw size={16} />
        </button>
        <button
          type="button"
          className="p-1.5 rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-white/5 cursor-pointer"
          aria-label={expanded ? 'Zwiń' : 'Rozwiń'}
          onClick={() => toggle(!expanded)}
        >
          {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      </header>

      {config && (
        <details className="border-b border-white/10 bg-[#0b0d12]/70 px-3 py-1 text-[11px] text-zinc-400 shrink-0">
          <summary className="cursor-pointer truncate">
            Konfiguracja: <span className="font-mono text-cyan-300">{config.workerUrl}</span>
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 py-2 text-xs">
            <div className="min-w-0">
              <div className="text-zinc-500">Account ID</div>
              <div className="font-mono text-zinc-100 truncate">{config.accountId}</div>
            </div>
            <div className="min-w-0">
              <div className="text-zinc-500">Worker URL</div>
              <div className="font-mono text-cyan-300 truncate">{config.workerUrl}</div>
            </div>
            <div className="min-w-0">
              <div className="text-zinc-500">Repozytorium GitHub</div>
              <div className="font-mono text-zinc-100 truncate">
                {config.githubOwner}/{config.githubRepo} ({config.githubBranch})
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-zinc-500">Sekret MITEK_API_TOKEN</div>
              <div className={config.tokenConfigured ? 'font-medium text-emerald-400' : 'font-medium text-amber-300'}>
                {config.tokenConfigured ? 'Ustawiony w Secrets' : 'Wymaga dodania w Secrets'}
              </div>
            </div>
          </div>
        </details>
      )}

      <div ref={feed} className="flex-1 overflow-y-auto min-h-0 px-2.5 py-2.5 sm:px-4 sm:py-3" role="log">
        <div className="mx-auto w-full max-w-[1440px] space-y-3">
          {items.length === 0 && !busy && !error && (
            <p className="text-sm text-zinc-400">
              Brak odczytów. Użyj przycisku odświeżania lub wyślij zapytanie, np. /status albo /gh status.
            </p>
          )}
          {items.map((m, i) => {
            const isUser = m.source === 'Ty';
            return (
              <article
                key={i}
                className={`rounded-xl border px-3.5 py-2.5 sm:px-4 sm:py-3 ${
                  isUser
                    ? 'border-cyan-500/30 bg-[#111924] ml-auto max-w-[92%] sm:max-w-[82%]'
                    : 'border-white/10 bg-[#11141b] mr-auto max-w-[97%] sm:max-w-[94%]'
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-xs text-zinc-400">
                  <span className="font-semibold text-cyan-300">{m.source}</span>
                  <time className="font-mono text-[11px] text-zinc-500">
                    {new Date(m.at).toLocaleTimeString('pl-PL')}
                  </time>
                </div>
                <div className="whitespace-pre-wrap [overflow-wrap:anywhere] text-[15px] sm:text-[16px] leading-[1.65] text-zinc-100">
                  {m.text}
                </div>
              </article>
            );
          })}
          {busy && (
            <div role="status" className="rounded-xl border border-cyan-400/25 bg-[#11141b] px-3.5 py-2.5 text-xs text-cyan-200 max-w-md">
              Przetwarzanie przez Cloudflare Workers…
            </div>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs px-3 py-1.5 text-rose-200 border-t border-rose-500/30 bg-rose-950/25 shrink-0">
          {error}
        </p>
      )}

      <form
        className="flex items-end gap-2 border-t border-white/10 bg-[#0b0d12] px-2.5 py-2 sm:px-3.5 sm:py-2 shrink-0"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) void run(draft.trim());
        }}
      >
        <textarea
          className="flex-1 min-w-0 min-h-[42px] max-h-36 resize-y px-3 py-2 rounded-lg bg-[#11141b] border border-white/12 text-[15px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-400"
          aria-label="Pytanie do Cloudflare"
          rows={1}
          maxLength={4000}
          placeholder="Zapytaj o wdrożenie (np. /status, /gh status)…"
          value={draft}
          disabled={busy}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (draft.trim()) void run(draft.trim());
            }
          }}
        />
        <button
          type="submit"
          className="inline-flex h-[42px] items-center gap-1.5 rounded-lg px-3.5 sm:px-4 bg-cyan-400 text-zinc-950 font-semibold text-xs sm:text-sm hover:bg-cyan-300 disabled:opacity-50 cursor-pointer shrink-0"
          aria-label="Wyślij"
          disabled={busy || !draft.trim()}
        >
          <Send size={16} />
          <span className="hidden sm:inline">Wyślij</span>
        </button>
      </form>
    </section>
  );
}
