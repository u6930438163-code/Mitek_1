import React, { useState } from 'react';
import { LinuxVmAutonomyMitek1Panel } from './LinuxVmAutonomyMitek1Panel';
import { OmnipointDaemonWidget } from './OmnipointDaemonWidget';
import type {
  Mitek1SubsystemId,
  OmnipointDaemonConfig,
  OmnipointDaemonState,
  VmResourcePatch,
  VmTransmissionState,
} from '../types/transmission';

export interface MitekVmMachinePanelProps {
  state: VmTransmissionState;
  provisioningVm: boolean;
  syncing: boolean;
  linuxVmAutonomyBusy?: boolean;
  onProvisionVm: (options?: {
    vmName?: string;
    vcpu?: number;
    ramGb?: number;
    vramGb?: number;
    resetChat?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onUpdateResources: (patch: VmResourcePatch) => Promise<{ ok: boolean; error?: string }>;
  onTriggerSync: (reason?: string) => Promise<void>;
  onAutonomyAction?: (payload: {
    action:
      | 'enable_all'
      | 'toggle_autonomy'
      | 'toggle_vm_admin'
      | 'toggle_mitek1_admin'
      | 'run_cycle'
      | 'manage_subsystem';
    enabled?: boolean;
    subsystemId?: Mitek1SubsystemId;
    operation?: 'sync' | 'optimize' | 'toggle_auto';
    reason?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  omnipointDaemon: OmnipointDaemonState;
  onTriggerOmnipointPulse: () => void;
  onToggleOmnipointDaemon: (enable?: boolean) => void;
  onUpdateOmnipointConfig: (patch: Partial<OmnipointDaemonConfig>) => void;
}

export const MitekVmMachinePanel: React.FC<MitekVmMachinePanelProps> = ({
  state,
  provisioningVm,
  syncing,
  linuxVmAutonomyBusy = false,
  onProvisionVm,
  onUpdateResources,
  onTriggerSync,
  onAutonomyAction,
  omnipointDaemon,
  onTriggerOmnipointPulse,
  onToggleOmnipointDaemon,
  onUpdateOmnipointConfig,
}) => {
  const [vmName, setVmName] = useState(state.endpoint.vmName || 'Mitek1_Linux_SI_VM');
  const [vcpu, setVcpu] = useState(state.resources.allocatedVcpu);
  const [ramGb, setRamGb] = useState(state.resources.allocatedRamGb);
  const [vramGb, setVramGb] = useState(state.resources.allocatedVramGb);
  const [resetChat, setResetChat] = useState(false);
  const [scalingBusy, setScalingBusy] = useState(false);

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    await onProvisionVm({ vmName, vcpu, ramGb, vramGb, resetChat });
  };

  const applyPreset = async (targetVcpu: number, targetRam: number, targetVram: number) => {
    setScalingBusy(true);
    try {
      await onUpdateResources({
        mode: 'dynamic',
        allocatedVcpu: Math.min(state.resources.hostTotalVcpu, targetVcpu),
        allocatedRamGb: Math.min(state.resources.hostTotalRamGb, targetRam),
        allocatedVramGb: Math.min(state.resources.hostTotalVramGb, targetVram),
        rebalanceNow: true,
      });
    } finally {
      setScalingBusy(false);
    }
  };

  const lastReplyWithModel = [...(state.chatMessages ?? [])]
    .reverse()
    .find((m) => m.role !== 'user' && (m.vllmMeta?.model || m.subagentMeta?.model));
  const activeEngineLabel =
    lastReplyWithModel?.vllmMeta?.model ||
    lastReplyWithModel?.subagentMeta?.model ||
    'Brak jeszcze odpowiedzi (wyświetli rzeczywisty silnik)';

  const specRows: Array<{ label: string; value: string }> = [
    { label: 'Statek-host', value: state.endpoint.stationName },
    { label: 'Maszyna wirtualna', value: state.endpoint.vmName },
    { label: 'Adres węzła', value: state.endpoint.ipAddress },
    { label: 'System i jądro Linux', value: state.endpoint.kernelVersion },
    { label: 'Aktywny silnik SI (ostatnia odpowiedź)', value: activeEngineLabel },
    {
      label: 'Stan zasilania',
      value: state.powerState === 'RUNNING' ? 'Działa (RUNNING)' : 'Zatrzymana (STOPPED)',
    },
    {
      label: 'Przydzielone zasoby',
      value: `${state.resources.allocatedVcpu}/${state.resources.hostTotalVcpu} vCPU · ${state.resources.allocatedRamGb}/${state.resources.hostTotalRamGb} GiB RAM · ${state.resources.allocatedVramGb}/${state.resources.hostTotalVramGb} GiB VRAM`,
    },
    {
      label: 'Obciążenie hosta',
      value: `CPU ${state.metrics.cpuPercent}% · RAM ${state.metrics.memUsedGb}/${state.metrics.memTotalGb} GiB · Rewizja #${state.syncRevision}`,
    },
    {
      label: 'Ochrona i sieć',
      value: `Double VPN: ${state.doubleVpn.tunnelActive ? 'Aktywny' : 'Zablokowany'} · Kernel /root: ${state.kernelRoot?.unlocked ? 'Odblokowany' : 'Ograniczony'}`,
    },
    {
      label: 'Działanie automatyczne 24/7',
      value: `${state.linuxVmAutonomy?.enabled ? 'Aktywne 24/7' : 'Wstrzymane'} · Cykl #${state.linuxVmAutonomy?.cycleCount ?? 1} · Impulsy 0D: ${omnipointDaemon.pulseCount}`,
    },
    {
      label: 'Uprawnienia administracyjne',
      value: `${state.linuxVmAutonomy?.adminPrivilegesVm ? 'Pełny Admin VM (ROOT_ADMIN)' : 'Ograniczone'} · ${state.linuxVmAutonomy?.adminPrivilegesMitek1 ? 'Pełny Admin Statku Mitek_1' : 'Bez admina Mitek_1'}`,
    },
    {
      label: 'Zadanie ciągłe',
      value:
        state.linuxVmAutonomy?.continuousMission ||
        'Zarządzanie całą infrastrukturą (6/6) i dowodzenie statkiem Mitek_1 (24/7)',
    },
  ];

  return (
    <div className="h-full overflow-y-auto scroll-touch-y space-y-6 pr-1">
      {/* Connected VM Specification Table */}
      <section className="rounded-xl border border-white/10 bg-[#0d1016] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Parametry połączonej maszyny na statku Mitek_1
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Podgląd parametrów środowiska oraz rzeczywistego silnika SI.
            </p>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={() => void onTriggerSync('Synchronizacja parametrów maszyny Mitek_1')}
            className="rounded-lg border border-white/10 bg-[#141821] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {syncing ? 'Synchronizacja…' : 'Synchronizuj stan'}
          </button>
        </div>

        <dl className="divide-y divide-white/8">
          {specRows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 gap-1 px-5 py-3 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center"
            >
              <dt className="text-xs text-zinc-400">{row.label}</dt>
              <dd className="font-mono tabular-nums text-xs text-zinc-100 break-words">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Create / Re-provision New Mitek_1 Linux + AI VM */}
      <section className="rounded-xl border border-white/10 bg-[#0d1016] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Utwórz i podłącz nową maszynę wirtualną na Mitek_1
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Tworzy świeże środowisko Linux ze zintegrowanym modelem SI i natychmiast przełącza połączenie.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={scalingBusy}
              onClick={() => void applyPreset(16, 48, 36)}
              className="rounded-lg border border-white/10 bg-[#141821] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] whitespace-nowrap cursor-pointer"
            >
              16 vCPU · 48 GiB
            </button>
            <button
              type="button"
              disabled={scalingBusy}
              onClick={() =>
                void applyPreset(
                  state.resources.hostTotalVcpu,
                  state.resources.hostTotalRamGb,
                  state.resources.hostTotalVramGb
                )
              }
              className="rounded-lg border border-white/10 bg-[#141821] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] whitespace-nowrap cursor-pointer"
            >
              Pełna moc hosta
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void handleProvision(e)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5">
            <span className="block text-xs text-zinc-400">Nazwa maszyny VM</span>
            <input
              type="text"
              value={vmName}
              onChange={(e) => setVmName(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#090b10] px-3 py-2 font-mono text-xs text-zinc-100 focus:outline-none focus:border-cyan-400"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs text-zinc-400">
              vCPU (maks. {state.resources.hostTotalVcpu})
            </span>
            <input
              type="number"
              min={4}
              max={state.resources.hostTotalVcpu}
              value={vcpu}
              onChange={(e) => setVcpu(Number(e.target.value))}
              className="w-full rounded-lg border border-white/12 bg-[#090b10] px-3 py-2 font-mono tabular-nums text-xs text-zinc-100 focus:outline-none focus:border-cyan-400"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs text-zinc-400">
              RAM GiB (maks. {state.resources.hostTotalRamGb})
            </span>
            <input
              type="number"
              min={8}
              max={state.resources.hostTotalRamGb}
              value={ramGb}
              onChange={(e) => setRamGb(Number(e.target.value))}
              className="w-full rounded-lg border border-white/12 bg-[#090b10] px-3 py-2 font-mono tabular-nums text-xs text-zinc-100 focus:outline-none focus:border-cyan-400"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs text-zinc-400">
              VRAM GiB (maks. {state.resources.hostTotalVramGb})
            </span>
            <input
              type="number"
              min={8}
              max={state.resources.hostTotalVramGb}
              value={vramGb}
              onChange={(e) => setVramGb(Number(e.target.value))}
              className="w-full rounded-lg border border-white/12 bg-[#090b10] px-3 py-2 font-mono tabular-nums text-xs text-zinc-100 focus:outline-none focus:border-cyan-400"
            />
          </label>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={resetChat}
                onChange={(e) => setResetChat(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#090b10] accent-cyan-400"
              />
              <span>Wyczyść starą historię i rozpocznij świeży czat na nowej VM</span>
            </label>

            <button
              type="submit"
              disabled={provisioningVm}
              className="rounded-lg bg-cyan-400 px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {provisioningVm ? 'Tworzenie maszyny…' : 'Utwórz i podłącz nową VM'}
            </button>
          </div>
        </form>
      </section>

      {/* Continuous Ship Infrastructure & Command Panel */}
      <LinuxVmAutonomyMitek1Panel
        autonomy={state.linuxVmAutonomy}
        vmName={state.endpoint.vmName}
        busy={linuxVmAutonomyBusy}
        onAction={onAutonomyAction ?? (async () => ({ ok: true }))}
      />

      {/* Omnipoint 0D Autonomy Daemon Controls */}
      <OmnipointDaemonWidget
        daemon={omnipointDaemon}
        vmName={state.endpoint.vmName}
        onTriggerPulse={onTriggerOmnipointPulse}
        onToggleDaemon={onToggleOmnipointDaemon}
        onUpdateConfig={onUpdateOmnipointConfig}
        compact
      />
    </div>
  );
};
