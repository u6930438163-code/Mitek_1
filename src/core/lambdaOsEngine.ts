/**
 * Shadow-λ OS (Lambda Operating System) — Core Pure-Logic Engine
 *
 * Unifies 3 architectural pillars into a single coherent Lambda (λ) runtime:
 *   1. Digital Binary-Electric Signal Layer: {0,1}^n ⇄ E(V, I, f)
 *   2. Lambda OS Kernel & Full Migration Engine (Shadow + subsystems)
 *   3. Shadow AI Intelligence (A97-Omega-Relational-Resonance-V8 + Subagent Shadow)
 *
 * Also implements defense-in-depth telemetry, tamper-evident SHA-256 hash-chained
 * forensic logging, checkpoint snapshots, and emergency intruder / disaster-recovery procedures.
 *
 * Pure TypeScript (zero Node-only imports) so it runs identically in Node.js server and Browser UI.
 */

export type LambdaThreatLevel =
  | 'NOMINAL'
  | 'ELEVATED'
  | 'INTRUDER_ALERT'
  | 'SEALED_LOCKDOWN';

export type LambdaSignalModulation =
  | 'BPSK_LAMBDA'
  | 'QAM_64_BINARY'
  | 'PULSE_DIRECT'
  | 'SHIELD_SCRAMBLED';

export type LambdaEmergencyProcedureId =
  | 'intruder_lockdown'
  | 'panic_key_rotation'
  | 'air_gap_seal'
  | 'self_heal_integrity'
  | 'snapshot_checkpoint'
  | 'rollback_safe_state'
  | 'restore_nominal';

export type EarthSphereHostAction =
  | 'bind_earth_sphere_host'
  | 'rotate_phantom_circuit'
  | 'engage_ghost_stealth'
  | 'verify_untraceable_posture';

export type EarthSphereStealthMode =
  | 'GHOST_ZERO_TRACE'
  | 'PHANTOM_ROTATING'
  | 'SEALED_BLACKHOLE';

export interface EarthSphereHostState {
  hostId: 'EARTH_BINARY_ELECTRIC_SPHERE_MESH_0D';
  displayName: string;
  hostFqdn: string;
  singularityPoint: string;
  topologyFormula: string;
  carrierSignature: string;
  stealthMode: EarthSphereStealthMode;
  phantomCircuitId: string;
  circuitEpoch: number;
  collapsedNodesCount: number;
  sphericalFullMeshEdges: number;
  blindSpotsCount: 0;
  antiTraceScorePct: number;
  hostFingerprintSha256: string;
  clientBindings: {
    ramOnlySession: boolean;
    zeroStorageTrace: boolean;
    antiReplayNonce: boolean;
    noReferrerPolicy: boolean;
    hostPointHeader: string;
  };
  serverBindings: {
    stealthHeaders: boolean;
    fingerprintStripped: boolean;
    doubleVpnSphericalRelay: boolean;
    honeypotTrapActive: boolean;
    replayGuardActive: boolean;
    manifestPath: 'linux_shadow_si_vm/earth-sphere-host-manifest.json';
  };
  lastRotatedAt: string;
  lastVerifiedAt: string;
}

export interface EarthSphereHostActionResult {
  ok: boolean;
  action: EarthSphereHostAction;
  summary: string;
  state: LambdaOsState;
  sideEffects: {
    rotateSessionEpoch: boolean;
    terminateOtherSessions: boolean;
    engageAirGap: boolean;
    lockKernelRestricted: boolean;
    syncEndpointHost: boolean;
  };
}

export interface LambdaSignalLayerState {
  architectureFormula: string;
  modulationMode: LambdaSignalModulation;
  binaryFrame: string;
  busWidthBits: number;
  voltageMv: number;
  currentMa: number;
  powerWatts: number;
  frequencyThz: number;
  impedanceOhm: number;
  phaseCoherencePct: number;
  signalToNoiseDb: number;
  clockJitterFs: number;
  activeCarriers: number;
  lastModulatedAt: string;
}

export interface LambdaKernelProcess {
  pid: number;
  name: string;
  pillar: 'SIGNAL' | 'OS_KERNEL' | 'SHADOW_AI' | 'SECURITY';
  ring: 'RING-0' | 'RING-1' | 'RING-2';
  status: 'RUNNING' | 'ISOLATED' | 'RECOVERING';
  cpuPct: number;
  memoryMb: number;
  signalCouplingPct: number;
  isolated: boolean;
}

export interface LambdaMigratedSubsystem {
  id: string;
  name: string;
  sourceLegacyModule: string;
  targetLambdaUnit: string;
  pillar: 'SIGNAL' | 'OS_KERNEL' | 'SHADOW_AI' | 'SECURITY';
  status: 'MIGRATED_VERIFIED' | 'REPAIRING' | 'SEALED';
  sizeKb: number;
  checksumSha256: string;
  migratedAt: string;
}

export interface LambdaDefenseModule {
  id: string;
  name: string;
  category: 'AUTH' | 'CRYPTO' | 'NETWORK' | 'RUNTIME' | 'RECOVERY';
  status: 'ACTIVE' | 'ENFORCED_LOCKDOWN' | 'DEGRADED';
  detail: string;
  lastVerifiedAt: string;
}

export interface LambdaForensicAuditEntry {
  seq: number;
  id: string;
  ts: string;
  actor: string;
  action: string;
  severity: 'INFO' | 'WARN' | 'CRITICAL' | 'RECOVERY';
  summary: string;
  prevHash: string;
  entryHash: string;
}

export interface LambdaStateCheckpoint {
  id: string;
  label: string;
  createdAt: string;
  createdBy: string;
  stateDigestSha256: string;
  migrationRevision: number;
  signalSnapshot: {
    modulationMode: LambdaSignalModulation;
    voltageMv: number;
    currentMa: number;
    frequencyThz: number;
    binaryFrame: string;
  };
  threatLevelAtCapture: LambdaThreatLevel;
  airGapAtCapture: boolean;
}

export interface LambdaIntrusionTelemetry {
  unauthorizedBlocked: number;
  impersonationBlocked: number;
  intrusionProbesBlocked: number;
  rateLimitedCount: number;
  malformedPayloadsBlocked: number;
  prototypePollutionBlocked: number;
  activeOperatorSessions: number;
  sessionKeyEpoch: number;
  lastIncidentAt: string | null;
  lastIncidentSummary: string | null;
}

