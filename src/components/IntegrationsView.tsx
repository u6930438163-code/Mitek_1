import React, { useEffect, useState } from 'react';
import { Cloud, ExternalLink, GitBranch, RefreshCw, Upload } from 'lucide-react';
import { apiFetch } from '../api';
import type { CloudflareStatusResult, GithubStatusResult } from '../types';

export const IntegrationsView: React.FC = () => {
  const [gh, setGh] = useState<GithubStatusResult | null>(null);
  const [cf, setCf] = useState<CloudflareStatusResult | null>(null);
  const [commitMsg, setCommitMsg] = useState('Mitek_1 Linux SI v3.0: nowa wersja systemu w repozytorium');
  const [busy, setBusy] = useState(false);
  const [syncResult, setSyncResult] = useState<{ ok: boolean; text: string } | null>(null);

  const refresh = async () => {
    setBusy(true);
    const [ghRes, cfRes] = await Promise.all([
      apiFetch<GithubStatusResult>('/api/github/status'),
      apiFetch<CloudflareStatusResult>('/api/cloudflare/status'),
    ]);
    setBusy(false);
    if (ghRes.ok) setGh(ghRes.data);
    if (cfRes.ok) setCf(cfRes.data);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const pushToGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setSyncResult(null);
    const res = await apiFetch<{ ok: true; commitSha: string; filesCount: number; url: string }>(
      '/api/github/sync',
      {
        method: 'POST',
        body: JSON.stringify({ message: commitMsg }),
      }
    );
    setBusy(false);
    if (!res.ok) {
      setSyncResult({ ok: false, text: res.error });
      return;
    }
    setSyncResult({
      ok: true,
      text: `Wysłano ${res.data.filesCount} plików do gałęzi main (commit ${res.data.commitSha.slice(0, 7)}).`,
    });
    void refresh();
  };

  return (
    <div className="h-full overflow-y-auto scroll-touch-y space-y-5 pr-1">
      {/* GitHub Integration */}
      <section className="rounded-xl border border-white/10 bg-[#0d1016] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-base font-semibold text-zinc-100 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-cyan-400" />
              <span>GitHub · {gh ? `${gh.owner}/${gh.repo} (${gh.branch})` : 'Mitek_1 (main)'}</span>
            </h2>
            <p className="text-xs text-zinc-400">
              Wysyła czystą wersję repozytorium (bez node_modules, dist, data/ i sekretów) z zachowaniem historii commitów.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141821] px-3 py-1.5 text-xs text-zinc-200 hover:text-white disabled:opacity-45 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Odśwież</span>
          </button>
        </div>

        {gh && (
          <div className="text-xs text-zinc-300 space-y-1">
            <div>
              Połączenie:{' '}
              <span className={gh.ok ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
                {gh.ok ? 'Aktywne' : gh.error || 'Błąd połączenia'}
              </span>
              {' · '}
              Token GITHUB_TOKEN:{' '}
              <span className={gh.configured ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
                {gh.configured ? 'ustawiony' : 'brak'}
              </span>
              {gh.headSha && (
                <>
                  {' · '}
                  HEAD: <span className="font-mono text-cyan-300">{gh.headSha.slice(0, 7)}</span>
                </>
              )}
            </div>
          </div>
        )}

        <form onSubmit={(e) => void pushToGithub(e)} className="flex flex-wrap gap-2.5">
          <input
            type="text"
            value={commitMsg}
            onChange={(e) => setCommitMsg(e.target.value)}
            aria-label="Opis commitu"
            className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#090b10] px-3.5 py-2 text-sm text-zinc-100 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={busy || !gh?.configured || !commitMsg.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>{busy ? 'Wysyłanie…' : 'Wgraj nową wersję na GitHub'}</span>
          </button>
        </form>

        {syncResult && (
          <p role="status" className={`text-xs ${syncResult.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
            {syncResult.text}
          </p>
        )}

        {gh && gh.commits.length > 0 && (
          <div className="divide-y divide-white/8 border-t border-white/8">
            {gh.commits.slice(0, 6).map((c) => (
              <div key={c.sha} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0">
                  <span className="font-mono text-cyan-300 mr-2">{c.sha.slice(0, 7)}</span>
                  <span className="text-zinc-200">{c.message}</span>
                </div>
                <span className="font-mono text-[11px] text-zinc-500">
                  {c.author} · {c.date.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Cloudflare Integration */}
      <section className="rounded-xl border border-white/10 bg-[#0d1016] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-zinc-100 flex items-center gap-2">
            <Cloud className="h-4 w-4 text-cyan-400" />
            <span>Cloudflare Workers</span>
          </h2>
          {cf?.workerUrl && (
            <a
              href={cf.workerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:underline"
            >
              <span>Otwórz Worker</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        {cf ? (
          <dl className="divide-y divide-white/8 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] py-2 gap-1">
              <dt className="text-zinc-400">Adres Worker</dt>
              <dd className="font-mono text-zinc-100 break-all">{cf.workerUrl}</dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] py-2 gap-1">
              <dt className="text-zinc-400">Ostatni test HTTP</dt>
              <dd className={`font-mono ${cf.ok ? 'text-emerald-400' : 'text-amber-300'}`}>
                {cf.httpStatus ? `HTTP ${cf.httpStatus} · ${cf.latencyMs} ms` : cf.error || 'brak odpowiedzi'}
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] py-2 gap-1">
              <dt className="text-zinc-400">Token wdrożeniowy API</dt>
              <dd className={cf.tokenConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                {cf.tokenConfigured
                  ? 'Ustawiony w Secrets'
                  : 'Brak (dodaj CLOUDFLARE_API_TOKEN lub MITEK_API_TOKEN w Settings → Secrets, aby wdrażać automatycznie)'}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-xs text-zinc-400">Sprawdzanie połączenia…</p>
        )}
      </section>
    </div>
  );
};
