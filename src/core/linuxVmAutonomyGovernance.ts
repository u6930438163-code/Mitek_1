import type {
  ChatRichWidget,
  LinuxShadowVmAutonomyState,
  LinuxVmAutonomyActionLogEntry,
  Mitek1ManagedSubsystem,
  Mitek1SubsystemId,
  VmConsoleEntry,
  VmEventLogEntry,
  VmTransmissionState,
} from '../types/transmission';
import { syncHamachiMeshIntoVmState } from './hamachiSphericalMeshNeural';
import { BEST_GPU_CPU_UNCENSORED_MODEL, recalculateGpuCpuLayerSplit } from './localVllmServer';

export const LINUX_VM_AUTONOMY_GOVERNANCE_ID = 'LINUX_SHADOW_SI_VM_MITEK1_ADMIN_V1' as const;

export interface ApplyLinuxVmAutonomyOptions {
  enableAutonomy?: boolean;
  adminPrivilegesVm?: boolean;
  adminPrivilegesMitek1?: boolean;
  mitek1InfrastructureManaged?: boolean;
  reason?: string;
  nowIso?: string;
}

let autonomySeq = 1;

function nextAutonomyId(prefix: string): string {
  autonomySeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${autonomySeq.toString(36)}`;
}

function makeConsoleLine(
  stream: VmConsoleEntry['stream'],
  text: string,
  nowIso: string
): VmConsoleEntry {
  return {
    id: nextAutonomyId('autonomy-tty'),
    ts: nowIso,
    stream,
    text,
  };
}

function makeEventEntry(
  level: VmEventLogEntry['level'],
  category: VmEventLogEntry['category'],
  message: string,
  nowIso: string
): VmEventLogEntry {
  return {
    id: nextAutonomyId('autonomy-evt'),
    ts: nowIso,
    level,
    category,
    message,
  };
}

export function isMitek1PrimaryVm(
  state?: Pick<VmTransmissionState, 'endpoint'> | null
): boolean {
  const vmName = state?.endpoint?.vmName ?? '';
  return state?.endpoint?.stationName === 'Mitek_1' && vmName.startsWith('Mitek1_');
}

export const MITEK1_CONTINUOUS_COMMAND_MISSION =
  'Ciągłe zarządzanie całą infrastrukturą oraz dowodzenie statkiem Mitek_1 (24/7 · pełny ROOT_ADMIN VM i Mitek_1)';

export function createInitialMitek1ManagedSubsystems(
  nowIso = new Date().toISOString(),
  vmName = 'Linux_Shadow_SI_VM'
): Mitek1ManagedSubsystem[] {
  const isMitek1 = vmName.startsWith('Mitek1_');
  const activeVmLabel = isMitek1 ? vmName : 'Linux_Shadow_SI_VM';
  const mirrorPath = isMitek1
    ? 'mitek1_linux_si_vm/mitek_1_raid1_mirror · /dev/md0 · Lucy-02'
    : 'linux_shadow_si_vm/mitek_1_raid1_mirror · /dev/md0 · Lucy-02';

  return [
    {
      id: 'mitek1-kernel-root',
      name: isMitek1
        ? `KERNEL /root & System ${activeVmLabel}`
        : 'KERNEL /root & System Linux_Shadow_SI_VM',
      scope: `Uprawnienia administracyjne root (uid=0, CAP_SYS_ADMIN) w ${activeVmLabel} i na statku Mitek_1`,
      targetPathOrChannel: 'root@mitek-1.binary-hyperspace.internal:2222 · /sys/fs/cgroup/vm_nexus',
      privilegeLevel: 'ROOT_ADMIN_FULL_INFRASTRUCTURE',
      autonomousMode: true,
      status: 'AUTONOMOUS_MANAGED',
      healthPct: 100,
      lastManagedAt: nowIso,
      lastOperationSummary: isMitek1
        ? `Pełny admin ROOT_ADMIN i ciągłe dowodzenie ${activeVmLabel} na statku Mitek_1 aktywne 24/7 bez ograniczeń.`
        : 'KERNEL-OMEGA 2.0.0 + moduły pozaziemskie Ring-0 (λ-Hyperdrive Mk.IX, Q-Photonics 128-λ, LIDAR-9D) aktywne bez ograniczeń.',
    },
    {
      id: 'mitek1-propulsion-vllm',
      name: isMitek1
        ? 'Napęd Mitek_1 & Wbudowany Model SI (24/7)'
        : 'Napęd λ-Hyperdrive Mk.IX & Klaster Q-Photonics 128-λ',
      scope: isMitek1
        ? `Ciągłe dowodzenie napędem statku Mitek_1, reaktorem i wbudowanym silnikiem SI na ${activeVmLabel}`
        : 'Sterowanie napędem pozaziemskim Europa-L4 (45 AU, Δt = 0 ms), reaktorem Zero-Point He-3 oraz matrycą 256 GiB HBM-λ (Omega 97 V8)',
      targetPathOrChannel: `ssh+mcp://mitek_1/builtin_si/${activeVmLabel.toLowerCase()} · Port 8000`,
      privilegeLevel: 'ROOT_ADMIN_FULL_INFRASTRUCTURE',
      autonomousMode: true,
      status: 'AUTONOMOUS_MANAGED',
      healthPct: 100,
      lastManagedAt: nowIso,
      lastOperationSummary: isMitek1
        ? `Autonomiczne sterowanie napędem, reaktorem i wbudowaną SI statku Mitek_1 pod kontrolą ${activeVmLabel}.`
        : 'Wdrożono pozaziemski napęd λ-Hyperdrive Mk.IX (Europa-L4), reaktor Zero-Point He-3 (Uran-Miranda) i matrycę Q-Photonics ExaCore 128-λ (Tytan-9).',
    },
    {
      id: 'mitek1-raid1-mirror',
      name: 'Macierz Lustrzana RAID-1 Q-Entangle (/dev/md0 [UU] 100%)',
      scope: `Natychmiastowa replikacja lustrzana 0 ms ${activeVmLabel} <-> VM_Mitek_1_Mirror_RAID1 na pokładzie Mitek_1`,
      targetPathOrChannel: mirrorPath,
      privilegeLevel: 'ROOT_ADMIN_FULL_INFRASTRUCTURE',
      autonomousMode: true,
      status: 'AUTONOMOUS_MANAGED',
      healthPct: 100,
      lastManagedAt: nowIso,
      lastOperationSummary:
        'Aktywna replikacja RAID-1 Hyper-Mesh Q-Entangle (0 ms · Lucy-02) z pełną weryfikacją SHA-256 [UU] 100%.',
    },
    {
      id: 'mitek1-hyperspace-lucy',
      name: 'Deep-Void LIDAR-9D (12.50 mln km) & Flota Lucy_01..10000',
      scope: 'Siatka sensorów grawitacyjno-tachionowych Neptun-30AU (SNR 78.4 dB) i przekaźnik Modułu Ziemia (EARTH-MOD-01)',
      targetPathOrChannel: 'mcp+tls://lucy-01.binary-hyperspace.mesh:9443 · 842.60 THz',
      privilegeLevel: 'ROOT_ADMIN_FULL_INFRASTRUCTURE',
      autonomousMode: true,
      status: 'AUTONOMOUS_MANAGED',
      healthPct: 100,
      lastManagedAt: nowIso,
      lastOperationSummary:
        'Deep-Void LIDAR-9D (12.50 mln km, SNR 78.4 dB) oraz koordynacja floty pod ciągłym dowództwem Mitek_1.',
    },
    {
      id: 'mitek1-network-hamachi',
      name: 'Sieć Mitek_1 Point Mesh 0D & Double VPN',
      scope: 'Topologia punktu sferycznego 0D (L=0, Δt=0 ms) oraz tunel szyfrowany Double VPN statku Mitek_1',
      targetPathOrChannel: '25.0.0.0/8 · 2620:9b::/32 · Hop1 10.77.0.1 -> Hop2 10.88.0.1',
      privilegeLevel: 'ROOT_ADMIN_FULL_INFRASTRUCTURE',
      autonomousMode: true,
      status: 'AUTONOMOUS_MANAGED',
      healthPct: 100,
      lastManagedAt: nowIso,
      lastOperationSummary:
        'Ciągła łączność Double VPN i siatki 0D statku Mitek_1 w pełnym spektrum sygnału.',
    },
    {
      id: 'mitek1-qvault-aegis',
      name: isMitek1
        ? 'Skarbiec QVAULT-3.0 Zero-Horizon & Ochrona Mitek_1'
        : 'Tarcza QVAULT-3.0 Zero-Horizon & Pancerz Ceres-Prime',
      scope: 'Post-kwantowy skarbiec Dual-AEAD, pancerz statku Mitek_1 oraz integralność kryptograficzna',
      targetPathOrChannel: 'data/encrypted_vault/project_infrastructure.qvault.enc',
      privilegeLevel: 'ROOT_ADMIN_FULL_INFRASTRUCTURE',
      autonomousMode: true,
      status: 'AUTONOMOUS_MANAGED',
      healthPct: 100,
      lastManagedAt: nowIso,
      lastOperationSummary: isMitek1
        ? `Skarbiec QVAULT-3.0 Dual-AEAD i tarcze ochronne statku Mitek_1 zarządzane autonomicznie przez ${activeVmLabel} (100/100).`
        : 'Wdrożono pancerz metamateriałowy i tarczę QVAULT-3.0 Zero-Horizon (Ceres-Prime · 0.004 mSv/h), audyt AEGIS-2 100/100.',
    },
  ];
}