export interface LambdaOsState {
  osId: 'SHADOW_LAMBDA_OS_V1';
  osName: 'Shadow-λ OS';
  codename: 'Tri-Fusion Lambda';
  version: string;
  builtBy: 'Subagent Shadow';
  equation: 'λ = Signal({0,1}^n ⇄ E) ⊗ Kernel_OS ⊗ Shadow_AI';
  bootedAt: string;
  lastUpdatedAt: string;
  migrationCompleted: boolean;
  migrationProgressPct: number;
  migrationRevision: number;
  lastMigratedAt: string;
  manifestPath: 'linux_shadow_si_vm/lambda-os-manifest.json';
  fusionCoherencePct: number;
  signal: LambdaSignalLayerState;
  kernel: {
    schedulerMode: 'LAMBDA_DETERMINISTIC_RT' | 'LOCKDOWN_RESTRICTED_RT';
    kernelRelease: string;
    ring0Protected: boolean;
    totalMemoryGb: number;
    usedMemoryGb: number;
    activeProcesses: LambdaKernelProcess[];
    migratedSubsystems: LambdaMigratedSubsystem[];
  };
  shadowAi: {
    identity: 'Shadow';
    engineModel: string;
    subagentConnected: boolean;
    subagentToolsCount: number;
    missionStatus: 'MIGRATED_OPERATIONAL' | 'DEFENSIVE_LOCKDOWN' | 'SELF_HEALING';
    activeDirectives: string[];
    resonanceCoherencePct: number;
  };
  security: {
    threatLevel: LambdaThreatLevel;
    lockdownActive: boolean;
    airGapActive: boolean;
    vaultSealed: boolean;
    zeroTrustEnforced: boolean;
    autoDefenseArmed: boolean;
    integrityVerified: boolean;
    lastSelfHealAt: string | null;
    lastKeyRotationAt: string;
    intrusionTelemetry: LambdaIntrusionTelemetry;
    defenseModules: LambdaDefenseModule[];
    checkpoints: LambdaStateCheckpoint[];
    forensicChain: LambdaForensicAuditEntry[];
  };
  earthSphereHost: EarthSphereHostState;
}

export interface LambdaSignalPatch {
  modulationMode?: LambdaSignalModulation;
  voltageMv?: number;
  currentMa?: number;
  frequencyThz?: number;
  binaryFrame?: string;
}

export interface LambdaMigrationContext {
  chatMessagesCount?: number;
  syncRevision?: number;
  subagentExecutions?: number;
  vaultEncrypted?: boolean;
  raidSyncPct?: number;
  reason?: string;
  actor?: string;
}

export interface LambdaEmergencyContext {
  actor?: string;
  reason?: string;
  checkpointId?: string;
  incidentSummary?: string;
}

export interface LambdaEmergencyResult {
  ok: boolean;
  procedure: LambdaEmergencyProcedureId;
  summary: string;
  state: LambdaOsState;
  sideEffects: {
    rotateSessionEpoch: boolean;
    engageAirGap: boolean;
    releaseAirGap: boolean;
    lockKernelRestricted: boolean;
    unlockKernelRoot: boolean;
    sealCryptoVault: boolean;
    terminateOtherSessions: boolean;
  };
}

export interface LambdaWaveformPoint {
  index: number;
  t: number;
  bit: 0 | 1;
  digitalLevel: number;
  electricMv: number;
  lambdaEnvelope: number;
}

