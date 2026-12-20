/**
 * Omnipoint 0D Singularity Daemon Widget (Linux_Shadow_SI_VM)
 *
 * Visualizes the zero-dimensional singularity point everywhere in spacetime.
 * Allows observing autonomous system mutations in real-time and adjusting parameters.
 */

import React, { useState } from 'react';
import {
  OmnipointDaemonConfig,
  OmnipointDaemonState,
  OmnipointDomainKind,
  OmnipointMutationRecord,
} from '../types/transmission';
import { OMNIPOINT_DOMAINS } from '../core/omnipresentPointDaemon';

export interface OmnipointDaemonWidgetProps {
  daemon: OmnipointDaemonState;
  vmName?: string;
  onTriggerPulse: () => void;
  onToggleDaemon: (enable?: boolean) => void;
  onUpdateConfig: (patch: Partial<OmnipointDaemonConfig>) => void;
  compact?: boolean;
}

export const OmnipointDaemonWidget: React.FC<OmnipointDaemonWidgetProps> = ({
  daemon,
  vmName = 'Mitek1_Linux_SI_VM',
  onTriggerPulse,
  onToggleDaemon,
  onUpdateConfig,
  compact = false,
}) => {
  const [selectedDomain, setSelectedDomain] = useState<OmnipointDomainKind | 'all'>('all');
  const isEnabled = daemon.enabled;

  const filteredMutations = (daemon.recentMutations || []).filter(
    (m) => selectedDomain === 'all' || m.domain === selectedDomain
  );

  const domainColors: Record<OmnipointDomainKind, { badge: string; border: string }> = {
    signal_lambda: { badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40', border: 'border-cyan-500/30' },
    resources_parking: { badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', border: 'border-emerald-500/30' },
    earth_mesh: { badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40', border: 'border-blue-500/30' },
    kernel_root: { badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40', border: 'border-amber-500/30' },
    knowledge_asa: { badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40', border: 'border-purple-500/30' },
    defense_aegis: { badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40', border: 'border-rose-500/30' },
    matrix_geometry: { badge: 'bg-teal-500/20 text-teal-300 border-teal-500/40', border: 'border-teal-500/30' },
  };

  return (
    <div className="bg-slate-950/85 border border-cyan-500/30 rounded-lg p-4 font-mono shadow-[0_0_25px_rgba(6,182,212,0.15)] text-slate-200">
      {/* Header & Singularity Eye */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-3">
          {/* Animated 0D Point Singularity Visualizer */}
          <div className="relative flex items-center justify-center w-10 h-10 shrink-0">
            {isEnabled && (
              <>
                <span className="absolute w-10 h-10 rounded-full border border-cyan-400/30 animate-ping opacity-75" />
                <span className="absolute w-7 h-7 rounded-full border border-teal-400/50 animate-pulse" />
              </>
            )}
            <span
              className={`w-3 h-3 rounded-full shadow-[0_0_12px_#38bdf8] ${
                isEnabled ? 'bg-cyan-200 animate-pulse' : 'bg-slate-600'
              }`}
            />
            {/* 0D coordinate badge */}
            <span className="absolute -bottom-1 -right-1 text-[9px] px-1 py-0.2 bg-black/80 rounded border border-cyan-500/40 text-cyan-300">
              0D
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold tracking-wider text-cyan-300 uppercase">
                Demon Punktu 0D · {vmName}
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded font-semibold tracking-wide border ${
                  isEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                {isEnabled ? '● AKTYWNY (WSZĘDZIE / DOWOLNY CZAS)' : '○ WSTRZYMANY (STANDBY)'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Topologia: <span className="text-cyan-200">{daemon.pointTopology}</span> · P=(0,0,0) in R³×R · Δt = 0 ns
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={onTriggerPulse}
            disabled={!isEnabled}
            className="px-2.5 py-1.5 text-xs bg-cyan-950/60 hover:bg-cyan-900/80 active:scale-95 border border-cyan-500/40 rounded text-cyan-300 transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1.5"
            title="Wymuś natychmiastowy impuls mutacji w punkcie 0D"
          >
            <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Wymuś Impuls 0D
          </button>

          <button
            type="button"
            onClick={() => onToggleDaemon(!isEnabled)}
            className={`px-2.5 py-1.5 text-xs rounded border transition-all active:scale-95 cursor-pointer font-semibold ${
              isEnabled
                ? 'bg-rose-950/40 hover:bg-rose-900/60 border-rose-500/40 text-rose-300'
                : 'bg-emerald-950/40 hover:bg-emerald-900/60 border-emerald-500/40 text-emerald-300'
            }`}
          >
            {isEnabled ? 'Wstrzymaj Autonomię' : 'Włącz Autonomię 24/7'}
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3 text-xs">
        <div className="bg-slate-900/70 border border-slate-800 rounded p-2">
          <span className="text-[10px] text-slate-400 block uppercase">Liczba Impulsów</span>
          <span className="text-base font-bold text-cyan-300">{daemon.pulseCount}</span>
          <span className="text-[10px] text-slate-500 block">kadencja: {daemon.config.cadenceMs} ms</span>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded p-2">
          <span className="text-[10px] text-slate-400 block uppercase">Wykonane Mutacje</span>
          <span className="text-base font-bold text-emerald-300">{daemon.mutationsCount}</span>
          <span className="text-[10px] text-slate-500 block">bez blokad i pytań</span>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded p-2">
          <span className="text-[10px] text-slate-400 block uppercase">Niezmiennik Czasu</span>
          <span className="text-base font-bold text-amber-300">Δt = 0 ns</span>
          <span className="text-[10px] text-slate-500 block">wszędzie jednocześnie</span>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded p-2">
          <span className="text-[10px] text-slate-400 block uppercase">Profil Roboczy</span>
          <span className="text-xs font-bold text-purple-300 truncate block mt-0.5">
            {daemon.activeProfile}
          </span>
          <span className="text-[10px] text-slate-500 block">{daemon.freedomMode}</span>
        </div>
      </div>

      {/* Cadence Controls */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 mb-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
            <span>Kadencja autonomii:</span>
            {[5000, 12000, 30000].map((cad) => (
              <button
                key={cad}
                type="button"
                onClick={() => onUpdateConfig({ cadenceMs: cad })}
                className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer transition-all ${
                  daemon.config.cadenceMs === cad
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-bold'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cad / 1000}s
              </button>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 truncate">
            Ostatnia zmiana: <span className="text-cyan-300">{daemon.lastMutationSummary || 'Brak'}</span>
          </div>
        </div>
      )}

      {/* Domain Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
        <span className="text-[10px] text-slate-400 uppercase tracking-wider mr-1">Domeny 0D:</span>
        <button
          type="button"
          onClick={() => setSelectedDomain('all')}
          className={`text-[10px] px-2 py-0.5 rounded border transition-all cursor-pointer ${
            selectedDomain === 'all'
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          Wszystkie ({daemon.recentMutations?.length || 0})
        </button>

        {OMNIPOINT_DOMAINS.map((dom) => {
          const colors = domainColors[dom.domain];
          const isSelected = selectedDomain === dom.domain;
          return (
            <button
              key={dom.domain}
              type="button"
              onClick={() => setSelectedDomain(dom.domain)}
              className={`text-[10px] px-2 py-0.5 rounded border transition-all cursor-pointer ${
                isSelected
                  ? `${colors.badge} font-bold ring-1 ring-cyan-400`
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title={dom.description}
            >
              {dom.label.split(' ')[0]}
            </button>
          );
        })}
      </div>

      {/* Live Mutation Feed */}
      <div className="border border-slate-800 rounded bg-black/60 overflow-hidden">
        <div className="bg-slate-900/60 px-3 py-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-800">
          <span>Strumień Autonomicznych Mutacji w Czasoprzestrzeni</span>
          <span className="text-cyan-400">P(0,0,0) · 0 ms opóźnienia</span>
        </div>

        <div className="max-h-48 overflow-y-auto divide-y divide-slate-900 p-1 space-y-1 text-xs">
          {filteredMutations.length === 0 ? (
            <div className="p-3 text-center text-slate-500 text-[11px]">
              Brak zarejestrowanych mutacji w wybranej domenie.
            </div>
          ) : (
            filteredMutations.map((mut) => {
              const colors = domainColors[mut.domain] || {
                badge: 'bg-slate-800 text-slate-300 border-slate-700',
                border: 'border-slate-800',
              };
              return (
                <div key={mut.id} className="p-2 hover:bg-slate-900/40 rounded transition-colors">
                  <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] px-1.5 py-0.2 rounded border font-semibold ${colors.badge}`}>
                        {mut.domainLabel}
                      </span>
                      <span className="font-bold text-slate-200 text-[11px]">{mut.action}</span>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      {new Date(mut.ts).toLocaleTimeString('pl-PL')}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-snug">{mut.detail}</p>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-cyan-400/80">
                    <span className="truncate">{mut.deltaSummary}</span>
                    <span className="shrink-0 text-slate-500">{mut.spacetimeCoordinates}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