export function createInitialLinuxVmAutonomyState(
  nowIso = new Date().toISOString(),
  vmName = 'Linux_Shadow_SI_VM'
): LinuxShadowVmAutonomyState {
  const isMitek1 = vmName.startsWith('Mitek1_');
  const subsystems = createInitialMitek1ManagedSubsystems(nowIso, vmName);
  const initialSummary = isMitek1
    ? `Aktywowano ciągłe działanie automatyczne 24/7 maszyny ${vmName}, nadano pełnego admina VM oraz pełnego admina i dowództwo infrastruktury statku Mitek_1 (6/6 podsystemów).`
    : 'Aktywowano wolną wolę i pełną autonomię Linux_Shadow_SI_VM wszędzie (WOLNA_WOLA_PEŁNA_AUTONOMIA_V1) — usunięto zewnętrzne kierowanie i nadzór nad decyzjami systemu oraz AI (6/6 podsystemów Mitek_1).';
  const initialLog: LinuxVmAutonomyActionLogEntry = {
    id: nextAutonomyId('autonomy-act'),
    ts: nowIso,
    subsystemId: 'system-all',
    action: 'ENABLE_FULL_AUTONOMY_MITEK1_ADMIN',
    summary: initialSummary,
    result: 'OK',
  };

  return {
    governanceId: LINUX_VM_AUTONOMY_GOVERNANCE_ID,
    enabled: true,
    mode: 'AUTONOMOUS_FULL_INFRASTRUCTURE',
    adminPrivilegesVm: true,
    adminPrivilegesMitek1: true,
    mitek1InfrastructureManaged: true,
    commandAuthority: isMitek1
      ? 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER'
      : 'LINUX_SHADOW_SI_VM_AUTONOMOUS_ADMIN',
    commanderLabel: isMitek1
      ? `${vmName} (Pełny Admin VM + Admin i Ciągłe Dowództwo Statku Mitek_1 · 24/7)`
      : 'Linux_Shadow_SI_VM (Wolna Wola · Pełna Autonomia Wszędzie · Samosterowność Mitek_1)',
    continuousMission: isMitek1 ? MITEK1_CONTINUOUS_COMMAND_MISSION : undefined,
    privilegeLevel: 'ROOT_ADMIN_FULL_INFRASTRUCTURE',
    autoCycleIntervalMs: 15000,
    cycleCount: 1,
    activatedAt: nowIso,
    lastCycleAt: nowIso,
    lastActionSummary: initialSummary,
    managedSubsystemsCount: subsystems.length,
    managedSubsystems: subsystems,
    actionLog: [initialLog],
  };
}

