import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Bot, Cloud, Cpu, MessageSquare, PanelLeft, PanelLeftClose, Terminal, X } from 'lucide-react';
import { CloudflarePanel } from './components/CloudflarePanel';
import { MitekAiChatWorkspace } from './components/MitekAiChatWorkspace';
import { MitekVmMachinePanel } from './components/MitekVmMachinePanel';
import { SubagentsWorkspacePanel } from './components/SubagentsWorkspacePanel';
import { ensureOperatorShieldSession } from './core/clientShieldSession';
import { useLiveTransmission } from './hooks/useLiveTransmission';

const VmConsolePanel = lazy(() =>
  import('./components/VmConsolePanel').then((m) => ({ default: m.VmConsolePanel }))
);

type WorkspaceTab = 'chat' | 'subagents' | 'terminal' | 'machine' | 'cloudflare';

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'chat', label: 'Czat SI', icon: MessageSquare },
  { id: 'subagents', label: 'Subagenci', icon: Bot },
  { id: 'terminal', label: 'Terminal Linux', icon: Terminal },
  { id: 'machine', label: 'Maszyna VM', icon: Cpu },
  { id: 'cloudflare', label: 'Cloudflare', icon: Cloud },
];

export default function App() {
  const [authState, setAuthState] = useState<'checking' | 'authorized' | 'required'>('checking');
  const [checking, setChecking] = useState(false);
  const [adminToken, setAdminToken] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    let active = true;
    const requireAuth = () => {
      if (active) setAuthState('required');
    };
    window.addEventListener('shadow:authentication-required', requireAuth);
    void ensureOperatorShieldSession().then((session) => {
      if (active) {
        setAuthState(session ? 'authorized' : 'required');
      }
    });
    return () => {
      active = false;
      window.removeEventListener('shadow:authentication-required', requireAuth);
    };
  }, []);

  if (authState === 'authorized') return <MitekWorkspace />;

  if (authState === 'checking') {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#090a0c] text-zinc-100 p-6">
        <div role="status" className="text-center space-y-2">
          <div className="text-xs text-cyan-400 font-medium">Mitek_1 Linux SI</div>
          <p className="text-sm text-zinc-400">Weryfikowanie sesji operatora…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#090a0c] text-zinc-100 p-6">
      <form
        className="w-full max-w-sm space-y-4 rounded-xl border border-white/10 bg-[#0d1016] p-6"
        onSubmit={async (event) => {
          event.preventDefault();
          setChecking(true);
          setLoginError('');
          const session = await ensureOperatorShieldSession('Mateusz Mitek', adminToken);
          setAdminToken('');
          setChecking(false);
          setAuthState(session ? 'authorized' : 'required');
          if (!session) {
            setLoginError('Nie udało się uwierzytelnić. Sprawdź token administratora w Secrets.');
          }
        }}
      >
        <div className="space-y-1">
          <div className="text-xs text-cyan-400 font-medium">
            Mitek_1 · Maszyna Linux i Wbudowana SI
          </div>
          <h1 className="font-display text-xl font-bold text-zinc-50">
            Uwierzytelnienie operatora
          </h1>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Wprowadź token administratora z Secrets, aby połączyć się z maszyną wirtualną na statku Mitek_1.
        </p>
        <input
          aria-label="Token administratora"
          type="password"
          autoComplete="current-password"
          className="w-full rounded-lg border border-white/12 bg-[#07090e] px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-cyan-400"
          value={adminToken}
          onChange={(event) => setAdminToken(event.target.value)}
        />
        {loginError && (
          <p role="alert" className="text-xs text-rose-400">
            {loginError}
          </p>
        )}
        <button
          type="submit"
          disabled={checking || !adminToken.trim()}
          className="w-full rounded-lg bg-cyan-400 text-zinc-950 font-semibold py-2.5 text-sm hover:bg-cyan-300 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {checking ? 'Sprawdzanie…' : 'Połącz z Mitek_1 Linux SI'}
        </button>
      </form>
    </main>
  );
}

