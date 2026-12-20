import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  Cpu,
  EyeOff,
  Globe,
  Lock,
  MessageSquare,
  RefreshCw,
  Shield,
  ShieldAlert,
  Sliders,
  Zap,
} from 'lucide-react';
import {
  computeLambdaSignalWaveform,
  createInitialEarthSphereHostState,
  type EarthSphereHostAction,
  type LambdaEmergencyProcedureId,
  type LambdaOsState,
  type LambdaSignalModulation,
  type LambdaSignalPatch,
} from '../core/lambdaOsEngine';
import { LambdaOsViewport3D } from './LambdaOsViewport3D';
import { OmnipointDaemonWidget } from './OmnipointDaemonWidget';
import { createInitialOmnipointDaemonState } from '../core/omnipresentPointDaemon';
import type {
  OmnipointDaemonConfig,
  SubagentNikolaStatusPayload,
  VmTransmissionState,
} from '../types/transmission';

interface LambdaOsDesktopPanelProps {
  state: VmTransmissionState;
  lambdaOs: LambdaOsState;
  linuxVmSubagentStatus: SubagentNikolaStatusPayload | null;
  busy: boolean;
  onMigrate: (reason?: string) => Promise<{ ok: boolean; summary?: string; error?: string }>;
  onModulateSignal: (patch: LambdaSignalPatch) => Promise<{ ok: boolean; error?: string }>;
  onExecuteEmergency: (
    procedure: LambdaEmergencyProcedureId,
    options?: { reason?: string }
  ) => Promise<{ ok: boolean; summary?: string; error?: string }>;
  onConfigureEarthHost?: (
    action: EarthSphereHostAction,
    options?: { reason?: string }
  ) => Promise<{ ok: boolean; summary?: string; error?: string }>;
  onTriggerOmnipointPulse?: () => void;
  onToggleOmnipointDaemon?: (enable?: boolean) => void;
  onUpdateOmnipointConfig?: (patch: Partial<OmnipointDaemonConfig>) => void;
  onOpenChat: () => void;
  onOpenSubagent: () => void;
  onOpenSecurity: () => void;
}

const MODULATION_OPTIONS: Array<{ id: LambdaSignalModulation; label: string }> = [
  { id: 'BPSK_LAMBDA', label: 'BPSK-λ' },
  { id: 'QAM_64_BINARY', label: 'QAM-64' },
  { id: 'PULSE_DIRECT', label: 'Impuls 0/1' },
  { id: 'SHIELD_SCRAMBLED', label: 'Szyfrowany' },
];