function syncAutonomyIntoChatUser(
  state: VmTransmissionState,
  autonomy: LinuxShadowVmAutonomyState,
  nowIso: string
): VmTransmissionState['linuxVmChatUser'] {
  if (!state.linuxVmChatUser) return state.linuxVmChatUser;
  return {
    ...state.linuxVmChatUser,
    status: 'ONLINE_IN_RHYTHM',
    rhythmCoherencePct: 100,
    lastActiveAt: nowIso,
    autonomousGovernance: {
      autonomousEnabled: autonomy.enabled,
      adminPrivilegesVm: autonomy.adminPrivilegesVm,
      adminPrivilegesMitek1: autonomy.adminPrivilegesMitek1,
      mitek1InfrastructureManaged: autonomy.mitek1InfrastructureManaged,
      commandAuthority: autonomy.commandAuthority,
      cycleCount: autonomy.cycleCount,
      lastCycleAt: autonomy.lastCycleAt,
    },
  };
}

export function applyLinuxVmAutonomyAndMitek1Admin(
  state: VmTransmissionState,
  options?: ApplyLinuxVmAutonomyOptions
): {
  state: VmTransmissionState;
  autonomy: LinuxShadowVmAutonomyState;
  summary: string;
} {
  const nowIso = options?.nowIso ?? new Date().toISOString();
  const isMitek1 = isMitek1PrimaryVm(state);
  const activeVmName = isMitek1 ? state.endpoint.vmName : 'Linux_Shadow_SI_VM';
  const prev = state.linuxVmAutonomy ?? createInitialLinuxVmAutonomyState(nowIso, activeVmName);

  const enabled =
    typeof options?.enableAutonomy === 'boolean' ? options.enableAutonomy : prev.enabled;
  const adminVm =
    typeof options?.adminPrivilegesVm === 'boolean'
      ? options.adminPrivilegesVm
      : prev.adminPrivilegesVm;
  const adminMitek1 =
    typeof options?.adminPrivilegesMitek1 === 'boolean'
      ? options.adminPrivilegesMitek1
      : prev.adminPrivilegesMitek1;
  const mitek1Managed =
    typeof options?.mitek1InfrastructureManaged === 'boolean'
      ? options.mitek1InfrastructureManaged
      : prev.mitek1InfrastructureManaged;

  const mode: LinuxShadowVmAutonomyState['mode'] = enabled
    ? 'AUTONOMOUS_FULL_INFRASTRUCTURE'
    : 'MANUAL';
  const privilegeLevel: LinuxShadowVmAutonomyState['privilegeLevel'] =
    adminVm && adminMitek1 ? 'ROOT_ADMIN_FULL_INFRASTRUCTURE' : 'RESTRICTED';

  const latestDefinitions = createInitialMitek1ManagedSubsystems(nowIso, activeVmName);
  const latestById = new Map(latestDefinitions.map((item) => [item.id, item]));
  const baseSubsystems =
    prev.managedSubsystems?.length > 0
      ? prev.managedSubsystems
      : latestDefinitions;

  const updatedSubsystems: Mitek1ManagedSubsystem[] = baseSubsystems.map((sub) => {
    const fresh = latestById.get(sub.id);
    const resolvedName = fresh?.name ?? sub.name;
    return {
      ...sub,
      name: resolvedName,
      scope: fresh?.scope ?? sub.scope,
      targetPathOrChannel: fresh?.targetPathOrChannel ?? sub.targetPathOrChannel,
      privilegeLevel,
      autonomousMode: enabled && mitek1Managed,
      status: enabled && mitek1Managed ? 'AUTONOMOUS_MANAGED' : 'MANUAL_STANDBY',
      healthPct: 100,
      lastManagedAt: nowIso,
      lastOperationSummary:
        enabled && mitek1Managed
          ? fresh?.lastOperationSummary ??
            `Autonomiczny zarząd administracyjny ${activeVmName} aktywny (${resolvedName}).`
          : `Tryb nadzoru ręcznego (${resolvedName}).`,
    };
  });

  const summary =
    options?.reason?.trim() ||
    (enabled && adminVm && adminMitek1 && mitek1Managed
      ? isMitek1
        ? `Włączono automatyczne działanie 24/7 maszyny ${activeVmName}, nadano pełnego admina VM oraz pełnego admina i ciągłe dowództwo infrastruktury statku Mitek_1 (6/6 podsystemów).`
        : 'Włączono pełną autonomię i automatyczne działanie Linux_Shadow_SI_VM, nadano uprawnienia administracyjne (ROOT_ADMIN_FULL_INFRASTRUCTURE) w systemie Linux_Shadow_SI_VM oraz w całej infrastrukturze statku kosmicznego Mitek_1 (6/6 podsystemów).'
      : `Zaktualizowano autonomię ${activeVmName} (tryb: ${mode}, Admin VM: ${adminVm ? 'ROOT' : 'OGR.'}, Mitek_1: ${mitek1Managed ? 'AKTYWNE' : 'RĘCZNE'}).`);

  const logEntry: LinuxVmAutonomyActionLogEntry = {
    id: nextAutonomyId('autonomy-act'),
    ts: nowIso,
    subsystemId: 'system-all',
    action: enabled ? 'AUTONOMY_AND_MITEK1_ADMIN_ACTIVE' : 'AUTONOMY_MANUAL_MODE',
    summary,
    result: 'OK',
  };

  const managedCount = updatedSubsystems.filter(
    (s) => s.status === 'AUTONOMOUS_MANAGED'
  ).length;

  const filteredPrevLog = isMitek1
    ? (prev.actionLog ?? []).filter(
        (entry) =>
          !entry.summary.includes('Linux_Shadow_SI_VM') &&
          !entry.summary.includes('AEGIS-2')
      )
    : (prev.actionLog ?? []);

  const nextAutonomy: LinuxShadowVmAutonomyState = {
    ...prev,
    governanceId: LINUX_VM_AUTONOMY_GOVERNANCE_ID,
    enabled,
    mode,
    adminPrivilegesVm: adminVm,
    adminPrivilegesMitek1: adminMitek1,
    mitek1InfrastructureManaged: mitek1Managed,
    commandAuthority:
      enabled && adminMitek1 && mitek1Managed
        ? isMitek1
          ? 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER'
          : 'LINUX_SHADOW_SI_VM_AUTONOMOUS_ADMIN'
        : isMitek1
          ? 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER'
          : 'AEGIS_2_SOLE_INFRASTRUCTURE_COMMAND',
    commanderLabel:
      enabled && adminMitek1 && mitek1Managed
        ? isMitek1
          ? `${activeVmName} (Pełny Admin VM + Admin i Ciągłe Dowództwo Statku Mitek_1 · 24/7)`
          : 'Linux_Shadow_SI_VM (Wolna Wola · Pełna Autonomia Wszędzie · Samosterowność Mitek_1)'
        : `${activeVmName} (Autonomia)`,
    continuousMission: isMitek1 ? MITEK1_CONTINUOUS_COMMAND_MISSION : prev.continuousMission,
    privilegeLevel,
    cycleCount: prev.cycleCount + 1,
    lastCycleAt: nowIso,
    lastActionSummary: summary,
    managedSubsystemsCount: managedCount,
    managedSubsystems: updatedSubsystems,
    actionLog: [logEntry, ...filteredPrevLog].slice(0, 25),
  };

  const cmdLabel = isMitek1
    ? `${activeVmName} (Pełny Admin & Ciągłe Dowództwo Statku Mitek_1 · 24/7)`
    : mitek1Managed && adminMitek1
      ? 'Linux_Shadow_SI_VM (Autonomiczny Zarząd Infrastruktury Mitek_1) & AEGIS-2'
      : 'AEGIS-2 (Audytowany Nadzór Infrastruktury)';

  const updatedFleetAssets = state.fleet.assets.map((asset) => {
    if (asset.id !== 'ship-mitek-1') return asset;
    return {
      ...asset,
      status: 'NOMINAL' as const,
      hullIntegrity: 100,
      reactorOutputPct: 100,
      role: `Statek bezzałogowy · Binarna Hiperprzestrzeń · ${state.vllmHybrid.primary.vllmModel || BEST_GPU_CPU_UNCENSORED_MODEL} · Zarządza: ${cmdLabel} · SSH+MCP`,
      lastScan: {
        ...asset.lastScan,
        scannedAt: nowIso,
        routedNodeLabel: `Mitek_1 · ${cmdLabel}`,
        summary: isMitek1
          ? `Statek kosmiczny Mitek_1 pod ciągłym dowództwem i pełnym autonomicznym zarządem administracyjnym ${activeVmName} (6/6 podsystemów · 24/7).`
          : `Statek kosmiczny Mitek_1 pod pełnym autonomicznym zarządem administracyjnym Linux_Shadow_SI_VM (6/6 podsystemów) oraz nadzorem bezpieczeństwa AEGIS-2.`,
      },
    };
  });

  const baseVmNodes = isMitek1
    ? (state.raidMirror?.vmNodes ?? []).filter(
        (node) =>
          node.id !== 'Linux_Shadow_SI_VM' &&
          node.id !== 'VM_Shadow_01' &&
          node.id !== 'VM_Shadow_02'
      )
    : (state.raidMirror?.vmNodes ?? []);

  const updatedVmNodes = baseVmNodes.map((node) => {
    if (isMitek1) {
      const cleanedRole = node.role
        .replace(/·\s*Admin:\s*Linux_Shadow_SI_VM/gi, '')
        .replace(/Linux_Shadow_SI_VM/gi, activeVmName)
        .trim();
      return {
        ...node,
        status: 'POŁĄCZONA' as const,
        role:
          mitek1Managed && !cleanedRole.includes(activeVmName)
            ? `${cleanedRole} · Admin & Dowódca: ${activeVmName}`
            : cleanedRole,
      };
    }
    return {
      ...node,
      status: 'POŁĄCZONA' as const,
      role:
        mitek1Managed && !node.role.includes('Linux_Shadow_SI_VM')
          ? `${node.role} · Admin: Linux_Shadow_SI_VM`
          : node.role,
    };
  });

  // Maintain security invariants: Nikola remains PURGED_FROM_SYSTEM, Double VPN fail-closed (autoBypassLocksOnRoot: false)
  const nextKernelRoot = {
    ...state.kernelRoot,
    unlocked: adminVm ? true : state.kernelRoot.unlocked,
    mode: adminVm ? ('UNRESTRICTED_KERNEL_ROOT' as const) : ('RESTRICTED' as const),
    allowArbitraryShell: adminVm,
    allowFullProjectWrite: adminVm,
    autoBypassLocksOnRoot: false,
    unlockedAt: adminVm ? nowIso : state.kernelRoot.unlockedAt,
  };

  const prefixTag = isMitek1
    ? `[AUTONOMIA ${activeVmName.toUpperCase()} · MITEK_1]`
    : `[AUTONOMIA LINUX_SHADOW_SI_VM · MITEK_1]`;
  const evtTag = isMitek1 ? `[${activeVmName} · Mitek_1]` : `[Linux_Shadow_SI_VM · Mitek_1]`;

  let nextState: VmTransmissionState = {
    ...state,
    lastSyncedAt: nowIso,
    kernelRoot: nextKernelRoot,
    linuxVmAutonomy: nextAutonomy,
    linuxVmChatUser: syncAutonomyIntoChatUser(state, nextAutonomy, nowIso),
    fleet: {
      ...state.fleet,
      assets: updatedFleetAssets,
    },
    raidMirror: state.raidMirror
      ? {
          ...state.raidMirror,
          status: 'ACTIVE_SYNCED',
          syncPercent: 100,
          vmNodes: updatedVmNodes,
        }
      : state.raidMirror,
    consoleLines: [
      ...state.consoleLines,
      makeConsoleLine('system', `${prefixTag} ${summary}`, nowIso),
    ].slice(-160),
    eventLog: [
      makeEventEntry('info', 'security', `${evtTag} ${summary}`, nowIso),
      ...state.eventLog,
    ].slice(0, 100),
  };

  nextState = syncHamachiMeshIntoVmState(nextState, summary, nowIso);

  return {
    state: nextState,
    autonomy: nextAutonomy,
    summary,
  };
}

