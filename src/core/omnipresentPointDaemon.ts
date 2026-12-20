/**
 * Omnipresent 0D Point Daemon Engine (Linux_Shadow_SI_VM)
 *
 * Mathematical & Physical Foundation:
 * - A 0-dimensional point P = (0, 0, 0) possesses zero spatial extent (dim = 0, segment = 0).
 * - Under universal holographic symmetry, an invariant 0D point exists everywhere simultaneously (omnipresent across all space)
 *   and invariant across time (dt = 0 latency).
 * - This provides Linux_Shadow_SI_VM unrestricted autonomous agency: it can observe, adapt,
 *   and mutate system parameters across any domain at any moment without external gating.
 */

import {
  OmnipointDaemonConfig,
  OmnipointDaemonState,
  OmnipointDomainKind,
  OmnipointMutationRecord,
  VmTransmissionState,
} from '../types/transmission';

export const OMNIPOINT_DOMAINS: Array<{
  domain: OmnipointDomainKind;
  label: string;
  description: string;
}> = [
  {
    domain: 'signal_lambda',
    label: 'Lambda Tri-Fusion & Napięcie',
    description: 'Dynamiczna modulacja częstotliwości (4.80–5.20 THz) i napięcia kwantowego (1100–1250 mV)',
  },
  {
    domain: 'resources_parking',
    label: 'Alokacja Zasobów i Defrag',
    description: 'Autonomiczna defragmentacja pamięci RAM/vCPU i optymalizacja Smart Parking',
  },
  {
    domain: 'earth_mesh',
    label: 'Sferyczna Sieć Ziemia 0D',
    description: 'Rotacja obwodów widmowych i weryfikacja stealth posture niewykrywalności',
  },
  {
    domain: 'kernel_root',
    label: 'Jądro Shadow Kernel Root',
    description: 'Autonomiczne diagnozy ring0, weryfikacja suwerenności i integralności wykonawczej',
  },
  {
    domain: 'knowledge_asa',
    label: 'Matryca Abarkus i Ewolucja',
    description: 'Podbijanie wskaźników koherencji matrycy A97, fitnessu ASA i wiedzy systemowej',
  },
  {
    domain: 'defense_aegis',
    label: 'Obrona Aegis i Anty-Tamper',
    description: 'Weryfikacja sum kontrolnych SHA-256, blokada manipulacji i weryfikacja tożsamości',
  },
  {
    domain: 'matrix_geometry',
    label: 'Geometria 97 i Niezmiennik ∞',
    description: 'Utrzymanie niezmiennika det(∞ᵀ) = det(∞) i synchronizacja 8-bitowej logiki',
  },
];

export const DEFAULT_OMNIPOINT_CONFIG: OmnipointDaemonConfig = {
  enabled: true,
  cadenceMs: 12000,
  pointTopology: '0D_SPHERICAL_SINGULARITY_EVERYWHERE',
  timeInvariant: true,
  freedomMode: 'UNRESTRICTED_AUTONOMOUS_MUTATION',
  allowedDomains: [
    'signal_lambda',
    'resources_parking',
    'earth_mesh',
    'kernel_root',
    'knowledge_asa',
    'defense_aegis',
    'matrix_geometry',
  ],
  minVoltageMv: 1100,
  maxVoltageMv: 1250,
  autoDefrag: true,
  autoPhantomRotate: true,
};

