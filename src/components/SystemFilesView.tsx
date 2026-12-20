import React, { useEffect, useState } from 'react';
import { ArrowUp, File, FilePlus, Folder, FolderPlus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import { formatBytes, formatUptime, type FileEntry, type SystemSnapshot } from '../types';

interface SystemFilesViewProps {
  metrics: SystemSnapshot | null;
  onRefreshMetrics: () => Promise<void>;
}

export const SystemFilesView: React.FC<SystemFilesViewProps> = ({ metrics, onRefreshMetrics }) => {
  const [currentPath, setCurrentPath] = useState('');
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState('');
  const [fileDirty, setFileDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [newName, setNewName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const loadDir = async (dirPath: string) => {
    setBusy(true);
    setErrorMsg('');
    const res = await apiFetch<{ ok: true; path: string; entries: FileEntry[] }>(
      `/api/files/list?path=${encodeURIComponent(dirPath)}`
    );
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setCurrentPath(res.data.path);
    setEntries(res.data.entries);
  };

  useEffect(() => {
    void loadDir('');
  }, []);

  const openFile = async (relPath: string) => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    const res = await apiFetch<{ ok: true; path: string; content: string }>(
      `/api/files/read?path=${encodeURIComponent(relPath)}`
    );
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSelectedFile(res.data.path);
    setFileContent(res.data.content);
    setFileDirty(false);
  };

  const saveFile = async () => {
    if (!selectedFile) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    const res = await apiFetch<{ ok: true; path: string; size: number }>('/api/files/write', {
      method: 'POST',
      body: JSON.stringify({ path: selectedFile, content: fileContent }),
    });
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setFileDirty(false);
    setStatusMsg(`Zapisano ${res.data.path} (${formatBytes(res.data.size)}).`);
    void loadDir(currentPath);
  };

  const createEntry = async (kind: 'file' | 'dir') => {
    const name = newName.trim();
    if (!name) return;
    const rel = currentPath ? `${currentPath}/${name}` : name;
    setBusy(true);
    setErrorMsg('');
    const res =
      kind === 'dir'
        ? await apiFetch('/api/files/mkdir', { method: 'POST', body: JSON.stringify({ path: rel }) })
        : await apiFetch('/api/files/write', {
            method: 'POST',
            body: JSON.stringify({ path: rel, content: '' }),
          });
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setNewName('');
    setStatusMsg(kind === 'dir' ? `Utworzono katalog ${rel}.` : `Utworzono plik ${rel}.`);
    await loadDir(currentPath);
    if (kind === 'file') {
      void openFile(rel);
    }
  };

  const deleteEntry = async (relPath: string) => {
    setBusy(true);
    setErrorMsg('');
    const res = await apiFetch(`/api/files/entry?path=${encodeURIComponent(relPath)}`, {
      method: 'DELETE',
    });
    setBusy(false);
    setConfirmDelete(null);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    if (selectedFile === relPath) {
      setSelectedFile(null);
      setFileContent('');
      setFileDirty(false);
    }
    setStatusMsg(`Usunięto ${relPath}.`);
    void loadDir(currentPath);
  };

  const goUp = () => {
    if (!currentPath) return;
    const parts = currentPath.split('/');
    parts.pop();
    void loadDir(parts.join('/'));
  };

  return (
    <div className="h-full overflow-y-auto scroll-touch-y space-y-5 pr-1">
      {/* Real Linux Host Telemetry */}
      <section className="rounded-xl border border-white/10 bg-[#0d1016] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Rzeczywiste parametry hosta Linux
            </h2>
            <p className="text-xs text-zinc-400">
              Dane odczytywane bezpośrednio z kontenera Node.js / Linux.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onRefreshMetrics()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141821] px-3 py-1.5 text-xs text-zinc-200 hover:text-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Odśwież</span>
          </button>
        </div>

        {metrics && (
          <dl className="divide-y divide-white/8 text-xs">
            {[
              ['System i jądro', `${metrics.platform} ${metrics.release} (${metrics.arch})`],
              ['Hostname', metrics.hostname],
              ['CPU', `${metrics.cpuCount} × ${metrics.cpuModel} · load ${metrics.loadAvg.join(' / ')}`],
              ['Pamięć RAM', `${formatBytes(metrics.usedMemBytes)} / ${formatBytes(metrics.totalMemBytes)} (${metrics.memPercent}%)`],
              [
                'Przestrzeń dyskowa',
                metrics.diskTotalBytes
                  ? `${formatBytes(metrics.diskTotalBytes - (metrics.diskFreeBytes ?? 0))} / ${formatBytes(metrics.diskTotalBytes)} (${metrics.diskUsedPercent}%)`
                  : 'brak danych',
              ],
              ['Czas pracy i Node.js', `${formatUptime(metrics.uptimeSeconds)} · ${metrics.nodeVersion} · RSS ${formatBytes(metrics.processRssBytes)}`],
              ['Repozytorium', `${metrics.workspaceFiles} plików · ${metrics.workspaceDirs} katalogów`],
              [
                'Sekrety i połączenia',
                `GEMINI_API_KEY: ${metrics.integrations.geminiConfigured ? 'OK' : 'BRAK'} · GITHUB_TOKEN: ${metrics.integrations.githubConfigured ? 'OK' : 'BRAK'} · CLOUDFLARE_TOKEN: ${metrics.integrations.cloudflareTokenConfigured ? 'OK' : 'BRAK'} · Zewnętrzna VM: ${metrics.integrations.externalVmConfigured ? 'OK' : 'BRAK'}`,
              ],
            ].map(([label, val]) => (
              <div
                key={label}
                className="grid grid-cols-1 gap-1 px-5 py-2.5 sm:grid-cols-[200px_minmax(0,1fr)]"
              >
                <dt className="text-zinc-400">{label}</dt>
                <dd className="font-mono text-zinc-100 break-words">{val}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {/* Repository File Manager */}
      <section className="rounded-xl border border-white/10 bg-[#0d1016] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              disabled={!currentPath || busy}
              onClick={goUp}
              aria-label="Katalog wyżej"
              className="rounded-md border border-white/10 bg-[#141821] p-1.5 text-zinc-300 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <h2 className="font-mono text-xs sm:text-sm text-cyan-300 truncate">
              /{currentPath || ''}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nowy plik lub katalog…"
              aria-label="Nazwa nowego pliku lub katalogu"
              className="rounded-lg border border-white/12 bg-[#090b10] px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-400 w-44"
            />
            <button
              type="button"
              disabled={!newName.trim() || busy}
              onClick={() => void createEntry('file')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#141821] px-2.5 py-1.5 text-xs text-zinc-200 hover:border-cyan-400/50 disabled:opacity-40 cursor-pointer"
            >
              <FilePlus className="h-3.5 w-3.5" />
              <span>Plik</span>
            </button>
            <button
              type="button"
              disabled={!newName.trim() || busy}
              onClick={() => void createEntry('dir')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#141821] px-2.5 py-1.5 text-xs text-zinc-200 hover:border-cyan-400/50 disabled:opacity-40 cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>Folder</span>
            </button>
          </div>
        </div>

        {(errorMsg || statusMsg) && (
          <div className={`px-5 py-2 text-xs border-b border-white/8 ${errorMsg ? 'text-rose-300' : 'text-emerald-300'}`}>
            {errorMsg || statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] min-h-[380px]">
          <div className="border-b lg:border-b-0 lg:border-r border-white/10 max-h-[460px] overflow-y-auto divide-y divide-white/6">
            {entries.map((entry) => (
              <div
                key={entry.path}
                className={`flex items-center justify-between gap-2 px-4 py-2 text-xs ${
                  selectedFile === entry.path ? 'bg-cyan-400/10 text-cyan-200' : 'hover:bg-white/5 text-zinc-200'
                }`}
              >
                <button
                  type="button"
                  disabled={entry.protected}
                  onClick={() => (entry.type === 'dir' ? void loadDir(entry.path) : void openFile(entry.path))}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left disabled:opacity-45 cursor-pointer"
                >
                  {entry.type === 'dir' ? (
                    <Folder className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  ) : (
                    <File className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                  )}
                  <span className="truncate font-mono">{entry.name}</span>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  {entry.type === 'file' && (
                    <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                      {formatBytes(entry.size)}
                    </span>
                  )}
                  {!entry.protected && !entry.path.startsWith('data') && (
                    confirmDelete === entry.path ? (
                      <button
                        type="button"
                        onClick={() => void deleteEntry(entry.path)}
                        className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        Potwierdź
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Usuń ${entry.name}`}
                        onClick={() => setConfirmDelete(entry.path)}
                        className="text-zinc-500 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col min-h-[320px] bg-[#06080d]">
            {selectedFile ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-4 py-2 text-xs">
                  <span className="font-mono text-zinc-200 truncate">
                    {selectedFile} {fileDirty ? '· niezapisane zmiany' : ''}
                  </span>
                  <button
                    type="button"
                    disabled={busy || !fileDirty}
                    onClick={() => void saveFile()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3 py-1 text-xs font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Zapisz</span>
                  </button>
                </div>
                <textarea
                  value={fileContent}
                  onChange={(e) => {
                    setFileContent(e.target.value);
                    setFileDirty(true);
                  }}
                  spellCheck={false}
                  aria-label="Edytor pliku"
                  className="flex-1 w-full min-h-[300px] resize-none bg-transparent p-4 font-mono text-xs leading-relaxed text-zinc-100 focus:outline-none"
                />
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6 text-xs text-zinc-500">
                Wybierz plik z listy po lewej, aby go podejrzeć lub edytować.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