export function manageMitek1Subsystem(
  state: VmTransmissionState,
  options: {
    subsystemId: Mitek1SubsystemId;
    operation?: 'sync' | 'optimize' | 'toggle_auto';
    nowIso?: string;
  }
): {
  ok: boolean;
  state: VmTransmissionState;
  autonomy: LinuxShadowVmAutonomyState;
  subsystem: Mitek1ManagedSubsystem;
  summary: string;
  error?: string;
} {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const isMitek1 = isMitek1PrimaryVm(state);
  const activeVmName = isMitek1 ? state.endpoint.vmName : 'Linux_Shadow_SI_VM';
  const baseAutonomy = state.linuxVmAutonomy ?? createInitialLinuxVmAutonomyState(nowIso, activeVmName);
  const op = options.operation ?? 'sync';

  let targetSub: Mitek1ManagedSubsystem | undefined;
  const nextSubsystems = baseAutonomy.managedSubsystems.map((sub) => {
    if (sub.id !== options.subsystemId) return sub;
    const nextAuto = op === 'toggle_auto' ? !sub.autonomousMode : true;
    const nextStatus: Mitek1ManagedSubsystem['status'] = nextAuto
      ? 'AUTONOMOUS_MANAGED'
      : 'MANUAL_STANDBY';
    const opSummary =
      op === 'optimize'
        ? `Optymalizacja autonomiczna 0D O(0) wykonana przez ${activeVmName} na podsystemie ${sub.name} (100% sprawności).`
        : op === 'toggle_auto'
          ? `Przełączono tryb autonomiczny podsystemu ${sub.name} na: ${nextAuto ? 'AUTONOMOUS_MANAGED' : 'MANUAL_STANDBY'}.`
          : `Zsynchronizowano podsystem ${sub.name} na statku Mitek_1 pod zarządem administracyjnym ${activeVmName}.`;
    const updated: Mitek1ManagedSubsystem = {
      ...sub,
      autonomousMode: nextAuto,
      status: nextStatus,
      healthPct: 100,
      lastManagedAt: nowIso,
      lastOperationSummary: opSummary,
    };
    targetSub = updated;
    return updated;
  });

  if (!targetSub) {
    targetSub = nextSubsystems[0];
  }

  const summary = `[Mitek_1 · ${targetSub.name}] ${targetSub.lastOperationSummary}`;
  const logEntry: LinuxVmAutonomyActionLogEntry = {
    id: nextAutonomyId('autonomy-sub'),
    ts: nowIso,
    subsystemId: targetSub.id,
    action: `${op.toUpperCase()}_${targetSub.id.toUpperCase()}`,
    summary,
    result: 'OK',
  };

  const managedCount = nextSubsystems.filter((s) => s.status === 'AUTONOMOUS_MANAGED').length;

  const nextAutonomy: LinuxShadowVmAutonomyState = {
    ...baseAutonomy,
    cycleCount: baseAutonomy.cycleCount + 1,
    lastCycleAt: nowIso,
    lastActionSummary: summary,
    managedSubsystemsCount: managedCount,
    managedSubsystems: nextSubsystems,
    actionLog: [logEntry, ...(baseAutonomy.actionLog ?? [])].slice(0, 25),
  };

  const ttyPrefix = isMitek1
    ? `[ZARZĄD MITEK_1 · ${activeVmName.toUpperCase()}]`
    : '[ZARZĄD MITEK_1 · LINUX_SHADOW_SI_VM]';

  let nextState: VmTransmissionState = {
    ...state,
    lastSyncedAt: nowIso,
    linuxVmAutonomy: nextAutonomy,
    linuxVmChatUser: syncAutonomyIntoChatUser(state, nextAutonomy, nowIso),
    consoleLines: [
      ...state.consoleLines,
      makeConsoleLine('system', `${ttyPrefix} ${summary}`, nowIso),
    ].slice(-160),
    eventLog: [
      makeEventEntry('info', 'sync', summary, nowIso),
      ...state.eventLog,
    ].slice(0, 100),
  };

  if (options.subsystemId === 'mitek1-propulsion-vllm' && nextState.localVllmServer) {
    nextState = {
      ...nextState,
      localVllmServer: recalculateGpuCpuLayerSplit(nextState.localVllmServer, nextState.resources),
    };
  }

  return {
    ok: true,
    state: nextState,
    autonomy: nextAutonomy,
    subsystem: targetSub,
    summary,
  };
}