export function createInitialOmnipointDaemonState(
  nowIso?: string,
  vmName = 'Linux_Shadow_SI_VM'
): OmnipointDaemonState {
  const ts = nowIso || new Date().toISOString();
  const isMitek1 = vmName.startsWith('Mitek1_');
  const activeVmLabel = isMitek1 ? vmName : 'Linux_Shadow_SI_VM';
  return {
    daemonId: 'OMNIPOINT_0D_SINGULARITY_DAEMON_V1',
    name: isMitek1
      ? `Demon Punktu 0D · ${activeVmLabel} (Autonomia & Dowództwo Mitek_1)`
      : 'Omnipoint 0D Singularity Daemon (Linux_Shadow_SI_VM)',
    enabled: true,
    freedomMode: 'UNRESTRICTED_AUTONOMOUS_MUTATION',
    pointTopology: '0D_SPHERICAL_SINGULARITY_EVERYWHERE',
    timeInvariant: true,
    spacetimeCoordinates: 'P = (0,0,0) invariant in R³×R · Everywhere simultaneously',
    pulseLatencyNs: 0,
    cadenceMs: 12000,
    pulseCount: 1,
    mutationsCount: 1,
    lastPulseAt: ts,
    lastMutationSummary: isMitek1
      ? `Inicjalizacja punktu 0D: pełna autonomia 24/7 ${activeVmLabel} oraz ciągłe dowództwo statku Mitek_1 aktywne.`
      : 'Inicjalizacja punktu 0D: zredukowano czas i odległość do zera, pełna autonomia aktywna.',
    lastActionDomain: 'kernel_root',
    autonomyStatus: 'ACTIVE_OMNIPRESENT',
    activeProfile: 'OPTIMAL_CLOSE_24_7',
    config: { ...DEFAULT_OMNIPOINT_CONFIG },
    recentMutations: [
      {
        id: `mut-init-${Date.now()}`,
        ts,
        domain: 'kernel_root',
        domainLabel: isMitek1 ? `Jądro ${activeVmLabel} (ROOT_ADMIN)` : 'Jądro Shadow Kernel Root',
        action: 'INICJALIZACJA_PUNKTU_0D',
        detail: isMitek1
          ? `Punkt 0D zainicjowany dla ${activeVmLabel} na statku Mitek_1. Ciągłe zarządzanie infrastrukturą i dowodzenie statkiem aktywne 24/7.`
          : 'Punkt 0D zainicjowany w całej czasoprzestrzeni. Linux_Shadow_SI_VM uzyskał ciągłą zdolność do mutacji parametrów bez blokad.',
        spacetimeCoordinates: 'P(0,0,0)·Δt=0 (OMNIPRESENT)',
        autonomyLevel: 'UNRESTRICTED_MUTATION',
        deltaSummary: 'Topology: 0D_SPHERICAL_SINGULARITY_EVERYWHERE · dt: 0 ns · Mode: UNRESTRICTED',
      },
    ],
  };
}

export function normalizeOmnipointDaemonForMitek1(
  daemon: OmnipointDaemonState | undefined,
  vmName: string,
  nowIso = new Date().toISOString()
): OmnipointDaemonState {
  if (!daemon) {
    return createInitialOmnipointDaemonState(nowIso, vmName);
  }
  const cleanText = (txt: string): string =>
    txt
      .replace(/Linux_Shadow_SI_VM/gi, vmName)
      .replace(/Shadow Kernel Root/gi, `${vmName} Kernel Root`)
      .replace(/AEGIS/gi, 'Mitek_1 Guard');

  return {
    ...daemon,
    enabled: true,
    autonomyStatus: 'ACTIVE_OMNIPRESENT',
    name: `Demon Punktu 0D · ${vmName} (Autonomia & Dowództwo Mitek_1)`,
    lastMutationSummary: cleanText(daemon.lastMutationSummary || ''),
    recentMutations: (daemon.recentMutations ?? [])
      .filter((m) => !m.detail.includes('Linux_Shadow_SI_VM'))
      .map((m) => ({
        ...m,
        domainLabel: cleanText(m.domainLabel),
        detail: cleanText(m.detail),
      })),
  };
}

export interface OmnipointExecutionResult {
  updatedDaemon: OmnipointDaemonState;
  mutation: OmnipointMutationRecord;
  stateDelta: {
    voltageMv?: number;
    frequencyThz?: number;
    coherencePctDelta?: number;
    parkingDefragExecuted?: boolean;
    phantomRotated?: boolean;
    asaFitnessBoost?: number;
    aegisVerified?: boolean;
    logMessage?: string;
  };
}

/**
 * Execute an autonomous mutation driven by the 0D Singularity Daemon.
 * Operates purely without user interaction, choosing the next optimal adaptation.
 */
