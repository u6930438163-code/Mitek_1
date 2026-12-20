import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import {
  apiFetch,
  buildWsConnection,
  getAuthMode,
  loginWithToken,
  logoutSession,
  setupInitialAdmin,
} from './api';
import { ChatView } from './components/ChatView';
import { IntegrationsView } from './components/IntegrationsView';
import { SubagentsView } from './components/SubagentsView';
import { SystemFilesView } from './components/SystemFilesView';
import { TerminalView } from './components/TerminalView';
import type {
  AgentSummary,
  AuditReport,
  ChatChannel,
  ChatMode,
  PersistedState,
  SystemSnapshot,
  WorkspaceTab,
  WsPayload,
} from './types';

const NAV_TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'chat', label: 'Czat SI' },
  { id: 'subagents', label: 'Subagenci' },
  { id: 'terminal', label: 'Terminal Linux' },
  { id: 'system', label: 'Pliki i System' },
  { id: 'integrations', label: 'GitHub i Cloudflare' },
];

export default function App() {
  const [authState, setAuthState] = useState<'checking' | 'setup' | 'login' | 'authorized'>('checking');
  const [credential, setCredential] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;
    const onAuthRequired = () => {
      if (active) setAuthState('login');
    };
    window.addEventListener('mitek:auth-required', onAuthRequired);
    void getAuthMode().then((mode) => {
      if (!active) return;
      setAuthState(mode === 'setup-required' ? 'setup' : 'login');
    });
    return () => {
      active = false;
      window.removeEventListener('mitek:auth-required', onAuthRequired);
    };
  }, []);

  if (authState === 'authorized') {
    return (
      <Workspace
        onLogout={async () => {
          await logoutSession();
          setAuthState('login');
        }}
      />
    );
  }

  if (authState === 'checking') {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#090a0c] text-zinc-100 p-6">
        <div role="status" className="text-center space-y-2">
          <div className="font-display text-sm font-semibold text-cyan-400">Mitek_1 Linux SI</div>
          <p className="text-xs text-zinc-400">Inicjalizacja panelu…</p>
        </div>
      </main>
    );
  }

  const isSetup = authState === 'setup';

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#090a0c] text-zinc-100 p-6">
      <form
        className="w-full max-w-sm space-y-4 rounded-xl border border-white/10 bg-[#0d1016] p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setAuthBusy(true);
          setAuthError('');
          const res = isSetup
            ? await setupInitialAdmin(credential)
            : await loginWithToken(credential);
          setCredential('');
          setAuthBusy(false);
          if (res.ok) {
            setAuthState('authorized');
          } else {
            setAuthError(res.error);
          }
        }}
      >
        <div className="space-y-1">
          <div className="text-xs font-medium text-cyan-400">Mitek_1 · Nowy system Linux SI</div>
          <h1 className="font-display text-xl font-bold text-zinc-50">
            {isSetup ? 'Konfiguracja administratora' : 'Logowanie operatora'}
          </h1>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          {isSetup
            ? 'Ustaw hasło administratora (min. 8 znaków). Zapisane zostanie wyłącznie jako bezpieczny skrót na serwerze.'
            : 'Wprowadź token administratora (SHADOW_ADMIN_TOKEN z Secrets) lub ustawione hasło.'}
        </p>
        <input
          type="password"
          autoComplete={isSetup ? 'new-password' : 'current-password'}
          aria-label={isSetup ? 'Nowe hasło administratora' : 'Token administratora'}
          value={credential}
          onChange={(e) => setCredential(e.target.value)}
          className="w-full rounded-lg border border-white/12 bg-[#07090e] px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-cyan-400"
        />
        {authError && (
          <p role="alert" className="text-xs text-rose-400">
            {authError}
          </p>
        )}
        <button
          type="submit"
          disabled={authBusy || credential.trim().length < (isSetup ? 8 : 1)}
          className="w-full rounded-lg bg-cyan-400 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 transition-colors cursor-pointer"
        >
          {authBusy ? 'Sprawdzanie…' : isSetup ? 'Utwórz i zaloguj' : 'Wejdź do Mitek_1 Linux SI'}
        </button>
      </form>
    </main>
  );
}