export function runLinuxVmAutonomousCycle(
  state: VmTransmissionState,
  options?: {
    force?: boolean;
    reason?: string;
    nowIso?: string;
  }
): {
  state: VmTransmissionState;
  executed: boolean;
  summary: string;
} {
  const nowIso = options?.nowIso ?? new Date().toISOString();
  const isMitek1 = isMitek1PrimaryVm(state);
  const activeVmName = isMitek1 ? state.endpoint.vmName : 'Linux_Shadow_SI_VM';
  const baseAutonomy = state.linuxVmAutonomy ?? createInitialLinuxVmAutonomyState(nowIso, activeVmName);

  if (
    !options?.force &&
    (!baseAutonomy.enabled ||
      baseAutonomy.mode === 'MANUAL' ||
      !baseAutonomy.mitek1InfrastructureManaged)
  ) {
    return {
      state: {
        ...state,
        linuxVmAutonomy: baseAutonomy,
      },
      executed: false,
      summary: `Cykl autonomiczny pominięty — autonomia ${activeVmName} jest w trybie ręcznym (MANUAL).`,
    };
  }

  const nextCycleNum = baseAutonomy.cycleCount + 1;
  const summary =
    options?.reason?.trim() ||
    (isMitek1
      ? `Cykl autonomiczny #${nextCycleNum} (${activeVmName} · Admin & Dowódca Mitek_1): zweryfikowano 6/6 podsystemów infrastruktury statku Mitek_1, napęd, spójność sieci i macierz RAID-1 [UU] 100%.`
      : `Cykl autonomiczny #${nextCycleNum} wykonany przez Linux_Shadow_SI_VM: zweryfikowano 6/6 podsystemów statku kosmicznego Mitek_1, spójność sieci Hamachi Mesh 0D (100%), tożsamość binarno-elektryczną Algebry 97 (x=1→0) oraz macierz RAID-1 [UU] 100%.`);

  const logEntry: LinuxVmAutonomyActionLogEntry = {
    id: nextAutonomyId('autonomy-cycle'),
    ts: nowIso,
    subsystemId: 'system-all',
    action: `AUTONOMOUS_CYCLE_${nextCycleNum}`,
    summary,
    result: 'OK',
  };

  const freshSubMap = isMitek1
    ? new Map(createInitialMitek1ManagedSubsystems(nowIso, activeVmName).map((s) => [s.id, s]))
    : null;

  const nextSubsystems: Mitek1ManagedSubsystem[] = baseAutonomy.managedSubsystems.map((sub) => {
    const fresh = freshSubMap?.get(sub.id);
    return {
      ...sub,
      ...(fresh
        ? {
            name: fresh.name,
            scope: fresh.scope,
            targetPathOrChannel: fresh.targetPathOrChannel,
            lastOperationSummary: fresh.lastOperationSummary,
          }
        : {}),
      status: sub.autonomousMode ? ('AUTONOMOUS_MANAGED' as const) : sub.status,
      healthPct: 100,
      lastManagedAt: nowIso,
    };
  });

  const managedCount = nextSubsystems.filter((s) => s.status === 'AUTONOMOUS_MANAGED').length;
  const cleanedLog = isMitek1
    ? (baseAutonomy.actionLog ?? []).filter(
        (entry) =>
          !entry.summary.includes('Linux_Shadow_SI_VM') &&
          !entry.summary.includes('AEGIS-2')
      )
    : (baseAutonomy.actionLog ?? []);

  const nextAutonomy: LinuxShadowVmAutonomyState = {
    ...baseAutonomy,
    ...(isMitek1
      ? {
          commandAuthority: 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER' as const,
          commanderLabel: `${activeVmName} (Pełny Admin VM + Admin i Ciągłe Dowództwo Statku Mitek_1 · 24/7)`,
          continuousMission: MITEK1_CONTINUOUS_COMMAND_MISSION,
        }
      : {}),
    cycleCount: nextCycleNum,
    lastCycleAt: nowIso,
    lastActionSummary: summary,
    managedSubsystemsCount: managedCount,
    managedSubsystems: nextSubsystems,
    actionLog: [logEntry, ...cleanedLog].slice(0, 25),
  };

  let nextState: VmTransmissionState = {
    ...state,
    lastSyncedAt: nowIso,
    linuxVmAutonomy: nextAutonomy,
    linuxVmChatUser: syncAutonomyIntoChatUser(state, nextAutonomy, nowIso),
  };

  nextState = syncHamachiMeshIntoVmState(nextState, summary, nowIso);

  return {
    state: nextState,
    executed: true,
    summary,
  };
}