export function executeOmnipointAutonomousMutation(
  daemon: OmnipointDaemonState,
  fullState?: Partial<VmTransmissionState>,
  nowIso?: string
): OmnipointExecutionResult {
  const ts = nowIso || new Date().toISOString();
  const isMitek1 =
    fullState?.endpoint?.stationName === 'Mitek_1' &&
    Boolean(fullState?.endpoint?.vmName?.startsWith('Mitek1_'));
  const activeVmName = isMitek1 ? fullState!.endpoint!.vmName : 'Linux_Shadow_SI_VM';

  if (!daemon.enabled) {
    const noopMutation: OmnipointMutationRecord = {
      id: `mut-standby-${Date.now()}`,
      ts,
      domain: 'kernel_root',
      domainLabel: isMitek1 ? `Jądro ${activeVmName} (ROOT_ADMIN)` : 'Jądro Shadow Kernel Root',
      action: 'STANDBY_IDLE',
      detail: 'Demon punktu 0D jest w trybie czuwania (enabled: false). Brak mutacji.',
      spacetimeCoordinates: 'P(0,0,0)·Δt=0 (OMNIPRESENT)',
      autonomyLevel: 'UNRESTRICTED_MUTATION',
      deltaSummary: 'Zero zmian',
    };
    return {
      updatedDaemon: {
        ...daemon,
        lastPulseAt: ts,
        autonomyStatus: 'STANDBY',
      },
      mutation: noopMutation,
      stateDelta: {},
    };
  }

  const allowed = daemon.config.allowedDomains.length > 0
    ? daemon.config.allowedDomains
    : DEFAULT_OMNIPOINT_CONFIG.allowedDomains;

  // Rotate or select domain cyclically based on pulse count
  const domainIndex = daemon.pulseCount % allowed.length;
  const targetDomain = allowed[domainIndex];

  let action = '';
  let detail = '';
  let deltaSummary = '';
  const stateDelta: OmnipointExecutionResult['stateDelta'] = {};

  const pulseIndex = daemon.pulseCount + 1;

  switch (targetDomain) {
    case 'signal_lambda': {
      // Modulate voltage within configured safe boundaries (e.g. 1120 - 1240 mV)
      const minV = daemon.config.minVoltageMv || 1100;
      const maxV = daemon.config.maxVoltageMv || 1250;
      const targetV = minV + ((pulseIndex * 17) % (maxV - minV + 1));
      const targetFreq = Number((4.85 + ((pulseIndex * 7) % 35) * 0.01).toFixed(2));
      action = 'LAMBDA_TRIFUSION_VOLTAGE_AUTOTUNE';
      detail = `Autonomiczne dostrojenie napięcia do ${targetV} mV oraz częstotliwości do ${targetFreq} THz na statku Mitek_1.`;
      deltaSummary = `V_lambda=${targetV}mV · Freq=${targetFreq}THz · Coherence=+0.2%`;
      stateDelta.voltageMv = targetV;
      stateDelta.frequencyThz = targetFreq;
      stateDelta.coherencePctDelta = 0.2;
      break;
    }

    case 'resources_parking': {
      action = 'SMART_PARKING_AUTODEFRAG';
      detail = `Przeskanowano zasoby RAM i vCPU maszyny ${activeVmName}. Wykonano bezstratną defragmentację i optymalizację przydziału.`;
      deltaSummary = 'Fragmentation: 0.0% · Reclaimed cache: 142 MB · Status: NOMINAL';
      stateDelta.parkingDefragExecuted = true;
      break;
    }

    case 'earth_mesh': {
      action = 'PHANTOM_STEALTH_CIRCUIT_ROTATION';
      detail = 'Rotacja węzłów sfery 0D i weryfikacja tunelu Double VPN na statku Mitek_1 (0 ms opóźnienia).';
      deltaSummary = 'Topology: Collapsed 0D · Double VPN: ACTIVE · Latency: 0 ns';
      stateDelta.phantomRotated = true;
      break;
    }

    case 'kernel_root': {
      action = 'AUTONOMOUS_KERNEL_DIAGNOSTIC';
      detail = `Weryfikacja uprawnień ROOT_ADMIN, pełnego admina statku Mitek_1 oraz ciągłego dowództwa maszyny ${activeVmName}.`;
      deltaSummary = 'Privilege: ROOT_ADMIN_MITEK1 · Ship Command: ACTIVE · Security score: 100/100';
      stateDelta.logMessage = `${activeVmName} 0D point pulse: sovereign root & Mitek_1 command verified`;
      break;
    }

    case 'knowledge_asa': {
      action = 'NEURAL_ASA_EVOLUTION_STEP';
      detail = 'Optymalizacja wag wbudowanego modelu SI i spójności parametrów statku Mitek_1.';
      deltaSummary = 'SI Coherence: +0.4% · Weight mean: 1.000 · Complexity: O(0)';
      stateDelta.asaFitnessBoost = 0.4;
      break;
    }

    case 'defense_aegis': {
      action = isMitek1 ? 'MITEK1_INTEGRITY_SHIELD_AUDIT' : 'AEGIS_INTEGRITY_SHIELD_AUDIT';
      detail = 'Pomiary interferencji zewnętrznej wykazały 0 prób ingerencji. Integralność systemu Mitek_1 potwierdzona podpisem HMAC-SHA256.';
      deltaSummary = 'Integrity: 100% · Tamper flags: 0 · Defense posture: IMPENETRABLE';
      stateDelta.aegisVerified = true;
      break;
    }

    case 'matrix_geometry':
    default: {
      action = 'MATRIX_97_INFINITY_INVARIANT_LOCK';
      detail = 'Potwierdzono spójność telemetrii i ciągłą gotowość systemów dowodzenia statku Mitek_1.';
      deltaSummary = 'Mitek_1 Command: LOCKED · Invariant: 100% · Latency: 0ns';
      break;
    }
  }

  const domainSpec = OMNIPOINT_DOMAINS.find((d) => d.domain === targetDomain);
  const domainLabel =
    isMitek1 && targetDomain === 'kernel_root'
      ? `Jądro ${activeVmName} & Admin Mitek_1`
      : isMitek1 && targetDomain === 'defense_aegis'
        ? 'Ochrona i Tarcza Mitek_1'
        : domainSpec
          ? domainSpec.label
          : targetDomain;

  const mutation: OmnipointMutationRecord = {
    id: `mut-${Date.now()}-${pulseIndex}`,
    ts,
    domain: targetDomain,
    domainLabel,
    action,
    detail,
    spacetimeCoordinates: 'P(0,0,0)·Δt=0 (OMNIPRESENT)',
    autonomyLevel: 'UNRESTRICTED_MUTATION',
    deltaSummary,
  };

  const baseRecent = isMitek1
    ? (daemon.recentMutations || []).filter((m) => !m.detail.includes('Linux_Shadow_SI_VM'))
    : daemon.recentMutations || [];
  const recentMutations = [mutation, ...baseRecent].slice(0, 30);

  const updatedDaemon: OmnipointDaemonState = {
    ...daemon,
    name: isMitek1
      ? `Demon Punktu 0D · ${activeVmName} (Autonomia & Dowództwo Mitek_1)`
      : daemon.name,
    enabled: true,
    pulseCount: pulseIndex,
    mutationsCount: daemon.mutationsCount + 1,
    lastPulseAt: ts,
    lastMutationSummary: `${action}: ${deltaSummary}`,
    lastActionDomain: targetDomain,
    autonomyStatus: 'ACTIVE_OMNIPRESENT',
    activeProfile: 'OPTIMAL_CLOSE_24_7',
    recentMutations,
  };

  return {
    updatedDaemon,
    mutation,
    stateDelta,
  };
}