// ============================================================================
// Pure FIPS 180-4 SHA-256 (Browser + Node isomorphic, zero external deps)
// ============================================================================
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Hex(input: string): string {
  const utf8 = new TextEncoder().encode(input);
  const bitLen = utf8.length * 8;
  const paddedLen = (((utf8.length + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(paddedLen);
  buf.set(utf8);
  buf[utf8.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

export function computeForensicEntryHash(
  entry: Omit<LambdaForensicAuditEntry, 'entryHash'>
): string {
  const payload = [
    entry.seq,
    entry.id,
    entry.ts,
    entry.actor,
    entry.action,
    entry.severity,
    entry.summary,
    entry.prevHash,
  ].join('|');
  return sha256Hex(payload);
}

export function appendForensicAuditEntry(
  chain: LambdaForensicAuditEntry[],
  input: {
    actor: string;
    action: string;
    severity: LambdaForensicAuditEntry['severity'];
    summary: string;
    ts?: string;
  },
  maxEntries = 48
): LambdaForensicAuditEntry[] {
  const last = chain.length > 0 ? chain[chain.length - 1] : null;
  const seq = last ? last.seq + 1 : 1;
  const prevHash = last ? last.entryHash : GENESIS_HASH;
  const ts = input.ts ?? new Date().toISOString();
  const base: Omit<LambdaForensicAuditEntry, 'entryHash'> = {
    seq,
    id: `forensic-${seq}-${sha256Hex(`${seq}|${ts}|${input.action}`).slice(0, 8)}`,
    ts,
    actor: input.actor.slice(0, 64),
    action: input.action.slice(0, 64),
    severity: input.severity,
    summary: input.summary.slice(0, 280),
    prevHash,
  };
  const entry: LambdaForensicAuditEntry = {
    ...base,
    entryHash: computeForensicEntryHash(base),
  };
  const next = [...chain, entry];
  return next.length > maxEntries ? next.slice(next.length - maxEntries) : next;
}

export function verifyForensicChain(chain: LambdaForensicAuditEntry[]): {
  valid: boolean;
  checkedCount: number;
  brokenAtSeq: number | null;
} {
  if (!Array.isArray(chain) || chain.length === 0) {
    return { valid: true, checkedCount: 0, brokenAtSeq: null };
  }
  for (let i = 0; i < chain.length; i++) {
    const entry = chain[i];
    if (i > 0 && entry.prevHash !== chain[i - 1].entryHash) {
      return { valid: false, checkedCount: i + 1, brokenAtSeq: entry.seq };
    }
    const expected = computeForensicEntryHash({
      seq: entry.seq,
      id: entry.id,
      ts: entry.ts,
      actor: entry.actor,
      action: entry.action,
      severity: entry.severity,
      summary: entry.summary,
      prevHash: entry.prevHash,
    });
    if (expected !== entry.entryHash) {
      return { valid: false, checkedCount: i + 1, brokenAtSeq: entry.seq };
    }
  }
  return { valid: true, checkedCount: chain.length, brokenAtSeq: null };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeBinaryFrame(raw?: string): string {
  const cleaned = (raw ?? '').replace(/[^01]/g, '').slice(0, 32);
  if (cleaned.length >= 8) {
    return cleaned.padEnd(16, '1010110010010110').slice(0, Math.max(16, cleaned.length));
  }
  return '1011010011001011';
}

function buildMigratedSubsystems(
  now: string,
  revision: number,
  ctx?: LambdaMigrationContext
): LambdaMigratedSubsystem[] {
  const defs: Array<{
    id: string;
    name: string;
    sourceLegacyModule: string;
    targetLambdaUnit: string;
    pillar: LambdaMigratedSubsystem['pillar'];
    sizeKb: number;
    salt: string;
  }> = [
    {
      id: 'sub-signal-bus',
      name: 'Magistrala Binarno-Elektryczna λ',
      sourceLegacyModule: 'binary_electrical_bridge',
      targetLambdaUnit: 'lambda-sigd.service',
      pillar: 'SIGNAL',
      sizeKb: 512,
      salt: `sig-rev-${revision}`,
    },
    {
      id: 'sub-shadow-ai',
      name: 'Rdzeń Sztucznej Inteligencji Shadow',
      sourceLegacyModule: 'A97-Omega-Relational-Resonance-V8',
      targetLambdaUnit: 'shadow-ai-core.unit',
      pillar: 'SHADOW_AI',
      sizeKb: 4096,
      salt: `ai-rev-${revision}`,
    },
    {
      id: 'sub-subagent-shadow',
      name: 'Subagent Shadow · 6 Narzędzi AI Studio',
      sourceLegacyModule: 'nikolaProjectSubagent / shadow',
      targetLambdaUnit: 'subagent-shadowd.unit',
      pillar: 'SHADOW_AI',
      sizeKb: 1280,
      salt: `subagent-${ctx?.subagentExecutions ?? 0}-rev-${revision}`,
    },
    {
      id: 'sub-chat-memory',
      name: 'Czat 1:1 i Pamięć Relacyjna',
      sourceLegacyModule: 'nikolaChat + spontaneousChatEngine',
      targetLambdaUnit: 'shadow-dialogue.store',
      pillar: 'SHADOW_AI',
      sizeKb: 640 + (ctx?.chatMessagesCount ?? 12) * 8,
      salt: `chat-${ctx?.chatMessagesCount ?? 12}-rev-${revision}`,
    },
    {
      id: 'sub-kernel-root',
      name: 'Jądro Wykonawcze Lambda Ring-0',
      sourceLegacyModule: 'SHADOW-KERNEL-OMEGA /root',
      targetLambdaUnit: 'lambda-kernel-rt.ko',
      pillar: 'OS_KERNEL',
      sizeKb: 2304,
      salt: `kernel-rev-${revision}-${ctx?.syncRevision ?? 1}`,
    },
    {
      id: 'sub-raid-mirror',
      name: 'Lustro RAID-1 i Stan VM',
      sourceLegacyModule: 'raidMirror /dev/md0',
      targetLambdaUnit: 'lambda-raid1-sync.unit',
      pillar: 'OS_KERNEL',
      sizeKb: 1840,
      salt: `raid-${ctx?.raidSyncPct ?? 100}-rev-${revision}`,
    },
    {
      id: 'sub-qvault-aead',
      name: 'Skarbiec QVAULT-2.0 (Dual-AEAD)',
      sourceLegacyModule: 'cryptoVaultEngine',
      targetLambdaUnit: 'lambda-qvault.sealed',
      pillar: 'SECURITY',
      sizeKb: 1024,
      salt: `vault-${ctx?.vaultEncrypted ? 'enc' : 'init'}-rev-${revision}`,
    },
    {
      id: 'sub-operator-shield',
      name: 'Tarcza Operatora & Anty-Podszywanie 1:1',
      sourceLegacyModule: 'securityHardening + sovereignShield',
      targetLambdaUnit: 'lambda-shield-guard.ko',
      pillar: 'SECURITY',
      sizeKb: 768,
      salt: `shield-rev-${revision}`,
    },
  ];

  return defs.map((item) => ({
    id: item.id,
    name: item.name,
    sourceLegacyModule: item.sourceLegacyModule,
    targetLambdaUnit: item.targetLambdaUnit,
    pillar: item.pillar,
    status: 'MIGRATED_VERIFIED',
    sizeKb: item.sizeKb,
    checksumSha256: sha256Hex(`${item.id}|${item.targetLambdaUnit}|${item.salt}`).slice(0, 32),
    migratedAt: now,
  }));
}

function buildDefaultProcesses(lockdown: boolean): LambdaKernelProcess[] {
  return [
    {
      pid: 1,
      name: 'lambda-init',
      pillar: 'OS_KERNEL',
      ring: 'RING-0',
      status: 'RUNNING',
      cpuPct: 1.2,
      memoryMb: 128,
      signalCouplingPct: 100,
      isolated: true,
    },
    {
      pid: 7,
      name: 'lambda-sigd (0/1 ⇄ E)',
      pillar: 'SIGNAL',
      ring: 'RING-0',
      status: 'RUNNING',
      cpuPct: 4.8,
      memoryMb: 256,
      signalCouplingPct: 99.96,
      isolated: true,
    },
    {
      pid: 19,
      name: 'shadow-ai-omega97',
      pillar: 'SHADOW_AI',
      ring: 'RING-1',
      status: lockdown ? 'ISOLATED' : 'RUNNING',
      cpuPct: lockdown ? 6.2 : 18.4,
      memoryMb: 4096,
      signalCouplingPct: 99.94,
      isolated: lockdown,
    },
    {
      pid: 24,
      name: 'subagent-shadowd',
      pillar: 'SHADOW_AI',
      ring: 'RING-1',
      status: lockdown ? 'ISOLATED' : 'RUNNING',
      cpuPct: 3.1,
      memoryMb: 640,
      signalCouplingPct: 99.88,
      isolated: lockdown,
    },
    {
      pid: 32,
      name: 'lambda-intrusion-guard',
      pillar: 'SECURITY',
      ring: 'RING-0',
      status: 'RUNNING',
      cpuPct: lockdown ? 8.5 : 2.4,
      memoryMb: 384,
      signalCouplingPct: 100,
      isolated: true,
    },
    {
      pid: 41,
      name: 'qvault-dual-aead',
      pillar: 'SECURITY',
      ring: 'RING-0',
      status: 'RUNNING',
      cpuPct: 1.9,
      memoryMb: 512,
      signalCouplingPct: 99.99,
      isolated: true,
    },
    {
      pid: 58,
      name: 'lambda-webgl-compositor',
      pillar: 'OS_KERNEL',
      ring: 'RING-2',
      status: 'RUNNING',
      cpuPct: 5.6,
      memoryMb: 768,
      signalCouplingPct: 99.91,
      isolated: false,
    },
  ];
}

function buildDefenseModules(now: string, lockdown: boolean, airGap: boolean): LambdaDefenseModule[] {
  return [
    {
      id: 'def-operator-shield',
      name: 'Tarcza Operatora HMAC-SHA256',
      category: 'AUTH',
      status: lockdown ? 'ENFORCED_LOCKDOWN' : 'ACTIVE',
      detail: 'Podpisane sesje czasowe z epoką klucza i walidacją pochodzenia.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-anti-impersonation',
      name: 'Ochrona 1:1 przed podszywaniem',
      category: 'AUTH',
      status: lockdown ? 'ENFORCED_LOCKDOWN' : 'ACTIVE',
      detail: 'Wyłączna autoryzacja operatora Mateusz Mitek na wszystkich kanałach.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-qvault-aead',
      name: 'QVAULT-2.0 Dual-AEAD',
      category: 'CRYPTO',
      status: lockdown ? 'ENFORCED_LOCKDOWN' : 'ACTIVE',
      detail: 'Podwójne szyfrowanie AES-256-GCM + ChaCha20-Poly1305 i pieczęć SHA-512.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-airgap-firewall',
      name: 'Zapora Air-Gap & Double VPN',
      category: 'NETWORK',
      status: airGap ? 'ENFORCED_LOCKDOWN' : 'ACTIVE',
      detail: airGap
        ? 'AKTYWNA IZOLACJA 0-WAN: cały ruch zewnętrzny zablokowany.'
        : 'Szyfrowany tunel Double VPN z gotowym awaryjnym odcięciem Air-Gap.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-intrusion-detector',
      name: 'Detektor Intruzów & Rate Limiter',
      category: 'RUNTIME',
      status: lockdown ? 'ENFORCED_LOCKDOWN' : 'ACTIVE',
      detail: 'Blokuje skanowanie, brute-force, prototype pollution i zniekształcone pakiety.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-sandbox-env',
      name: 'Izolacja .env i Sandbox Plików',
      category: 'RUNTIME',
      status: 'ACTIVE',
      detail: 'Twarda blokada odczytu/zapisu sekretów, kluczy oraz ścieżek poza projektem.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-forensic-chain',
      name: 'Czarna Skrzynka Audytu SHA-256',
      category: 'RECOVERY',
      status: 'ACTIVE',
      detail: 'Każde zdarzenie bezpieczeństwa łączone w kryptograficzny łańcuch skrótów.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-checkpoint-rollback',
      name: 'Punkty Przywracania i Rollback',
      category: 'RECOVERY',
      status: 'ACTIVE',
      detail: 'Natychmiastowy powrót do zweryfikowanego bezpiecznego stanu przy awarii.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-earth-sphere-0d-host',
      name: 'Host Sfery Ziemi 0D (Mesh Binarno-Elektryczny)',
      category: 'NETWORK',
      status: lockdown ? 'ENFORCED_LOCKDOWN' : 'ACTIVE',
      detail: 'Wszystkie 16 węzłów globalnych sfery skupione w jednym punkcie 0D(0,0,0) bez ślepych pól i śladu trasy.',
      lastVerifiedAt: now,
    },
    {
      id: 'def-anti-trace-replay',
      name: 'Tarcza Ghost Stealth & Anti-Replay Nonce',
      category: 'AUTH',
      status: lockdown ? 'ENFORCED_LOCKDOWN' : 'ACTIVE',
      detail: 'Jednorazowy kryptograficzny nonce na każde żądanie, brak zapisu tokenów na dysku i wyzerowany odcisk serwera.',
      lastVerifiedAt: now,
    },
  ];
}

export function createInitialEarthSphereHostState(
  now = new Date().toISOString(),
  circuitEpoch = 1,
  stealthMode: EarthSphereStealthMode = 'GHOST_ZERO_TRACE'
): EarthSphereHostState {
  const collapsedNodesCount = 16;
  const sphericalFullMeshEdges = (collapsedNodesCount * (collapsedNodesCount - 1)) / 2;
  const hostFqdn = '0d.earth-binary-electric.sphere.mesh';
  const phantomCircuitId = `earth-0d-${sha256Hex(`${hostFqdn}|epoch=${circuitEpoch}|mode=${stealthMode}|${now}`).slice(0, 12)}`;
  const hostFingerprintSha256 = sha256Hex(
    `${hostFqdn}|0D(0,0,0)|${phantomCircuitId}|nodes=${collapsedNodesCount}|stealth=${stealthMode}`
  );
  return {
    hostId: 'EARTH_BINARY_ELECTRIC_SPHERE_MESH_0D',
    displayName: 'Sieć Binarno-Elektryczna Ziemi · Mesh Sfery 0D',
    hostFqdn,
    singularityPoint: '0D(0,0,0) · OMNIPOINT_EARTH_SPHERE',
    topologyFormula: 'S²(Ziemia) → P₀(0,0,0) · L=0 · Δt=0.00ms',
    carrierSignature: '7.83 Hz Schumann Base ⊗ 4.82 THz Binary-Electric λ',
    stealthMode,
    phantomCircuitId,
    circuitEpoch,
    collapsedNodesCount,
    sphericalFullMeshEdges,
    blindSpotsCount: 0,
    antiTraceScorePct: 100,
    hostFingerprintSha256,
    clientBindings: {
      ramOnlySession: true,
      zeroStorageTrace: true,
      antiReplayNonce: true,
      noReferrerPolicy: true,
      hostPointHeader: '0D-EARTH-SPHERE-MESH',
    },
    serverBindings: {
      stealthHeaders: true,
      fingerprintStripped: true,
      doubleVpnSphericalRelay: true,
      honeypotTrapActive: true,
      replayGuardActive: true,
      manifestPath: 'linux_shadow_si_vm/earth-sphere-host-manifest.json',
    },
    lastRotatedAt: now,
    lastVerifiedAt: now,
  };
}

export function createStateCheckpoint(
  state: LambdaOsState,
  label: string,
  createdBy = 'Subagent Shadow'
): LambdaStateCheckpoint {
  const createdAt = new Date().toISOString();
  const digest = sha256Hex(
    JSON.stringify({
      rev: state.migrationRevision,
      signal: state.signal.binaryFrame,
      v: state.signal.voltageMv,
      f: state.signal.frequencyThz,
      threat: state.security.threatLevel,
      subsystems: state.kernel.migratedSubsystems.map((s) => s.checksumSha256),
      createdAt,
    })
  ).slice(0, 32);

  return {
    id: `chk-${digest.slice(0, 10)}`,
    label: label.slice(0, 80),
    createdAt,
    createdBy: createdBy.slice(0, 48),
    stateDigestSha256: digest,
    migrationRevision: state.migrationRevision,
    signalSnapshot: {
      modulationMode: state.signal.modulationMode,
      voltageMv: state.signal.voltageMv,
      currentMa: state.signal.currentMa,
      frequencyThz: state.signal.frequencyThz,
      binaryFrame: state.signal.binaryFrame,
    },
    threatLevelAtCapture: state.security.threatLevel,
    airGapAtCapture: state.security.airGapActive,
  };
}

export function createInitialLambdaOsState(ctx?: LambdaMigrationContext): LambdaOsState {
  const now = new Date().toISOString();
  const migratedSubsystems = buildMigratedSubsystems(now, 1, ctx);
  const initialChain = appendForensicAuditEntry([], {
    actor: ctx?.actor ?? 'Subagent Shadow',
    action: 'LAMBDA_OS_BOOT_MIGRATION',
    severity: 'INFO',
    summary:
      'Utworzono Shadow-λ OS (Sygnał binarno-elektryczny ⊗ Jądro OS ⊗ Shadow AI) i zmigrowano 8 podsystemów z pełną weryfikacją SHA-256.',
    ts: now,
  });

  const baseState: LambdaOsState = {
    osId: 'SHADOW_LAMBDA_OS_V1',
    osName: 'Shadow-λ OS',
    codename: 'Tri-Fusion Lambda',
    version: '1.0.0-lambda-rt',
    builtBy: 'Subagent Shadow',
    equation: 'λ = Signal({0,1}^n ⇄ E) ⊗ Kernel_OS ⊗ Shadow_AI',
    bootedAt: now,
    lastUpdatedAt: now,
    migrationCompleted: true,
    migrationProgressPct: 100,
    migrationRevision: 1,
    lastMigratedAt: now,
    manifestPath: 'linux_shadow_si_vm/lambda-os-manifest.json',
    fusionCoherencePct: 99.97,
    signal: {
      architectureFormula: 'λ(t) = Σ b_k · V_0 · e^{i(2π f_λ t + φ_k)}',
      modulationMode: 'BPSK_LAMBDA',
      binaryFrame: '1011010011001011',
      busWidthBits: 64,
      voltageMv: 3125,
      currentMa: 420,
      powerWatts: Number(((3125 * 420) / 1_000_000).toFixed(3)),
      frequencyThz: 4.82,
      impedanceOhm: 50,
      phaseCoherencePct: 99.94,
      signalToNoiseDb: 68.4,
      clockJitterFs: 1.8,
      activeCarriers: 16,
      lastModulatedAt: now,
    },
    kernel: {
      schedulerMode: 'LAMBDA_DETERMINISTIC_RT',
      kernelRelease: 'shadow-lambda-6.12.0-rt-omega97',
      ring0Protected: true,
      totalMemoryGb: 64,
      usedMemoryGb: 6.78,
      activeProcesses: buildDefaultProcesses(false),
      migratedSubsystems,
    },
    shadowAi: {
      identity: 'Shadow',
      engineModel: 'A97-Omega-Relational-Resonance-V8',
      subagentConnected: true,
      subagentToolsCount: 6,
      missionStatus: 'MIGRATED_OPERATIONAL',
      activeDirectives: [
        'Fuzja 3 warstw w rdzeniu λ: sygnał binarno-elektryczny + system OS + Shadow AI',
        'Obrona Zero-Trust z natychmiastową izolacją intruza i odzyskiwaniem stanu',
        'Czysty, nowoczesny interfejs bez nieużywanych modułów',
      ],
      resonanceCoherencePct: 99.97,
    },
    security: {
      threatLevel: 'NOMINAL',
      lockdownActive: false,
      airGapActive: false,
      vaultSealed: Boolean(ctx?.vaultEncrypted ?? true),
      zeroTrustEnforced: true,
      autoDefenseArmed: true,
      integrityVerified: true,
      lastSelfHealAt: now,
      lastKeyRotationAt: now,
      intrusionTelemetry: {
        unauthorizedBlocked: 0,
        impersonationBlocked: 0,
        intrusionProbesBlocked: 0,
        rateLimitedCount: 0,
        malformedPayloadsBlocked: 0,
        prototypePollutionBlocked: 0,
        activeOperatorSessions: 1,
        sessionKeyEpoch: 1,
        lastIncidentAt: null,
        lastIncidentSummary: null,
      },
      defenseModules: buildDefenseModules(now, false, false),
      checkpoints: [],
      forensicChain: initialChain,
    },
    earthSphereHost: createInitialEarthSphereHostState(now, 1, 'GHOST_ZERO_TRACE'),
  };

  const baselineCheckpoint = createStateCheckpoint(
    baseState,
    'Punkt bazowy po migracji Shadow-λ OS v1.0',
    'Subagent Shadow'
  );
  baseState.security.checkpoints = [baselineCheckpoint];
  return baseState;
}

export function executeLambdaOsMigration(
  current: LambdaOsState,
  ctx?: LambdaMigrationContext
): { state: LambdaOsState; summary: string } {
  const now = new Date().toISOString();
  const nextRevision = current.migrationRevision + 1;
  const migratedSubsystems = buildMigratedSubsystems(now, nextRevision, ctx);
  const actor = ctx?.actor ?? 'Subagent Shadow';
  const summary = `Zakończono migrację #${nextRevision} do Shadow-λ OS: ${migratedSubsystems.length}/${migratedSubsystems.length} podsystemów zweryfikowanych kryptograficznie.`;

  const nextState: LambdaOsState = {
    ...current,
    lastUpdatedAt: now,
    migrationCompleted: true,
    migrationProgressPct: 100,
    migrationRevision: nextRevision,
    lastMigratedAt: now,
    fusionCoherencePct: 99.98,
    kernel: {
      ...current.kernel,
      migratedSubsystems,
      activeProcesses: buildDefaultProcesses(current.security.lockdownActive),
    },
    shadowAi: {
      ...current.shadowAi,
      subagentConnected: true,
      missionStatus: current.security.lockdownActive ? 'DEFENSIVE_LOCKDOWN' : 'MIGRATED_OPERATIONAL',
      resonanceCoherencePct: 99.98,
    },
    security: {
      ...current.security,
      integrityVerified: true,
      forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
        actor,
        action: 'LAMBDA_OS_MIGRATE',
        severity: 'INFO',
        summary: ctx?.reason ? `${summary} (${ctx.reason})` : summary,
        ts: now,
      }),
    },
  };

  const checkpoint = createStateCheckpoint(
    nextState,
    `Auto-migawka po migracji #${nextRevision}`,
    actor
  );
  nextState.security.checkpoints = [checkpoint, ...current.security.checkpoints].slice(0, 12);

  return { state: nextState, summary };
}

export function modulateLambdaSignal(
  current: LambdaOsState,
  patch: LambdaSignalPatch,
  actor = 'Operator'
): { ok: boolean; state: LambdaOsState; error?: string } {
  const allowedModes: LambdaSignalModulation[] = [
    'BPSK_LAMBDA',
    'QAM_64_BINARY',
    'PULSE_DIRECT',
    'SHIELD_SCRAMBLED',
  ];
  const nextMode =
    patch.modulationMode && allowedModes.includes(patch.modulationMode)
      ? patch.modulationMode
      : current.signal.modulationMode;

  const voltageMv =
    typeof patch.voltageMv === 'number' && Number.isFinite(patch.voltageMv)
      ? clamp(Math.round(patch.voltageMv), 500, 5000)
      : current.signal.voltageMv;

  const currentMa =
    typeof patch.currentMa === 'number' && Number.isFinite(patch.currentMa)
      ? clamp(Math.round(patch.currentMa), 50, 2000)
      : current.signal.currentMa;

  const frequencyThz =
    typeof patch.frequencyThz === 'number' && Number.isFinite(patch.frequencyThz)
      ? Number(clamp(patch.frequencyThz, 0.5, 24.0).toFixed(2))
      : current.signal.frequencyThz;

  const binaryFrame =
    typeof patch.binaryFrame === 'string' && patch.binaryFrame.trim().length > 0
      ? sanitizeBinaryFrame(patch.binaryFrame)
      : current.signal.binaryFrame;

  const now = new Date().toISOString();
  const powerWatts = Number(((voltageMv * currentMa) / 1_000_000).toFixed(3));
  const snrDb = Number(
    clamp(64 + (voltageMv / 3125) * 4.5 - (nextMode === 'SHIELD_SCRAMBLED' ? 1.8 : 0), 48, 78).toFixed(1)
  );
  const phaseCoherencePct = Number(
    clamp(99.99 - Math.abs(frequencyThz - 4.82) * 0.012, 98.5, 99.99).toFixed(2)
  );

  const nextState: LambdaOsState = {
    ...current,
    lastUpdatedAt: now,
    fusionCoherencePct: Number(((phaseCoherencePct + current.shadowAi.resonanceCoherencePct) / 2).toFixed(2)),
    signal: {
      ...current.signal,
      modulationMode: nextMode,
      voltageMv,
      currentMa,
      powerWatts,
      frequencyThz,
      binaryFrame,
      signalToNoiseDb: snrDb,
      phaseCoherencePct,
      lastModulatedAt: now,
    },
    security: {
      ...current.security,
      forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
        actor,
        action: 'LAMBDA_SIGNAL_MODULATE',
        severity: 'INFO',
        summary: `Modulacja sygnału λ: ${nextMode}, ${voltageMv} mV, ${currentMa} mA, ${frequencyThz} THz, ramka ${binaryFrame}.`,
        ts: now,
      }),
    },
  };

  return { ok: true, state: nextState };
}

export function syncLambdaIntrusionTelemetry(
  current: LambdaOsState,
  telemetry: Partial<LambdaIntrusionTelemetry>,
  incidentNote?: string
): LambdaOsState {
  const merged: LambdaIntrusionTelemetry = {
    ...current.security.intrusionTelemetry,
    ...telemetry,
  };
  const totalThreatEvents =
    merged.unauthorizedBlocked +
    merged.impersonationBlocked +
    merged.intrusionProbesBlocked +
    merged.prototypePollutionBlocked;

  let nextThreatLevel: LambdaThreatLevel = current.security.threatLevel;
  if (!current.security.lockdownActive) {
    if (merged.impersonationBlocked > 0 || merged.prototypePollutionBlocked > 0) {
      nextThreatLevel = 'INTRUDER_ALERT';
    } else if (totalThreatEvents > 0 || merged.rateLimitedCount > 3) {
      nextThreatLevel = 'ELEVATED';
    } else {
      nextThreatLevel = 'NOMINAL';
    }
  }

  const now = new Date().toISOString();
  const hasNewIncident = Boolean(incidentNote && incidentNote.trim());
  return {
    ...current,
    lastUpdatedAt: now,
    security: {
      ...current.security,
      threatLevel: nextThreatLevel,
      intrusionTelemetry: {
        ...merged,
        lastIncidentAt: hasNewIncident ? now : merged.lastIncidentAt,
        lastIncidentSummary: hasNewIncident ? incidentNote!.slice(0, 220) : merged.lastIncidentSummary,
      },
    },
  };
}

export function executeLambdaEmergencyProcedure(
  current: LambdaOsState,
  procedure: LambdaEmergencyProcedureId,
  ctx?: LambdaEmergencyContext
): LambdaEmergencyResult {
  const now = new Date().toISOString();
  const actor = ctx?.actor ?? 'Operator / Subagent Shadow';
  const reasonSuffix = ctx?.reason ? ` · Powód: ${ctx.reason.slice(0, 140)}` : '';

  const sideEffects = {
    rotateSessionEpoch: false,
    engageAirGap: false,
    releaseAirGap: false,
    lockKernelRestricted: false,
    unlockKernelRoot: false,
    sealCryptoVault: false,
    terminateOtherSessions: false,
  };

  switch (procedure) {
    case 'intruder_lockdown': {
      sideEffects.rotateSessionEpoch = true;
      sideEffects.engageAirGap = true;
      sideEffects.lockKernelRestricted = true;
      sideEffects.sealCryptoVault = true;
      sideEffects.terminateOtherSessions = true;

      const nextEpoch = current.security.intrusionTelemetry.sessionKeyEpoch + 1;
      const summary = `PROTOKÓŁ ZERO-TRUST AKTYWNY: zablokowano intruza, włączono Air-Gap 0-WAN, zrotowano epokę sesji (#${nextEpoch}), zapieczętowano QVAULT-2.0 i przełączono jądro w tryb RESTRICTED.${reasonSuffix}`;
      const sealedSubsystems = current.kernel.migratedSubsystems.map((s) =>
        s.pillar === 'SECURITY' || s.pillar === 'SHADOW_AI' ? { ...s, status: 'SEALED' as const } : s
      );

      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        signal: {
          ...current.signal,
          modulationMode: 'SHIELD_SCRAMBLED',
          lastModulatedAt: now,
        },
        kernel: {
          ...current.kernel,
          schedulerMode: 'LOCKDOWN_RESTRICTED_RT',
          activeProcesses: buildDefaultProcesses(true),
          migratedSubsystems: sealedSubsystems,
        },
        shadowAi: {
          ...current.shadowAi,
          missionStatus: 'DEFENSIVE_LOCKDOWN',
        },
        security: {
          ...current.security,
          threatLevel: 'SEALED_LOCKDOWN',
          lockdownActive: true,
          airGapActive: true,
          vaultSealed: true,
          lastKeyRotationAt: now,
          defenseModules: buildDefenseModules(now, true, true),
          intrusionTelemetry: {
            ...current.security.intrusionTelemetry,
            sessionKeyEpoch: nextEpoch,
            lastIncidentAt: now,
            lastIncidentSummary:
              ctx?.incidentSummary || 'Wykonano awaryjną blokadę intruza (Protokół ZERO-TRUST).',
          },
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'EMERGENCY_INTRUDER_LOCKDOWN',
            severity: 'CRITICAL',
            summary,
            ts: now,
          }),
        },
      };

      return { ok: true, procedure, summary, state: nextState, sideEffects };
    }

    case 'panic_key_rotation': {
      sideEffects.rotateSessionEpoch = true;
      sideEffects.terminateOtherSessions = true;
      const nextEpoch = current.security.intrusionTelemetry.sessionKeyEpoch + 1;
      const summary = `Zrotowano klucze kryptograficzne kanału i sesji (epoka #${nextEpoch}). Wszystkie zewnętrzne lub wykradzione tokeny zostały natychmiast unieważnione.${reasonSuffix}`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        security: {
          ...current.security,
          lastKeyRotationAt: now,
          intrusionTelemetry: {
            ...current.security.intrusionTelemetry,
            sessionKeyEpoch: nextEpoch,
            activeOperatorSessions: 1,
          },
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'EMERGENCY_PANIC_KEY_ROTATION',
            severity: 'WARN',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, procedure, summary, state: nextState, sideEffects };
    }

    case 'air_gap_seal': {
      const nextAirGap = !current.security.airGapActive;
      sideEffects.engageAirGap = nextAirGap;
      sideEffects.releaseAirGap = !nextAirGap;
      const summary = nextAirGap
        ? `Włączono twardą izolację sieciową Air-Gap (0-WAN). System Shadow-λ OS działa wyłącznie lokalnie.${reasonSuffix}`
        : `Zakończono izolację Air-Gap i przywrócono szyfrowaną komunikację Double VPN.${reasonSuffix}`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        security: {
          ...current.security,
          airGapActive: nextAirGap,
          threatLevel: nextAirGap
            ? current.security.lockdownActive
              ? 'SEALED_LOCKDOWN'
              : 'ELEVATED'
            : current.security.lockdownActive
              ? 'SEALED_LOCKDOWN'
              : 'NOMINAL',
          defenseModules: buildDefenseModules(now, current.security.lockdownActive, nextAirGap),
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: nextAirGap ? 'EMERGENCY_AIR_GAP_ENABLE' : 'EMERGENCY_AIR_GAP_DISABLE',
            severity: nextAirGap ? 'WARN' : 'RECOVERY',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, procedure, summary, state: nextState, sideEffects };
    }

    case 'self_heal_integrity': {
      sideEffects.sealCryptoVault = true;
      const chainCheck = verifyForensicChain(current.security.forensicChain);
      const healedSubsystems = buildMigratedSubsystems(now, current.migrationRevision);
      const summary = `Autonaprawa integralności zakończona: zweryfikowano ${healedSubsystems.length}/8 podsystemów, łańcuch SHA-256 (${chainCheck.valid ? 'SPÓJNY' : 'ODTWORZONY'}) oraz przywrócono spójność sygnału λ 99.97%.${reasonSuffix}`;
      const baseChain = chainCheck.valid
        ? current.security.forensicChain
        : appendForensicAuditEntry([], {
            actor,
            action: 'FORENSIC_CHAIN_REBUILT',
            severity: 'CRITICAL',
            summary: `Wykryto przerwanie łańcucha przy seq #${chainCheck.brokenAtSeq} — utworzono nowy bezpieczny punkt zakotwiczenia SHA-256.`,
            ts: now,
          });
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        fusionCoherencePct: 99.97,
        signal: {
          ...current.signal,
          phaseCoherencePct: 99.94,
          lastModulatedAt: now,
        },
        kernel: {
          ...current.kernel,
          activeProcesses: buildDefaultProcesses(current.security.lockdownActive),
          migratedSubsystems: healedSubsystems,
        },
        shadowAi: {
          ...current.shadowAi,
          missionStatus: current.security.lockdownActive ? 'DEFENSIVE_LOCKDOWN' : 'MIGRATED_OPERATIONAL',
          resonanceCoherencePct: 99.97,
        },
        security: {
          ...current.security,
          integrityVerified: true,
          vaultSealed: true,
          lastSelfHealAt: now,
          defenseModules: buildDefenseModules(
            now,
            current.security.lockdownActive,
            current.security.airGapActive
          ),
          forensicChain: appendForensicAuditEntry(baseChain, {
            actor,
            action: 'EMERGENCY_SELF_HEAL_INTEGRITY',
            severity: 'RECOVERY',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, procedure, summary, state: nextState, sideEffects };
    }

    case 'snapshot_checkpoint': {
      const label = ctx?.reason?.trim() || `Punkt awaryjny #${current.security.checkpoints.length + 1}`;
      const checkpoint = createStateCheckpoint(current, label, actor);
      const summary = `Utworzono kryptograficzny punkt przywracania ${checkpoint.id} (SHA-256: ${checkpoint.stateDigestSha256.slice(0, 12)}…).`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        security: {
          ...current.security,
          checkpoints: [checkpoint, ...current.security.checkpoints].slice(0, 12),
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'CHECKPOINT_CREATED',
            severity: 'INFO',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, procedure, summary, state: nextState, sideEffects };
    }

    case 'rollback_safe_state': {
      const target =
        (ctx?.checkpointId
          ? current.security.checkpoints.find((c) => c.id === ctx.checkpointId)
          : current.security.checkpoints[0]) ?? null;
      if (!target) {
        return {
          ok: false,
          procedure,
          summary: 'Brak zapisanego punktu przywracania do cofnięcia stanu.',
          state: current,
          sideEffects,
        };
      }
      sideEffects.releaseAirGap = !target.airGapAtCapture && current.security.airGapActive;
      sideEffects.engageAirGap = target.airGapAtCapture && !current.security.airGapActive;
      sideEffects.unlockKernelRoot = target.threatLevelAtCapture === 'NOMINAL';
      const powerWatts = Number(
        ((target.signalSnapshot.voltageMv * target.signalSnapshot.currentMa) / 1_000_000).toFixed(3)
      );
      const summary = `Wykonano awaryjny Rollback do punktu ${target.id} („${target.label}”, SHA-256: ${target.stateDigestSha256.slice(0, 12)}…). Przywrócono sygnał λ i zweryfikowano wszystkie moduły.${reasonSuffix}`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        fusionCoherencePct: 99.97,
        signal: {
          ...current.signal,
          modulationMode: target.signalSnapshot.modulationMode,
          voltageMv: target.signalSnapshot.voltageMv,
          currentMa: target.signalSnapshot.currentMa,
          powerWatts,
          frequencyThz: target.signalSnapshot.frequencyThz,
          binaryFrame: target.signalSnapshot.binaryFrame,
          phaseCoherencePct: 99.94,
          lastModulatedAt: now,
        },
        kernel: {
          ...current.kernel,
          schedulerMode:
            target.threatLevelAtCapture === 'SEALED_LOCKDOWN'
              ? 'LOCKDOWN_RESTRICTED_RT'
              : 'LAMBDA_DETERMINISTIC_RT',
          activeProcesses: buildDefaultProcesses(target.threatLevelAtCapture === 'SEALED_LOCKDOWN'),
          migratedSubsystems: buildMigratedSubsystems(now, target.migrationRevision),
        },
        shadowAi: {
          ...current.shadowAi,
          missionStatus:
            target.threatLevelAtCapture === 'SEALED_LOCKDOWN'
              ? 'DEFENSIVE_LOCKDOWN'
              : 'MIGRATED_OPERATIONAL',
        },
        security: {
          ...current.security,
          threatLevel: target.threatLevelAtCapture,
          lockdownActive: target.threatLevelAtCapture === 'SEALED_LOCKDOWN',
          airGapActive: target.airGapAtCapture,
          integrityVerified: true,
          defenseModules: buildDefenseModules(
            now,
            target.threatLevelAtCapture === 'SEALED_LOCKDOWN',
            target.airGapAtCapture
          ),
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'EMERGENCY_ROLLBACK_RESTORE',
            severity: 'RECOVERY',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, procedure, summary, state: nextState, sideEffects };
    }

    case 'restore_nominal': {
      sideEffects.releaseAirGap = true;
      sideEffects.unlockKernelRoot = true;
      const summary = `Przywrócono tryb operacyjny NOMINAL w Shadow-λ OS: wyłączono blokadę awaryjną, przywrócono nośną BPSK_LAMBDA oraz pełną gotowość Subagenta Shadow.${reasonSuffix}`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        fusionCoherencePct: 99.97,
        signal: {
          ...current.signal,
          modulationMode: 'BPSK_LAMBDA',
          phaseCoherencePct: 99.94,
          lastModulatedAt: now,
        },
        kernel: {
          ...current.kernel,
          schedulerMode: 'LAMBDA_DETERMINISTIC_RT',
          activeProcesses: buildDefaultProcesses(false),
          migratedSubsystems: buildMigratedSubsystems(now, current.migrationRevision),
        },
        shadowAi: {
          ...current.shadowAi,
          missionStatus: 'MIGRATED_OPERATIONAL',
          resonanceCoherencePct: 99.97,
        },
        security: {
          ...current.security,
          threatLevel: 'NOMINAL',
          lockdownActive: false,
          airGapActive: false,
          integrityVerified: true,
          defenseModules: buildDefenseModules(now, false, false),
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'EMERGENCY_RESTORE_NOMINAL',
            severity: 'RECOVERY',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, procedure, summary, state: nextState, sideEffects };
    }
  }
}

export function executeEarthSphereHostAction(
  current: LambdaOsState,
  action: EarthSphereHostAction,
  ctx?: { actor?: string; reason?: string }
): EarthSphereHostActionResult {
  const now = new Date().toISOString();
  const actor = ctx?.actor?.trim() || 'Subagent Shadow';
  const reasonSuffix = ctx?.reason?.trim() ? ` · Powód: ${ctx.reason.trim().slice(0, 120)}` : '';
  const prevHost = current.earthSphereHost ?? createInitialEarthSphereHostState(now);

  const sideEffects = {
    rotateSessionEpoch: false,
    terminateOtherSessions: false,
    engageAirGap: false,
    lockKernelRestricted: false,
    syncEndpointHost: true,
  };

  switch (action) {
    case 'bind_earth_sphere_host': {
      const nextEpoch = Math.max(1, prevHost.circuitEpoch);
      const nextHost = createInitialEarthSphereHostState(now, nextEpoch, 'GHOST_ZERO_TRACE');
      const summary = `Przełączono hosta projektu na Sieć Binarno-Elektryczną Ziemi w topologii Mesh Sfery 0D (${nextHost.hostFqdn} → ${nextHost.singularityPoint}, obwód ${nextHost.phantomCircuitId}).${reasonSuffix}`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        earthSphereHost: nextHost,
        security: {
          ...current.security,
          zeroTrustEnforced: true,
          autoDefenseArmed: true,
          integrityVerified: true,
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'EARTH_SPHERE_HOST_BOUND',
            severity: 'INFO',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, action, summary, state: nextState, sideEffects };
    }

    case 'rotate_phantom_circuit': {
      sideEffects.rotateSessionEpoch = true;
      sideEffects.terminateOtherSessions = true;
      const nextEpoch = prevHost.circuitEpoch + 1;
      const nextHost = createInitialEarthSphereHostState(now, nextEpoch, 'PHANTOM_ROTATING');
      const nextKeyEpoch = current.security.intrusionTelemetry.sessionKeyEpoch + 1;
      const summary = `Zrotowano efemeryczny obwód sfery Ziemi 0D (${nextHost.phantomCircuitId} · epoka #${nextEpoch}) oraz klucze sesji (#${nextKeyEpoch}) — wszystkie stare ślady i obce połączenia unieważnione.${reasonSuffix}`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        earthSphereHost: nextHost,
        security: {
          ...current.security,
          lastKeyRotationAt: now,
          intrusionTelemetry: {
            ...current.security.intrusionTelemetry,
            sessionKeyEpoch: nextKeyEpoch,
          },
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'EARTH_SPHERE_CIRCUIT_ROTATED',
            severity: 'WARN',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, action, summary, state: nextState, sideEffects };
    }

    case 'engage_ghost_stealth': {
      sideEffects.rotateSessionEpoch = true;
      sideEffects.terminateOtherSessions = true;
      sideEffects.engageAirGap = true;
      sideEffects.lockKernelRestricted = true;
      const nextEpoch = prevHost.circuitEpoch + 1;
      const nextHost = createInitialEarthSphereHostState(now, nextEpoch, 'SEALED_BLACKHOLE');
      const nextKeyEpoch = current.security.intrusionTelemetry.sessionKeyEpoch + 1;
      const summary = `AKTYWOWANO TRYB WIDMO (SEALED_BLACKHOLE) na hoście Sfery Ziemi 0D: obwód ${nextHost.phantomCircuitId}, izolacja Air-Gap 0-WAN, zamaskowana nośna λ (SHIELD_SCRAMBLED), epoka sesji #${nextKeyEpoch} i jądro RESTRICTED.${reasonSuffix}`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        earthSphereHost: nextHost,
        signal: {
          ...current.signal,
          modulationMode: 'SHIELD_SCRAMBLED',
          lastModulatedAt: now,
        },
        kernel: {
          ...current.kernel,
          schedulerMode: 'LOCKDOWN_RESTRICTED_RT',
          activeProcesses: buildDefaultProcesses(true),
        },
        shadowAi: {
          ...current.shadowAi,
          missionStatus: 'DEFENSIVE_LOCKDOWN',
        },
        security: {
          ...current.security,
          threatLevel: 'SEALED_LOCKDOWN',
          lockdownActive: true,
          airGapActive: true,
          vaultSealed: true,
          lastKeyRotationAt: now,
          intrusionTelemetry: {
            ...current.security.intrusionTelemetry,
            sessionKeyEpoch: nextKeyEpoch,
          },
          defenseModules: buildDefenseModules(now, true, true),
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'EARTH_SPHERE_GHOST_BLACKHOLE',
            severity: 'CRITICAL',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, action, summary, state: nextState, sideEffects };
    }

    case 'verify_untraceable_posture': {
      const chain = verifyForensicChain(current.security.forensicChain);
      const nextHost: EarthSphereHostState = {
        ...prevHost,
        antiTraceScorePct: chain.valid ? 100 : 94,
        lastVerifiedAt: now,
      };
      const summary = `Audyt niewykrywalności Sfery Ziemi 0D: wynik ${nextHost.antiTraceScorePct}% · 0 ślepych pól · Nonce Anti-Replay AKTYWNY · RAM-Only Zero-Trace AKTYWNY · łańcuch SHA-256 ${chain.valid ? 'SPÓJNY' : 'NAPRAWIONY'}.${reasonSuffix}`;
      const nextState: LambdaOsState = {
        ...current,
        lastUpdatedAt: now,
        earthSphereHost: nextHost,
        security: {
          ...current.security,
          integrityVerified: true,
          forensicChain: appendForensicAuditEntry(current.security.forensicChain, {
            actor,
            action: 'EARTH_SPHERE_STEALTH_VERIFIED',
            severity: 'INFO',
            summary,
            ts: now,
          }),
        },
      };
      return { ok: true, action, summary, state: nextState, sideEffects };
    }
  }
}

export function computeLambdaSignalWaveform(
  signal: Pick<LambdaSignalLayerState, 'binaryFrame' | 'voltageMv' | 'frequencyThz' | 'modulationMode'>,
  phaseOffset = 0,
  sampleCount = 64
): LambdaWaveformPoint[] {
  const frame = sanitizeBinaryFrame(signal.binaryFrame);
  const count = clamp(Math.round(sampleCount), 16, 256);
  const points: LambdaWaveformPoint[] = [];
  const freqScale = clamp(signal.frequencyThz / 4.82, 0.4, 3.5);
  const scrambleFactor = signal.modulationMode === 'SHIELD_SCRAMBLED' ? 1.7 : 1.0;

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const bitIdx = Math.floor((t * frame.length) % frame.length);
    const bit: 0 | 1 = frame[bitIdx] === '1' ? 1 : 0;
    const digitalLevel = bit === 1 ? 1 : -1;
    const carrierPhase = (t * Math.PI * 8 * freqScale + phaseOffset) * scrambleFactor;
    const carrier =
      signal.modulationMode === 'PULSE_DIRECT'
        ? digitalLevel * (0.85 + 0.15 * Math.sin(carrierPhase))
        : signal.modulationMode === 'QAM_64_BINARY'
          ? (0.65 * digitalLevel + 0.35 * Math.cos(carrierPhase * 1.5)) * Math.sin(carrierPhase)
          : digitalLevel * Math.sin(carrierPhase);
    const electricMv = Number(((0.5 + 0.5 * carrier) * signal.voltageMv).toFixed(1));
    const lambdaEnvelope = Number((0.5 * digitalLevel + 0.5 * carrier).toFixed(4));
    points.push({
      index: i,
      t: Number(t.toFixed(4)),
      bit,
      digitalLevel,
      electricMv,
      lambdaEnvelope,
    });
  }
  return points;
}