export const LambdaOsDesktopPanel: React.FC<LambdaOsDesktopPanelProps> = ({
  state,
  lambdaOs,
  linuxVmSubagentStatus,
  busy,
  onMigrate,
  onModulateSignal,
  onExecuteEmergency,
  onConfigureEarthHost,
  onTriggerOmnipointPulse,
  onToggleOmnipointDaemon,
  onUpdateOmnipointConfig,
  onOpenChat,
  onOpenSubagent,
  onOpenSecurity,
}) => {
  const [binaryInput, setBinaryInput] = useState(lambdaOs.signal.binaryFrame);
  const [voltageDraft, setVoltageDraft] = useState(lambdaOs.signal.voltageMv);
  const [freqDraft, setFreqDraft] = useState(lambdaOs.signal.frequencyThz);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const earthHost = lambdaOs.earthSphereHost ?? createInitialEarthSphereHostState();

  const waveformPoints = useMemo(
    () => computeLambdaSignalWaveform(lambdaOs.signal, 0.35, 64),
    [
      lambdaOs.signal.binaryFrame,
      lambdaOs.signal.voltageMv,
      lambdaOs.signal.frequencyThz,
      lambdaOs.signal.modulationMode,
    ]
  );

  const svgSignalPaths = useMemo(() => {
    const w = 320;
    const h = 72;
    const electricPath = waveformPoints
      .map((p, idx) => {
        const x = (idx / (waveformPoints.length - 1)) * w;
        const y = h - 8 - (p.electricMv / Math.max(1, lambdaOs.signal.voltageMv)) * (h - 16);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const digitalPath = waveformPoints
      .map((p, idx) => {
        const x = (idx / (waveformPoints.length - 1)) * w;
        const y = p.bit === 1 ? 14 : h - 14;
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return { electricPath, digitalPath };
  }, [waveformPoints, lambdaOs.signal.voltageMv]);

  const handleApplySignal = async () => {
    const res = await onModulateSignal({
      binaryFrame: binaryInput,
      voltageMv: voltageDraft,
      frequencyThz: freqDraft,
    });
    if (res.ok) {
      setStatusMsg('Zaktualizowano parametry sygnału binarno-elektrycznego λ.');
    }
  };

  const handleRunMigration = async () => {
    const res = await onMigrate('Pełna re-migracja i weryfikacja SHA-256 przez Subagenta Shadow');
    if (res.ok && res.summary) {
      setStatusMsg(res.summary);
    }
  };

  const isLockdown = lambdaOs.security.lockdownActive;

  return (
    <div className="space-y-5" data-testid="lambda-os-desktop">
      {/* HERO: Full-Width Three.js WebGL2 Graphics Engine */}
      <LambdaOsViewport3D lambdaOs={lambdaOs} />

      {/* Action & Status Bar directly below 3D Engine */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/90 bg-[#0d1016] px-4 py-3">
        <div className="text-xs font-mono text-zinc-300 flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
          <span className="text-cyan-300 font-semibold">{lambdaOs.osName} v{lambdaOs.version}</span>
          <span className="text-zinc-600">·</span>
          <span>Migracja: #{lambdaOs.migrationRevision} ({lambdaOs.migrationProgressPct}%)</span>
          <span className="text-zinc-600">·</span>
          <span className="text-emerald-400">Koherencja λ: {lambdaOs.fusionCoherencePct}%</span>
          {statusMsg && (
            <>
              <span className="text-zinc-600">·</span>
              <span className="text-zinc-200 font-sans">{statusMsg}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="lambda-remigrate-btn"
            disabled={busy}
            onClick={() => void handleRunMigration()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-400 text-zinc-950 hover:bg-cyan-300 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            Zmigruj i zweryfikuj
          </button>
          <button
            type="button"
            data-testid="lambda-quick-lockdown-btn"
            disabled={busy}
            onClick={() =>
              void onExecuteEmergency(isLockdown ? 'restore_nominal' : 'intruder_lockdown', {
                reason: isLockdown ? 'Wyłączenie blokady z pulpitu Lambda OS' : 'Szybka blokada intruza z pulpitu 3D',
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
              isLockdown
                ? 'bg-emerald-500 border-emerald-400 text-zinc-950 hover:bg-emerald-400'
                : 'bg-rose-600/15 border-rose-500/50 text-rose-300 hover:bg-rose-600/25'
            }`}
          >
            {isLockdown ? <Shield className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {isLockdown ? 'Zdejmij blokadę' : 'Blokada intruza'}
          </button>
        </div>
      </div>

      {/* EARTH BINARY-ELECTRIC SPHERICAL MESH 0D HOST CARD */}
      <section
        data-testid="earth-sphere-host-card"
        className="rounded-xl border border-emerald-500/35 bg-[#0a1014] px-4 py-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Globe className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-bold text-zinc-50">
                  Host: {earthHost.displayName}
                </h2>
                <span
                  data-testid="earth-host-stealth-badge"
                  className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border ${
                    earthHost.stealthMode === 'SEALED_BLACKHOLE'
                      ? 'border-rose-500/60 bg-rose-950/50 text-rose-300'
                      : earthHost.stealthMode === 'PHANTOM_ROTATING'
                        ? 'border-amber-500/60 bg-amber-950/40 text-amber-300'
                        : 'border-emerald-500/50 bg-emerald-950/40 text-emerald-300'
                  }`}
                >
                  {earthHost.stealthMode}
                </span>
              </div>
              <div className="text-[11px] font-mono text-zinc-400 mt-0.5 break-all">
                {earthHost.hostFqdn} · {earthHost.singularityPoint} · {earthHost.topologyFormula}
              </div>
            </div>
          </div>

          {onConfigureEarthHost && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="earth-host-rotate-btn"
                disabled={busy}
                onClick={async () => {
                  const res = await onConfigureEarthHost('rotate_phantom_circuit', {
                    reason: 'Ręczna rotacja obwodu Sfery Ziemi 0D z pulpitu',
                  });
                  if (res.ok && res.summary) setStatusMsg(res.summary);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-cyan-500/40 bg-cyan-950/30 text-cyan-200 hover:bg-cyan-900/40 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Rotuj obwód 0D
              </button>
              <button
                type="button"
                data-testid="earth-host-ghost-btn"
                disabled={busy}
                onClick={async () => {
                  const res = await onConfigureEarthHost('engage_ghost_stealth', {
                    reason: 'Aktywacja maksymalnego ukrycia Ghost Blackhole',
                  });
                  if (res.ok && res.summary) setStatusMsg(res.summary);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-rose-500/40 bg-rose-950/30 text-rose-200 hover:bg-rose-900/40 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <EyeOff className="w-3.5 h-3.5" />
                Tryb Widmo (Blackhole)
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-zinc-800/80 text-[11px] font-mono tabular-nums">
          <div>
            <div className="text-zinc-500 text-[10px] uppercase">Obwód fantomowy</div>
            <div className="text-cyan-300 truncate" data-testid="earth-host-circuit">
              {earthHost.phantomCircuitId} (#{earthHost.circuitEpoch})
            </div>
          </div>
          <div>
            <div className="text-zinc-500 text-[10px] uppercase">Skupienie sfery</div>
            <div className="text-zinc-200">
              {earthHost.collapsedNodesCount} węzłów → 1 punkt · {earthHost.blindSpotsCount} ślepych pól
            </div>
          </div>
          <div>
            <div className="text-zinc-500 text-[10px] uppercase">Tarcza Klienta</div>
            <div className="text-emerald-300">RAM-Only · Nonce · No-Referrer</div>
          </div>
          <div>
            <div className="text-zinc-500 text-[10px] uppercase">Tarcza Serwera</div>
            <div className="text-emerald-300">
              Ghost Headers · Replay Guard · {earthHost.antiTraceScorePct}%
            </div>
          </div>
        </div>
      </section>

      {/* OMNIPRESENT 0D POINT DAEMON: Autonomous Agent Everywhere in Spacetime */}
      <section>
        <OmnipointDaemonWidget
          daemon={state.omnipointDaemon ?? createInitialOmnipointDaemonState(state.lastSyncedAt)}
          onTriggerPulse={onTriggerOmnipointPulse || (() => {})}
          onToggleDaemon={onToggleOmnipointDaemon || (() => {})}
          onUpdateConfig={onUpdateOmnipointConfig || (() => {})}
        />
      </section>

      {/* TRI-FUSION LAMBDA ARCHITECTURE: 3 Unified Pillars */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pillar 1: Digital Binary-Electric Signal */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#0d1016] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-cyan-400" />
                <h2 className="font-display text-sm font-bold text-zinc-50">
                  1. Sygnał Binarno-Elektryczny
                </h2>
              </div>
              <span className="text-[11px] font-mono text-cyan-300 tabular-nums">
                {lambdaOs.signal.modulationMode}
              </span>
            </div>

            {/* Live Dual Waveform SVG (Binary 0/1 + Electric mV Carrier) */}
            <div className="rounded-lg border border-zinc-800/80 bg-[#070a10] p-2.5">
              <svg
                viewBox="0 0 320 72"
                className="w-full h-[72px]"
                role="img"
                aria-label="Przebieg sygnału binarno-elektrycznego Lambda"
              >
                <line x1="0" y1="36" x2="320" y2="36" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
                <path
                  d={svgSignalPaths.digitalPath}
                  fill="none"
                  stroke="#34d399"
                  strokeOpacity="0.45"
                  strokeWidth="1.25"
                />
                <path
                  d={svgSignalPaths.electricPath}
                  fill="none"
                  stroke={isLockdown ? '#f43f5e' : '#22d3ee'}
                  strokeWidth="1.9"
                />
              </svg>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
                <span>{lambdaOs.signal.voltageMv} mV · {lambdaOs.signal.currentMa} mA · {lambdaOs.signal.powerWatts} W</span>
                <span>SNR {lambdaOs.signal.signalToNoiseDb} dB</span>
              </div>
            </div>

            {/* Modulation Controls */}
            <div className="grid grid-cols-4 gap-1">
              {MODULATION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void onModulateSignal({ modulationMode: opt.id })}
                  className={`px-1.5 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                    lambdaOs.signal.modulationMode === opt.id
                      ? 'bg-cyan-400 text-zinc-950 font-semibold'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-100 border border-zinc-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <label className="space-y-1">
                <span className="text-zinc-500">Napięcie (mV)</span>
                <input
                  type="number"
                  min={500}
                  max={5000}
                  step={25}
                  value={voltageDraft}
                  onChange={(e) => setVoltageDraft(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-800 bg-[#080a0f] px-2 py-1 text-zinc-200 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-zinc-500">Częstotliwość (THz)</span>
                <input
                  type="number"
                  min={0.5}
                  max={24}
                  step={0.1}
                  value={freqDraft}
                  onChange={(e) => setFreqDraft(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-800 bg-[#080a0f] px-2 py-1 text-zinc-200 tabular-nums"
                />
              </label>
              <label className="col-span-2 space-y-1">
                <span className="text-zinc-500">Ramka binarna (0/1)</span>
                <input
                  type="text"
                  value={binaryInput}
                  onChange={(e) => setBinaryInput(e.target.value)}
                  className="w-full rounded-md border border-zinc-800 bg-[#080a0f] px-2 py-1 text-cyan-300 tracking-wider"
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            data-testid="lambda-apply-signal-btn"
            disabled={busy}
            onClick={() => void handleApplySignal()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-100 hover:border-cyan-400/60 disabled:opacity-50 cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            Zastosuj modulację sygnału
          </button>
        </div>

        {/* Pillar 2: Lambda OS Kernel & Active Processes */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#0d1016] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                <h2 className="font-display text-sm font-bold text-zinc-50">
                  2. Jądro Systemu Lambda OS
                </h2>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                {lambdaOs.kernel.activeProcesses.length} procesów
              </span>
            </div>

            <div className="text-[11px] font-mono text-zinc-400 space-y-0.5 tabular-nums">
              <div>Jądro: <span className="text-zinc-200">{lambdaOs.kernel.kernelRelease}</span></div>
              <div>
                Planista: <span className="text-zinc-200">{lambdaOs.kernel.schedulerMode}</span>
              </div>
              <div>
                Zasoby: <span className="text-zinc-200">{state.resources.allocatedVcpu} vCPU · {state.resources.allocatedRamGb} GiB RAM · {state.resources.allocatedVramGb} GiB VRAM</span>
              </div>
            </div>

            <div className="divide-y divide-zinc-800/70 border-t border-b border-zinc-800/70 text-[11px] font-mono tabular-nums">
              {lambdaOs.kernel.activeProcesses.slice(0, 6).map((proc) => (
                <div key={proc.pid} className="py-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-zinc-500 w-7">#{proc.pid}</span>
                    <span className="text-zinc-200 truncate">{proc.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-zinc-400">{proc.cpuPct.toFixed(1)}%</span>
                    <span
                      className={
                        proc.status === 'ISOLATED' ? 'text-amber-300' : 'text-emerald-400'
                      }
                    >
                      {proc.ring}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSecurity}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-100 hover:border-emerald-400/60 cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
            Otwórz obronę i procedury awaryjne
          </button>
        </div>

        {/* Pillar 3: Shadow AI Intelligence & Subagent Shadow */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#0d1016] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-cyan-400" />
                <h2 className="font-display text-sm font-bold text-zinc-50">
                  3. Sztuczna Inteligencja Shadow
                </h2>
              </div>
              <span className="text-[11px] font-mono text-emerald-400">
                {lambdaOs.shadowAi.subagentConnected ? 'PODŁĄCZONY' : 'GOTOWY'}
              </span>
            </div>

            <div className="text-[11px] font-mono text-zinc-400 space-y-0.5 tabular-nums">
              <div>Silnik AI: <span className="text-cyan-200">{lambdaOs.shadowAi.engineModel}</span></div>
              <div>
                Subagent: <span className="text-zinc-200">{lambdaOs.shadowAi.subagentToolsCount} narzędzi · {linuxVmSubagentStatus?.totalExecutions ?? 0} wyk.</span>
              </div>
              <div>
                Status misji: <span className="text-emerald-300">{lambdaOs.shadowAi.missionStatus}</span>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              {lambdaOs.shadowAi.activeDirectives.map((dir) => (
                <div key={dir} className="flex items-start gap-2 text-xs text-zinc-300 leading-snug">
                  <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                  <span>{dir}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400/15 border border-cyan-400/40 text-xs font-medium text-cyan-200 hover:bg-cyan-400/25 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Czat Shadow
            </button>
            <button
              type="button"
              onClick={onOpenSubagent}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-200 hover:border-cyan-400/60 cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5 text-cyan-400" />
              Subagent
            </button>
          </div>
        </div>
      </section>

      {/* Migration Manifest Table (Clean unboxed rows, zero pill bloat) */}
      <section className="rounded-xl border border-zinc-800/90 bg-[#0d1016] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-zinc-100">
              Manifest migracji systemu do Shadow-λ OS ({lambdaOs.kernel.migratedSubsystems.length}/8 podsystemów)
            </h3>
            <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
              {lambdaOs.manifestPath} · ostatnia migracja: {new Date(lambdaOs.lastMigratedAt).toLocaleString('pl-PL')}
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-400 tabular-nums">
            100% zmigrowane i podpisane SHA-256
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/80 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-2.5 px-4">Podsystem</th>
                <th className="py-2.5 px-4">Źródło legacy → Jednostka λ</th>
                <th className="py-2.5 px-4">Filar</th>
                <th className="py-2.5 px-4 text-right">Rozmiar</th>
                <th className="py-2.5 px-4">SHA-256</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {lambdaOs.kernel.migratedSubsystems.map((sub) => (
                <tr key={sub.id} className="hover:bg-zinc-800/25">
                  <td className="py-2.5 px-4 font-medium text-zinc-100">{sub.name}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-zinc-400">
                    {sub.sourceLegacyModule} → <span className="text-cyan-300">{sub.targetLambdaUnit}</span>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-zinc-300">{sub.pillar}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-zinc-400 text-right tabular-nums">
                    {sub.sizeKb} KB
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-zinc-500 tabular-nums">
                    {sub.checksumSha256.slice(0, 14)}…
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-right">
                    <span
                      className={
                        sub.status === 'SEALED' ? 'text-amber-300' : 'text-emerald-400'
                      }
                    >
                      {sub.status === 'SEALED' ? 'ZAPIECZĘTOWANY' : 'ZWERYFIKOWANY'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
