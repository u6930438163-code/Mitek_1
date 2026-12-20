import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  EyeOff,
  Globe,
  History,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Wrench,
} from 'lucide-react';
import {
  createInitialEarthSphereHostState,
  verifyForensicChain,
  type EarthSphereHostAction,
  type LambdaEmergencyProcedureId,
  type LambdaOsState,
} from '../core/lambdaOsEngine';
import type { VmTransmissionState } from '../types/transmission';

interface LambdaSecurityCenterProps {
  state: VmTransmissionState;
  lambdaOs: LambdaOsState;
  busy: boolean;
  onExecuteEmergency: (
    procedure: LambdaEmergencyProcedureId,
    options?: { reason?: string; checkpointId?: string }
  ) => Promise<{ ok: boolean; summary?: string; error?: string }>;
  onConfigureEarthHost?: (
    action: EarthSphereHostAction,
    options?: { reason?: string }
  ) => Promise<{ ok: boolean; summary?: string; error?: string }>;
  onRunAegisAudit?: () => Promise<{ ok: boolean; error?: string }>;
  onEncryptVault?: () => Promise<{ ok: boolean; error?: string }>;
  onVerifyVault?: () => Promise<{ ok: boolean; error?: string }>;
}

export const LambdaSecurityCenter: React.FC<LambdaSecurityCenterProps> = ({
  state,
  lambdaOs,
  busy,
  onExecuteEmergency,
  onConfigureEarthHost,
  onRunAegisAudit,
  onEncryptVault,
  onVerifyVault,
}) => {
  const earthHost = lambdaOs.earthSphereHost ?? createInitialEarthSphereHostState();
  const [checkpointLabel, setCheckpointLabel] = useState('');
  const [incidentReason, setIncidentReason] = useState('');
  const [actionFeedback, setActionFeedback] = useState<{
    tone: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);

  const chainVerification = useMemo(
    () => verifyForensicChain(lambdaOs.security.forensicChain),
    [lambdaOs.security.forensicChain]
  );

  const runProcedure = async (
    procedure: LambdaEmergencyProcedureId,
    options?: { reason?: string; checkpointId?: string }
  ) => {
    setActionFeedback(null);
    const res = await onExecuteEmergency(procedure, options);
    if (res.ok) {
      setActionFeedback({
        tone: procedure === 'intruder_lockdown' ? 'warn' : 'ok',
        text: res.summary || `Wykonano procedurę: ${procedure}`,
      });
      if (procedure === 'snapshot_checkpoint') {
        setCheckpointLabel('');
      }
    } else {
      setActionFeedback({
        tone: 'err',
        text: res.error || 'Nie udało się wykonać procedury awaryjnej.',
      });
    }
  };

  const threat = lambdaOs.security.threatLevel;
  const isCritical = threat === 'SEALED_LOCKDOWN' || threat === 'INTRUDER_ALERT';
  const telemetry = lambdaOs.security.intrusionTelemetry;

  return (
    <div className="space-y-6" data-testid="lambda-security-center">
      {/* Top Security Posture Summary (Single-elevation flat surface, zero nested cards) */}
      <section className="rounded-xl border border-zinc-800/90 bg-[#0d1016] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500">
              Centrum Obrony i Procedur Awaryjnych · Shadow-λ OS
            </div>
            <div className="flex items-center gap-2.5">
              {isCritical ? (
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              )}
              <h2 className="font-display text-lg font-bold text-zinc-50">
                Poziom zagrożenia:{' '}
                <span
                  data-testid="security-threat-level"
                  className={
                    isCritical
                      ? 'text-rose-400'
                      : threat === 'ELEVATED'
                        ? 'text-amber-300'
                        : 'text-emerald-400'
                  }
                >
                  {threat === 'SEALED_LOCKDOWN'
                    ? 'BLOKADA ZERO-TRUST (LOCKDOWN)'
                    : threat === 'INTRUDER_ALERT'
                      ? 'WYKRYTO INTRUZÓW (ALARM)'
                      : threat === 'ELEVATED'
                        ? 'PODWYŻSZONA CZUJNOŚĆ'
                        : 'NOMINALNY · PEŁNA OCHRONA'}
                </span>
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lambdaOs.security.lockdownActive ? (
              <button
                type="button"
                data-testid="btn-restore-nominal"
                disabled={busy}
                onClick={() =>
                  void runProcedure('restore_nominal', {
                    reason: 'Operator potwierdził czystość kanału',
                  })
                }
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                Przywróć tryb nominalny
              </button>
            ) : (
              <button
                type="button"
                data-testid="btn-intruder-lockdown"
                disabled={busy}
                onClick={() =>
                  void runProcedure('intruder_lockdown', {
                    reason: incidentReason.trim() || 'Natychmiastowa reakcja na intruza (Zero-Trust)',
                  })
                }
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-4 h-4" />
                Blokada intruza (Zero-Trust)
              </button>
            )}
          </div>
        </div>

        {/* Clean Unboxed Key Security Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800/80 text-xs font-mono tabular-nums">
          <div className="p-4 space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Zablokowani intruzi</div>
            <div className="text-xl font-display font-bold text-zinc-100">
              {telemetry.unauthorizedBlocked + telemetry.impersonationBlocked + telemetry.intrusionProbesBlocked}
            </div>
            <div className="text-[11px] text-zinc-400">
              Podszycia: {telemetry.impersonationBlocked} · Sondy: {telemetry.intrusionProbesBlocked}
            </div>
          </div>
          <div className="p-4 space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Epoka klucza sesji</div>
            <div className="text-xl font-display font-bold text-cyan-300" data-testid="security-key-epoch">
              #{telemetry.sessionKeyEpoch}
            </div>
            <div className="text-[11px] text-zinc-400">
              Aktywne sesje: {telemetry.activeOperatorSessions}
            </div>
          </div>
          <div className="p-4 space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Skarbiec QVAULT-2.0</div>
            <div className="text-xl font-display font-bold text-emerald-400">
              {state.cryptoVault?.encrypted || lambdaOs.security.vaultSealed ? 'ZAPIECZĘTOWANY' : 'GOTOWY'}
            </div>
            <div className="text-[11px] text-zinc-400">
              Dual-AEAD · {state.cryptoVault?.encryptedFilesCount ?? 8} obiektów
            </div>
          </div>
          <div className="p-4 space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Łańcuch audytu SHA-256</div>
            <div
              data-testid="forensic-chain-status"
              className={`text-xl font-display font-bold ${
                chainVerification.valid ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {chainVerification.valid ? 'SPÓJNY' : 'NARUSZONY'}
            </div>
            <div className="text-[11px] text-zinc-400">
              Zweryfikowano {chainVerification.checkedCount} wpisów
            </div>
          </div>
        </div>
      </section>

      {actionFeedback && (
        <div
          role="status"
          data-testid="emergency-feedback-banner"
          className={`rounded-xl border px-4 py-3 text-xs font-mono ${
            actionFeedback.tone === 'err'
              ? 'border-rose-500/50 bg-rose-950/30 text-rose-200'
              : actionFeedback.tone === 'warn'
                ? 'border-amber-500/50 bg-amber-950/30 text-amber-200'
                : 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
          }`}
        >
          {actionFeedback.text}
        </div>
      )}

      {/* Earth Binary-Electric Spherical Mesh 0D Ghost Stealth Defense Panel */}
      <section className="rounded-xl border border-emerald-500/35 bg-[#0b1116] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
              <Globe className="w-4 h-4" />
              <span>Host Sfery Ziemi 0D · Ochrona Ghost Zero-Trace</span>
            </div>
            <div className="text-xs font-mono text-zinc-300">
              {earthHost.hostFqdn} · Punkt: {earthHost.singularityPoint} · Obwód: {earthHost.phantomCircuitId} (#{earthHost.circuitEpoch}) · Tryb: <strong className="text-cyan-300">{earthHost.stealthMode}</strong>
            </div>
          </div>
          {onConfigureEarthHost && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="security-earth-rotate-btn"
                disabled={busy}
                onClick={async () => {
                  const res = await onConfigureEarthHost('rotate_phantom_circuit', {
                    reason: incidentReason.trim() || 'Rotacja obwodu Sfery Ziemi 0D z centrum obrony',
                  });
                  setActionFeedback({
                    tone: res.ok ? 'ok' : 'err',
                    text: res.summary || res.error || 'Zrotowano obwód Sfery Ziemi 0D.',
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-cyan-500/40 bg-cyan-950/30 text-cyan-200 hover:bg-cyan-900/40 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Rotuj obwód 0D
              </button>
              <button
                type="button"
                data-testid="security-earth-ghost-btn"
                disabled={busy}
                onClick={async () => {
                  const res = await onConfigureEarthHost('engage_ghost_stealth', {
                    reason: incidentReason.trim() || 'Aktywacja Trybu Widmo SEALED_BLACKHOLE',
                  });
                  setActionFeedback({
                    tone: res.ok ? 'warn' : 'err',
                    text: res.summary || res.error || 'Aktywowano Tryb Widmo (Blackhole).',
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-500/40 bg-rose-950/30 text-rose-200 hover:bg-rose-900/40 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <EyeOff className="w-3.5 h-3.5" />
                Tryb Widmo (Blackhole)
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-zinc-400">
          <span>Anty-Śledzenie: <strong className="text-emerald-300">{earthHost.antiTraceScorePct}%</strong></span>
          <span>·</span>
          <span>Klient: RAM-Only + Anti-Replay Nonce + No-Referrer</span>
          <span>·</span>
          <span>Serwer: Ukryty odcisk + Double VPN Earth-0D + Honeypot</span>
        </div>
      </section>

      {/* Emergency Procedures Playbook Grid */}
      <section className="rounded-xl border border-zinc-800/90 bg-[#0d1016] p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-zinc-800/80">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-50">
              Procedury awaryjne (Intruz / Awaria / Odzyskiwanie)
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Natychmiastowe działania wykonywane po stronie serwera z pełnym zapisem w łańcuchu SHA-256.
            </p>
          </div>
          <input
            type="text"
            value={incidentReason}
            onChange={(e) => setIncidentReason(e.target.value)}
            placeholder="Opcjonalny powód do dziennika audytu..."
            className="w-full sm:w-72 rounded-lg border border-zinc-800 bg-[#080a0f] px-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-400/60"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {/* 1. Intruder Lockdown */}
          <div className="rounded-lg border border-zinc-800/90 bg-[#11151d] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Protokół ZERO-TRUST (Intruz)</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Natychmiast odcina sieć WAN (Air-Gap), unieważnia obce sesje, rotuje epokę klucza, szyfruje sygnał λ i blokuje jądro w trybie RESTRICTED.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runProcedure('intruder_lockdown', {
                  reason: incidentReason.trim() || 'Ręczna aktywacja Zero-Trust',
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-rose-600/90 text-white hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Aktywuj pełną blokadę
            </button>
          </div>

          {/* 2. Panic Key Rotation */}
          <div className="rounded-lg border border-zinc-800/90 bg-[#11151d] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>Awaryjna rotacja kluczy i sesji</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Unieważnia wszystkie aktywne tokeny poza Twoją bieżącą sesją i podnosi epokę kryptograficzną bez wyłączania rdzenia AI.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-panic-rotate"
              disabled={busy}
              onClick={() => void runProcedure('panic_key_rotation', { reason: incidentReason.trim() || undefined })}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border border-amber-500/40 bg-amber-500/12 text-amber-200 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Zrotuj klucze teraz
            </button>
          </div>

          {/* 3. Air-Gap Isolation */}
          <div className="rounded-lg border border-zinc-800/90 bg-[#11151d] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
                <ShieldOff className="w-4 h-4 shrink-0" />
                <span>Izolacja Air-Gap (0-WAN)</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Przełącza zaporę sieciową w tryb pełnej izolacji lokalnej — blokuje cały ruch wychodzący i przychodzący poza lokalnym hostem.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-airgap-seal"
              disabled={busy}
              onClick={() => void runProcedure('air_gap_seal', { reason: incidentReason.trim() || undefined })}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border border-cyan-500/40 bg-cyan-500/12 text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50 cursor-pointer"
            >
              <ShieldOff className="w-3.5 h-3.5" />
              {lambdaOs.security.airGapActive ? 'Wyłącz izolację Air-Gap' : 'Włącz izolację Air-Gap'}
            </button>
          </div>

          {/* 4. Self-Healing Integrity */}
          <div className="rounded-lg border border-zinc-800/90 bg-[#11151d] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <Wrench className="w-4 h-4 shrink-0" />
                <span>Autonaprawa integralności</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Weryfikuje sumy SHA-256 wszystkich 8 podsystemów, sprawdza spójność czarnej skrzynki, pieczętuje QVAULT-2.0 i naprawia rozbieżności.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-self-heal"
              disabled={busy}
              onClick={() => void runProcedure('self_heal_integrity', { reason: incidentReason.trim() || undefined })}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border border-emerald-500/40 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              Uruchom autonaprawę
            </button>
          </div>

          {/* 5. Snapshot Checkpoint */}
          <div className="rounded-lg border border-zinc-800/90 bg-[#11151d] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <BookmarkPlus className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Punkt przywracania (Migawka)</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Zapisuje podpisany stan Shadow-λ OS przed zmianami, aby w razie błędu móc wrócić jednym kliknięciem.
              </p>
              <input
                type="text"
                value={checkpointLabel}
                onChange={(e) => setCheckpointLabel(e.target.value)}
                placeholder="Nazwa migawki (np. Przed aktualizacją)"
                className="w-full rounded-md border border-zinc-800 bg-[#080a0f] px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-400/60"
              />
            </div>
            <button
              type="button"
              data-testid="btn-create-checkpoint"
              disabled={busy}
              onClick={() =>
                void runProcedure('snapshot_checkpoint', {
                  reason: checkpointLabel.trim() || undefined,
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border border-zinc-700 bg-zinc-800/80 text-zinc-100 hover:border-cyan-400/60 disabled:opacity-50 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-cyan-400" />
              Zapisz punkt przywracania
            </button>
          </div>

          {/* 6. Vault & Audit Controls */}
          <div className="rounded-lg border border-zinc-800/90 bg-[#11151d] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>QVAULT-2.0 & Audyt AEGIS-2</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Zaszyfruj lub zweryfikuj skarbiec kryptograficzny Dual-AEAD albo uruchom pełny audyt bezpieczeństwa systemu.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {onEncryptVault && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onEncryptVault()}
                  className="px-2.5 py-2 rounded-lg text-xs font-medium border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-emerald-400/60 disabled:opacity-50 cursor-pointer"
                >
                  Zaszyfruj Vault
                </button>
              )}
              {onVerifyVault && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onVerifyVault()}
                  className="px-2.5 py-2 rounded-lg text-xs font-medium border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-cyan-400/60 disabled:opacity-50 cursor-pointer"
                >
                  Weryfikuj Vault
                </button>
              )}
              {onRunAegisAudit && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onRunAegisAudit()}
                  className="col-span-2 px-2.5 py-2 rounded-lg text-xs font-medium border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50 cursor-pointer"
                >
                  Pełny audyt bezpieczeństwa AEGIS-2
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Checkpoints & Instant Rollback Table */}
      <section className="rounded-xl border border-zinc-800/90 bg-[#0d1016] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            <h3 className="font-display text-sm font-bold text-zinc-100">
              Punkty przywracania i natychmiastowy Rollback ({lambdaOs.security.checkpoints.length})
            </h3>
          </div>
          <span className="text-[11px] font-mono text-zinc-500">Odzyskiwanie po awarii lub błędzie</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/80 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-2.5 px-4">ID / Etykieta</th>
                <th className="py-2.5 px-4">Sygnał λ</th>
                <th className="py-2.5 px-4">Skrót SHA-256</th>
                <th className="py-2.5 px-4">Utworzono</th>
                <th className="py-2.5 px-4 text-right">Akcja</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 font-mono tabular-nums">
              {lambdaOs.security.checkpoints.map((chk) => (
                <tr key={chk.id} className="hover:bg-zinc-800/25">
                  <td className="py-2.5 px-4 font-sans">
                    <div className="font-medium text-zinc-100">{chk.label}</div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      {chk.id} · rev #{chk.migrationRevision} · {chk.createdBy}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-cyan-300">
                    {chk.signalSnapshot.modulationMode} · {chk.signalSnapshot.voltageMv} mV
                  </td>
                  <td className="py-2.5 px-4 text-zinc-400">{chk.stateDigestSha256.slice(0, 16)}…</td>
                  <td className="py-2.5 px-4 text-zinc-400">
                    {new Date(chk.createdAt).toLocaleTimeString('pl-PL')}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void runProcedure('rollback_safe_state', { checkpointId: chk.id })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-700 bg-zinc-900 text-[11px] font-sans font-medium text-zinc-200 hover:border-cyan-400/60 hover:text-cyan-200 disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Przywróć
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 8 Active Defense Layers + Tamper-Evident Forensic Audit Log */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Active Defense Layers */}
        <section className="rounded-xl border border-zinc-800/90 bg-[#0d1016] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-800/80 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-zinc-100">
              Aktywne warstwy obrony (
              {lambdaOs.security.defenseModules.filter((m) => m.status !== 'DEGRADED').length}/
              {lambdaOs.security.defenseModules.length})
            </h3>
            <span className="text-[11px] font-mono text-emerald-400">Zero-Trust</span>
          </div>
          <div className="divide-y divide-zinc-800/60">
            {lambdaOs.security.defenseModules.map((mod) => (
              <div key={mod.id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-100">{mod.name}</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">{mod.detail}</div>
                </div>
                <span
                  className={`text-[10px] font-mono whitespace-nowrap shrink-0 mt-0.5 ${
                    mod.status === 'ENFORCED_LOCKDOWN'
                      ? 'text-rose-400'
                      : mod.status === 'DEGRADED'
                        ? 'text-amber-300'
                        : 'text-emerald-400'
                  }`}
                >
                  {mod.status === 'ENFORCED_LOCKDOWN' ? 'LOCKDOWN' : 'AKTYWNA'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Tamper-Evident Forensic Chain */}
        <section className="rounded-xl border border-zinc-800/90 bg-[#0d1016] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-800/80 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-zinc-100">
              Czarna skrzynka audytu (Łańcuch SHA-256)
            </h3>
            <span
              className={`text-[11px] font-mono ${
                chainVerification.valid ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {chainVerification.valid ? 'Integralność 100%' : `Błąd #${chainVerification.brokenAtSeq}`}
            </span>
          </div>
          <div className="divide-y divide-zinc-800/60 max-h-[420px] overflow-y-auto">
            {[...lambdaOs.security.forensicChain].reverse().map((entry) => (
              <div key={entry.id} className="px-5 py-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span
                    className={
                      entry.severity === 'CRITICAL'
                        ? 'text-rose-400 font-semibold'
                        : entry.severity === 'WARN'
                          ? 'text-amber-300 font-semibold'
                          : entry.severity === 'RECOVERY'
                            ? 'text-emerald-400 font-semibold'
                            : 'text-cyan-300'
                    }
                  >
                    #{entry.seq} · {entry.action}
                  </span>
                  <span className="text-zinc-500 tabular-nums">
                    {new Date(entry.ts).toLocaleTimeString('pl-PL')}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{entry.summary}</p>
                <div className="text-[10px] font-mono text-zinc-500 truncate tabular-nums">
                  {entry.actor} · sha256:{entry.entryHash.slice(0, 24)}…
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