function MitekWorkspace() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chat');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [externalDraft, setExternalDraft] = useState<string | null>(null);

  const {
    state,
    wsStatus,
    syncing,
    chatSending,
    unlockBusy,
    kernelBusy,
    subagentStatus,
    linuxVmSubagentStatus,
    subagentBusy,
    syncNotice,
    errorMessage,
    clearError,
    sendCommand,
    sendPower,
    sendChatMessage,
    clearChat,
    updateVllmHybrid,
    updateResources,
    triggerSync,
    unlockSystem,
    executeUniversalKernelCommand,
    upgradeShadowKernel,
    reprocessPendingRoot,
    refreshSubagentStatus,
    launchNikolaSubagent,
    launchLinuxVmSubagent,
    connectBothSubagents,
    runDualSubagentHardeningMission,
    executeSubagentCommand,
    omnipointDaemon,
    triggerOmnipointPulse,
    toggleOmnipointDaemon,
    updateOmnipointConfig,
    linuxVmAutonomyBusy,
    triggerLinuxVmAutonomyAction,
    provisioningVm,
    provisionMitek1Vm,
    githubSyncing,
    syncGithub,
  } = useLiveTransmission({ highFreqTelemetry: activeTab !== 'chat' });

  const isRunning = state.powerState === 'RUNNING';
  const wsLabel =
    wsStatus === 'connected'
      ? 'Połączono na żywo'
      : wsStatus === 'connecting'
        ? 'Łączenie…'
        : 'Wznawianie połączenia…';

  const isChatMaximized = activeTab === 'chat';
  const lastActualModel = [...(state.chatMessages ?? [])]
    .reverse()
    .find((m) => m.role !== 'user' && (m.vllmMeta?.model || m.subagentMeta?.model));
  const activeEngineLabel =
    lastActualModel?.vllmMeta?.model ||
    lastActualModel?.subagentMeta?.model ||
    'Oczekiwanie na pierwszą odpowiedź';

  const handleQuickPrompt = (promptText: string) => {
    setActiveTab('chat');
    setExternalDraft(promptText);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col bg-[#090a0c] text-zinc-100 overflow-hidden">
      {/* Strict 3-Zone Top Bar */}
      <header
        className={`flex items-center justify-between gap-3 sm:gap-6 border-b border-white/10 bg-[#0b0d12] shrink-0 ${
          isChatMaximized ? 'px-2.5 py-1.5 sm:px-3.5' : 'px-4 py-2.5 sm:px-5'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            aria-label={sidebarOpen ? 'Ukryj panel boczny' : 'Pokaż panel boczny'}
            aria-expanded={sidebarOpen}
            title={sidebarOpen ? 'Ukryj panel boczny' : 'Pokaż panel boczny'}
            onClick={() => setSidebarOpen((open) => !open)}
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:text-zinc-100 hover:bg-white/5 cursor-pointer shrink-0"
          >
            {sidebarOpen ? (
              <>
                <X className="h-4 w-4 lg:hidden" />
                <PanelLeftClose className="hidden h-4 w-4 lg:block" />
              </>
            ) : (
              <PanelLeft className="h-4 w-4" />
            )}
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('chat');
            }}
            className={`font-display font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 ${
              isChatMaximized ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            }`}
          >
            Mitek_1 Linux SI
          </a>
        </div>

        <nav aria-label="Nawigacja główna" className="hidden md:flex items-center gap-4 lg:gap-6">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                  isChatMaximized ? 'text-xs sm:text-[13px]' : 'text-sm'
                } ${
                  active
                    ? 'text-zinc-100 border-cyan-400'
                    : 'text-zinc-400 border-transparent hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={provisioningVm}
            onClick={() =>
              void provisionMitek1Vm({
                vmName: 'Mitek1_Linux_SI_VM',
                resetChat: true,
              })
            }
            className={`rounded-lg bg-cyan-400 font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isChatMaximized ? 'px-2.5 py-1.5 text-[11px] sm:px-3 sm:text-xs' : 'px-4 py-2 text-xs'
            }`}
          >
            {provisioningVm ? 'Podłączanie…' : 'Nowa VM na Mitek_1'}
          </button>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <nav
        aria-label="Nawigacja mobilna"
        className={`flex md:hidden items-center gap-1.5 border-b border-white/10 bg-[#0b0d12] overflow-x-auto no-scrollbar shrink-0 ${
          isChatMaximized ? 'px-2.5 py-1' : 'px-4 py-2'
        }`}
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-cyan-400 text-zinc-950 font-semibold' : 'text-zinc-300 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Main Workspace Grid */}
      <div
        className={`relative flex-1 min-h-0 grid grid-cols-1 ${
          sidebarOpen ? 'lg:grid-cols-[272px_minmax(0,1fr)]' : 'lg:grid-cols-1'
        }`}
      >
        {sidebarOpen && (
          <div
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          />
        )}
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen
              ? 'fixed inset-y-0 left-0 z-40 w-[272px] pt-14 lg:pt-4 lg:static lg:block'
              : 'hidden'
          } border-r border-white/10 bg-[#0b0d12] p-4 overflow-y-auto scroll-touch-y space-y-6`}
        >
          {/* Connected Machine Summary */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-zinc-300">Połączona maszyna</h2>
            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Statek</dt>
                <dd className="font-mono text-zinc-100">{state.endpoint.stationName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Maszyna</dt>
                <dd className="font-mono text-zinc-100 truncate">{state.endpoint.vmName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Zasilanie</dt>
                <dd className={isRunning ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                  {isRunning ? 'Działa' : 'Zatrzymana'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Łącze</dt>
                <dd className="text-zinc-200">{wsLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Zasoby</dt>
                <dd className="font-mono tabular-nums text-zinc-200">
                  {state.resources.allocatedVcpu} vCPU · {state.resources.allocatedRamGb}G
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">GPU VRAM</dt>
                <dd className="font-mono tabular-nums text-zinc-200">
                  {state.resources.allocatedVramGb} GiB
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Tryb</dt>
                <dd className="font-mono text-emerald-400 font-medium">
                  {state.linuxVmAutonomy?.enabled ? 'Automatyczny 24/7' : 'Ręczny'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Uprawnienia</dt>
                <dd className="font-mono text-cyan-300 truncate">
                  {state.linuxVmAutonomy?.adminPrivilegesVm && state.linuxVmAutonomy?.adminPrivilegesMitek1
                    ? 'Pełny Admin VM & Mitek_1'
                    : 'Ograniczone'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Zadanie</dt>
                <dd className="font-mono text-zinc-200 truncate">
                  Dowództwo i Infrastruktura Mitek_1
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => void sendPower(isRunning ? 'reboot' : 'start')}
                className="rounded-lg border border-white/10 bg-[#141821] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] whitespace-nowrap cursor-pointer"
              >
                {isRunning ? 'Restartuj' : 'Uruchom'}
              </button>
              <button
                type="button"
                disabled={!isRunning}
                onClick={() => void sendPower('stop')}
                className="rounded-lg border border-white/10 bg-[#141821] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                Zatrzymaj
              </button>
            </div>

            <button
              type="button"
              disabled={syncing}
              onClick={() => void triggerSync('Synchronizacja z poziomu panelu Mitek_1')}
              className="w-full rounded-lg border border-white/10 bg-[#141821] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] disabled:opacity-45 whitespace-nowrap cursor-pointer"
            >
              {syncing ? 'Synchronizowanie…' : 'Synchronizuj maszynę'}
            </button>

            <div className="rounded-lg border border-white/10 bg-[#10141d] p-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-400">GitHub</span>
                <span
                  className={`font-mono text-[11px] truncate ${
                    state.githubSync?.lastSyncStatus === 'SYNCED_BIDIRECTIONAL'
                      ? 'text-emerald-400'
                      : state.githubSync?.lastSyncStatus === 'ERROR'
                        ? 'text-amber-300'
                        : 'text-cyan-300'
                  }`}
                >
                  {state.githubSync?.remoteHeadSha
                    ? `main @ ${state.githubSync.remoteHeadSha.slice(0, 7)}`
                    : state.githubSync?.tokenConfiguredInSecrets
                      ? 'Gotowy'
                      : 'Brak tokenu'}
                </span>
              </div>
              <button
                type="button"
                disabled={githubSyncing}
                onClick={() =>
                  void syncGithub(
                    'bidirectional',
                    'Ręczna synchronizacja Mitek_1 (Cloudflare Workers)',
                    (state.githubSync?.conflictFilesCount ?? 0) > 0 ? 'prefer_local' : 'abort'
                  )
                }
                className="w-full rounded-md border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-45 whitespace-nowrap cursor-pointer"
              >
                {githubSyncing
                  ? 'Synchronizowanie GitHub…'
                  : (state.githubSync?.conflictFilesCount ?? 0) > 0
                    ? 'Rozwiąż konflikt i wyślij'
                    : 'Synchronizuj GitHub'}
              </button>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#10141d] p-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-400">Subagent Nikola</span>
                <span
                  className={`font-mono text-[11px] ${
                    subagentStatus?.active ? 'text-emerald-400' : 'text-zinc-400'
                  }`}
                >
                  {subagentStatus?.active ? 'Aktywny' : 'Gotowy (lokalny)'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-400">Subagent Shadow</span>
                <span
                  className={`font-mono text-[11px] ${
                    linuxVmSubagentStatus?.active ? 'text-emerald-400' : 'text-zinc-400'
                  }`}
                >
                  {linuxVmSubagentStatus?.active ? 'Aktywny' : 'Gotowy (lokalny)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('subagents');
                  setSidebarOpen(false);
                }}
                className="w-full rounded-md border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 whitespace-nowrap cursor-pointer"
              >
                Panel Subagentów AI Studio
              </button>
            </div>
          </div>

          <hr className="border-white/10" />

          {/* Active AI Engine & Shortcuts */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-zinc-300">Aktywny silnik SI</h2>
            <p className="font-mono text-[11px] text-cyan-300 break-words leading-relaxed">
              {activeEngineLabel}
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Wyświetla rzeczywisty silnik zwrócony w ostatniej odpowiedzi SI lub subagenta.
            </p>

            <div className="space-y-1.5 pt-1">
              <div className="text-xs font-medium text-zinc-300">Szybkie pytania do SI</div>
              {[
                'Opisz nową maszynę wirtualną na statku Mitek_1.',
                '/root uname -a',
                '/root kstatus',
                '/root free -h',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleQuickPrompt(prompt)}
                  className="w-full text-left rounded-lg border border-white/8 bg-[#12161f] px-3 py-2 text-xs text-zinc-300 hover:border-cyan-400/40 hover:text-zinc-100 truncate cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main
          className={`flex flex-col min-w-0 min-h-0 bg-[#090a0c] ${
            isChatMaximized ? 'p-1 sm:p-1.5 gap-1.5' : 'p-4 lg:p-5 gap-3'
          }`}
        >
          {(errorMessage || syncNotice) && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs shrink-0 ${
                errorMessage
                  ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                  : 'border-cyan-500/30 bg-[#101924] text-cyan-200'
              }`}
            >
              <span>{errorMessage ?? syncNotice}</span>
              {errorMessage && (
                <button
                  type="button"
                  onClick={clearError}
                  className="text-xs font-medium underline underline-offset-2 whitespace-nowrap cursor-pointer"
                >
                  Zamknij
                </button>
              )}
            </div>
          )}

          <div className="flex-1 min-h-0">
            {activeTab === 'chat' && (
              <MitekAiChatWorkspace
                state={state}
                chatSending={chatSending}
                subagentBusy={subagentBusy}
                onSendChatMessage={sendChatMessage}
                onExecuteSubagentCommand={executeSubagentCommand}
                onClearChat={clearChat}
                externalDraft={externalDraft}
                onConsumeExternalDraft={() => setExternalDraft(null)}
              />
            )}

            {activeTab === 'subagents' && (
              <SubagentsWorkspacePanel
                nikolaStatus={subagentStatus}
                shadowStatus={linuxVmSubagentStatus}
                subagentBusy={subagentBusy}
                onRefreshStatus={refreshSubagentStatus}
                onConnectNikola={launchNikolaSubagent}
                onConnectShadow={launchLinuxVmSubagent}
                onConnectBoth={connectBothSubagents}
                onRunHardeningMission={runDualSubagentHardeningMission}
                onExecuteCommand={executeSubagentCommand}
                onOpenChat={() => setActiveTab('chat')}
                onOpenTerminal={() => setActiveTab('terminal')}
              />
            )}

            {activeTab === 'terminal' && (
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center rounded-xl border border-white/10 bg-[#0d1016] text-xs text-zinc-400">
                    Ładowanie terminala Linux…
                  </div>
                }
              >
                <VmConsolePanel
                  state={state}
                  unlockBusy={unlockBusy}
                  kernelBusy={kernelBusy}
                  subagentBusy={subagentBusy}
                  onSendCommand={sendCommand}
                  onExecuteUniversalKernel={executeUniversalKernelCommand}
                  onUpgradeShadowKernel={upgradeShadowKernel}
                  onReprocessAllRoot={reprocessPendingRoot}
                  onRunViaLinuxVmSubagent={async (cmd, agentId) => {
                    const targetAgent = agentId ?? 'linux_shadow_si_vm';
                    await executeSubagentCommand({
                      agentId: targetAgent,
                      command: cmd,
                      runAsRoot: true,
                      postToChat: true,
                    });
                  }}
                  onUpdateVllmHybrid={updateVllmHybrid}
                  onUnlockSystem={unlockSystem}
                />
              </Suspense>
            )}

            {activeTab === 'machine' && (
              <MitekVmMachinePanel
                state={state}
                provisioningVm={provisioningVm}
                syncing={syncing}
                linuxVmAutonomyBusy={linuxVmAutonomyBusy}
                onProvisionVm={provisionMitek1Vm}
                onUpdateResources={updateResources}
                onTriggerSync={triggerSync}
                onAutonomyAction={triggerLinuxVmAutonomyAction}
                omnipointDaemon={omnipointDaemon}
                onTriggerOmnipointPulse={triggerOmnipointPulse}
                onToggleOmnipointDaemon={toggleOmnipointDaemon}
                onUpdateOmnipointConfig={updateOmnipointConfig}
              />
            )}

            {activeTab === 'cloudflare' && <CloudflarePanel />}
          </div>
        </main>
      </div>
    </div>
  );
}