function Workspace({ onLogout }: { onLogout: () => Promise<void> }) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chat');
  const [state, setState] = useState<PersistedState>({
    version: 3,
    updatedAt: '',
    messages: [],
    executions: [],
    lastAudit: null,
    terminalHistory: [],
  });
  const [agents, setAgents] = useState<AgentSummary[]>([]);
  const [metrics, setMetrics] = useState<SystemSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const wsRef = useRef<WebSocket | null>(null);

  const loadState = useCallback(async () => {
    const res = await apiFetch<{
      ok: true;
      state: PersistedState;
      agents: AgentSummary[];
      metrics: SystemSnapshot;
    }>('/api/state');
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setState(res.data.state);
    setAgents(res.data.agents);
    setMetrics(res.data.metrics);
  }, []);

  const refreshMetrics = useCallback(async () => {
    const res = await apiFetch<{ ok: true; metrics: SystemSnapshot }>('/api/system/info');
    if (res.ok) setMetrics(res.data.metrics);
  }, []);

  useEffect(() => {
    void loadState();

    const { url, protocols } = buildWsConnection();
    const ws = new WebSocket(url, protocols);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as WsPayload;
        if (msg.type === 'state' && msg.state) setState(msg.state);
        if (msg.agents) setAgents(msg.agents);
        if (msg.metrics) setMetrics(msg.metrics);
      } catch {
        // ignore malformed frame
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [loadState]);

  const sendChat = async (channel: ChatChannel, text: string, mode: ChatMode): Promise<boolean> => {
    setBusy(true);
    setError('');
    const res = await apiFetch<{
      ok: true;
      state: PersistedState;
      agents: AgentSummary[];
    }>('/api/chat/send', {
      method: 'POST',
      body: JSON.stringify({ channel, text, mode }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    setState(res.data.state);
    setAgents(res.data.agents);
    return true;
  };

  const clearChannel = async (channel: ChatChannel) => {
    setBusy(true);
    const res = await apiFetch<{ ok: true; state: PersistedState; agents: AgentSummary[] }>(
      '/api/chat/clear',
      {
        method: 'POST',
        body: JSON.stringify({ channel }),
      }
    );
    setBusy(false);
    if (res.ok) {
      setState(res.data.state);
      setAgents(res.data.agents);
    }
  };

  const executeSubagent = async (
    target: 'nikola' | 'linux_shadow_si_vm' | 'both',
    command: string,
    postToChat: boolean
  ) => {
    setBusy(true);
    setError('');
    const res = await apiFetch<{ ok: true; state: PersistedState; agents: AgentSummary[] }>(
      '/api/subagents/execute',
      {
        method: 'POST',
        body: JSON.stringify({ target, command, postToChat }),
      }
    );
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setState(res.data.state);
    setAgents(res.data.agents);
  };

  const runAudit = async () => {
    setBusy(true);
    setError('');
    const res = await apiFetch<{ ok: true; report: AuditReport; state: PersistedState }>(
      '/api/subagents/audit',
      { method: 'POST' }
    );
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setState(res.data.state);
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col bg-[#090a0c] text-zinc-100 overflow-hidden">
      {/* Strict 3-Zone Top Bar */}
      <header className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#0b0d12] px-4 py-2.5 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('chat');
          }}
          className="font-display text-base font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0"
        >
          Mitek_1 Linux SI
        </a>

        <nav aria-label="Nawigacja główna" className="hidden md:flex items-center gap-6">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`text-sm font-medium pb-0.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'text-zinc-100 border-cyan-400'
                  : 'text-zinc-400 border-transparent hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141821] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Wyloguj</span>
        </button>
      </header>

      {/* Mobile Nav Strip */}
      <nav
        aria-label="Nawigacja mobilna"
        className="flex md:hidden items-center gap-1.5 border-b border-white/10 bg-[#0b0d12] px-3 py-1.5 overflow-x-auto no-scrollbar shrink-0"
      >
        {NAV_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-cyan-400 text-zinc-950 font-semibold'
                : 'text-zinc-300 hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="flex flex-1 min-h-0 flex-col p-3 sm:p-4 gap-3">
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2 text-xs text-rose-200 shrink-0"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="underline underline-offset-2 whitespace-nowrap cursor-pointer"
            >
              Zamknij
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0">
          {activeTab === 'chat' && (
            <ChatView
              messages={state.messages}
              agents={agents}
              busy={busy}
              onSend={sendChat}
              onClearChannel={clearChannel}
            />
          )}
          {activeTab === 'subagents' && (
            <SubagentsView
              agents={agents}
              executions={state.executions}
              lastAudit={state.lastAudit}
              busy={busy}
              onExecute={executeSubagent}
              onRunAudit={runAudit}
            />
          )}
          {activeTab === 'terminal' && <TerminalView initialHistory={state.terminalHistory} />}
          {activeTab === 'system' && (
            <SystemFilesView metrics={metrics} onRefreshMetrics={refreshMetrics} />
          )}
          {activeTab === 'integrations' && <IntegrationsView />}
        </div>
      </main>
    </div>
  );
}