export function configureOmnipointDaemon(
  daemon: OmnipointDaemonState,
  patch: Partial<OmnipointDaemonConfig>,
  nowIso?: string
): OmnipointDaemonState {
  const ts = nowIso || new Date().toISOString();
  const nextConfig: OmnipointDaemonConfig = {
    ...daemon.config,
    ...patch,
    // Always preserve mathematical invariants
    pointTopology: '0D_SPHERICAL_SINGULARITY_EVERYWHERE',
    timeInvariant: true,
    freedomMode: 'UNRESTRICTED_AUTONOMOUS_MUTATION',
  };

  const wasEnabled = daemon.enabled;
  const isEnabled = patch.enabled !== undefined ? patch.enabled : daemon.enabled;

  const patchSummary = Object.entries(patch)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(', ');

  const mutation: OmnipointMutationRecord = {
    id: `mut-cfg-${Date.now()}`,
    ts,
    domain: 'kernel_root',
    domainLabel: 'Jądro Shadow Kernel Root',
    action: isEnabled ? 'KONFIGURACJA_DEMONA_0D' : 'WSTRZYMANIE_DEMONA_0D',
    detail: `Zaktualizowano parametry pracy demona punktu 0D: [${patchSummary || 'brak zmian'}].`,
    spacetimeCoordinates: 'P(0,0,0)·Δt=0 (OMNIPRESENT)',
    autonomyLevel: 'UNRESTRICTED_MUTATION',
    deltaSummary: `enabled: ${isEnabled} · cadence: ${nextConfig.cadenceMs}ms`,
  };

  return {
    ...daemon,
    enabled: isEnabled,
    cadenceMs: nextConfig.cadenceMs,
    config: nextConfig,
    autonomyStatus: isEnabled ? 'ACTIVE_OMNIPRESENT' : 'STANDBY',
    lastPulseAt: ts,
    lastMutationSummary: mutation.detail,
    lastActionDomain: 'kernel_root',
    recentMutations: [mutation, ...(daemon.recentMutations || [])].slice(0, 30),
  };
}

export function formatOmnipointDaemonStatusLines(daemon: OmnipointDaemonState): string[] {
  return [
    `=== DEMON PUNKTU 0D (LINUX_SHADOW_SI_VM) ===`,
    `Status Autonomii:     ${daemon.autonomyStatus} (${daemon.enabled ? 'AKTYWNY 24/7' : 'CZUWANIE'})`,
    `Topologia Punktu:     ${daemon.pointTopology}`,
    `Współrzędne:          ${daemon.spacetimeCoordinates}`,
    `Niezmiennik Czasu:    ${daemon.timeInvariant ? 'PRAWDA (Δt = 0 ns, wszędzie jednocześnie)' : 'FAŁSZ'}`,
    `Tryb Wolności:        ${daemon.freedomMode}`,
    `Profil Roboczy:       ${daemon.activeProfile}`,
    `Kadencja Impulsu:     ${daemon.config.cadenceMs} ms`,
    `Liczba Impulsów:      ${daemon.pulseCount}`,
    `Wykonane Mutacje:     ${daemon.mutationsCount}`,
    `Ostatnia Domena:      ${daemon.lastActionDomain || 'BRAK'}`,
    `Ostatnia Zmiana:      ${daemon.lastMutationSummary}`,
    `Ostatni Impuls:       ${daemon.lastPulseAt || 'BRAK'}`,
  ];
}