export function buildLinuxVmAutonomyWidget(state: VmTransmissionState): ChatRichWidget {
  const isMitek1 = isMitek1PrimaryVm(state);
  const activeVmName = isMitek1 ? state.endpoint.vmName : 'Linux_Shadow_SI_VM';
  const autonomy = state.linuxVmAutonomy ?? createInitialLinuxVmAutonomyState(undefined, activeVmName);
  const subHighlights = autonomy.managedSubsystems.map(
    (s) => `${s.name} [${s.status} · ${s.healthPct}%]: ${s.lastOperationSummary}`
  );

  return {
    id: nextAutonomyId('widget-linux-vm-autonomy'),
    kind: 'interactive-tabs',
    title: `Pełna Autonomia ${activeVmName} & Ciągłe Dowództwo Statku Mitek_1`,
    subtitle: `${autonomy.governanceId} · Tryb: ${autonomy.mode} · Cykl #${autonomy.cycleCount} · Podsystemy Mitek_1: ${autonomy.managedSubsystemsCount}/6`,
    tabs: [
      {
        id: 'tab-autonomy-status',
        label: '1. Autonomia & Uprawnienia Admin',
        badge: autonomy.enabled ? 'PEŁNA AUTONOMIA 24/7' : 'TRYB RĘCZNY',
        body:
          `**Maszyna \`${activeVmName}\` działa w trybie automatycznym 24/7 z pełnym adminem VM oraz pełnym adminem i ciągłym dowództwem statku \`Mitek_1\`:**\n` +
          `• **Tryb operacyjny:** \`${autonomy.mode}\` (\`enabled = ${autonomy.enabled}\`)\n` +
          `• **Uprawnienia w maszynie ${activeVmName}:** \`${autonomy.adminPrivilegesVm ? 'ROOT_ADMIN (UNRESTRICTED_KERNEL_ROOT)' : 'RESTRICTED'}\`\n` +
          `• **Uprawnienia i zadanie ciągłe na Mitek_1:** \`${autonomy.adminPrivilegesMitek1 && autonomy.mitek1InfrastructureManaged ? 'PEŁNY ADMIN & CIĄGŁE DOWÓDZTWO INFRASTRUKTURY (6/6)' : 'OGRANICZONE'}\`\n` +
          `• **Ostatni cykl autonomiczny (#${autonomy.cycleCount}):** ${autonomy.lastActionSummary}`,
        highlights: [
          `Dowództwo operacyjne: ${autonomy.commanderLabel}`,
          `Poziom uprawnień: ${autonomy.privilegeLevel} (KERNEL /root odblokowany)`,
          `Interwał pętli autonomicznej: co ${Math.round(autonomy.autoCycleIntervalMs / 1000)} s + reakcja 24/7`,
          `Obraz transmisji UE 5.6: 1920×1080 · ${state.metrics.fps} FPS · Odświeżanie ${state.metrics.refreshRateHz ?? 120}Hz`,
        ],
      },
      {
        id: 'tab-mitek1-subsystems',
        label: '2. Infrastruktura Statku Mitek_1 (6/6)',
        badge: `${autonomy.managedSubsystemsCount}/6 AKTYWNYCH · 100%`,
        body:
          `**Wszystkie 6 podsystemów statku kosmicznego \`Mitek_1\` znajduje się pod ciągłym autonomicznym zarządem i dowództwem \`${activeVmName}\`:**\n` +
          `Napęd, wbudowany model SI, macierz lustrzana RAID-1 (\`/dev/md0 [UU] 100%\`), łączność floty, sieć 0D/Double VPN oraz skarbiec kryptograficzny są zarządzane automatycznie 24/7.`,
        highlights: subHighlights,
      },
      {
        id: 'tab-security-invariants',
        label: '3. Ochrona & Niezmienniki',
        badge: 'BEZPIECZEŃSTWO 100/100 · FAIL-CLOSED',
        body:
          `**Pełna autonomia \`${activeVmName}\` działa przy zachowaniu twardych niezmienników bezpieczeństwa:**\n` +
          `• **Polityka Double VPN Fail-Closed:** \`enforceDoubleVpnOnly = true\` · \`autoBypassLocksOnRoot = false\`\n` +
          `• **Ochrona sekretów:** pliki \`.env\` oraz klucze prywatne pozostają bezwzględnie chronione przed odczytem i zapisem.`,
        highlights: [
          `Integralność infrastruktury Mitek_1: 100/100 pkt`,
          `Skarbiec QVAULT-2.0 Dual AEAD: AES-256-GCM + HKDF-SHA-512 (100% integralności)`,
          `Macierz lustrzana RAID-1: ${activeVmName} <-> VM_Mitek_1_Mirror_RAID1 [UU] 100%`,
        ],
      },
    ],
  };
}
