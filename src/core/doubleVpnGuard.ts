import type {
  DoubleVpnPatch,
  DoubleVpnPolicyState,
  VmTransmissionState,
  VpnConnectionMode,
  VpnProtocol,
} from '../types/transmission';

const ENDPOINT_REGEX = /^[a-zA-Z0-9.-]+:\d{1,5}$/;
const VALID_MODES = new Set<VpnConnectionMode>(['double-vpn', 'single-vpn', 'direct']);
const VALID_PROTOCOLS = new Set<VpnProtocol>(['WireGuard', 'OpenVPN-DCO']);

export function createInitialDoubleVpnPolicy(
  nowIso = new Date().toISOString()
): DoubleVpnPolicyState {
  return {
    enforceDoubleVpnOnly: true,
    requestedMode: 'double-vpn',
    hop1: {
      id: 'hop1',
      name: 'Hop 1 · Earth-Sphere 0D Entry Relay',
      protocol: 'WireGuard',
      endpoint: 'earth-sphere-entry-0d.mesh.internal:51820',
      cipher: 'ChaCha20-Poly1305',
      connected: true,
      latencyMs: 6,
    },
    hop2: {
      id: 'hop2',
      name: 'Hop 2 · Earth-Sphere 0D Ghost Exit',
      protocol: 'WireGuard',
      endpoint: 'earth-sphere-exit-0d.mesh.internal:51820',
      cipher: 'ChaCha20-Poly1305',
      connected: true,
      latencyMs: 9,
    },
    tunnelActive: true,
    killSwitchEngaged: false,
    blockReason: null,
    blockedAttemptsCount: 0,
    lastVerifiedAt: nowIso,
  };
}

export function evaluateDoubleVpnGate(policy: DoubleVpnPolicyState): {
  allowed: boolean;
  reason: string | null;
} {
  if (policy.requestedMode !== 'double-vpn') {
    const modeLabel =
      policy.requestedMode === 'direct'
        ? 'połączenie bezpośrednie (bez VPN)'
        : 'pojedynczy VPN (single-hop)';
    return {
      allowed: false,
      reason: `Reguła Double VPN Only zablokowała ${modeLabel}. Dozwolone jest wyłącznie dwuskokowe połączenie Double VPN.`,
    };
  }

  if (!policy.hop1.connected || !policy.hop2.connected) {
    const missing = !policy.hop1.connected && !policy.hop2.connected
      ? 'oba węzły (Hop 1 i Hop 2)'
      : !policy.hop1.connected
        ? 'węzeł wejściowy (Hop 1)'
        : 'węzeł wyjściowy (Hop 2)';
    return {
      allowed: false,
      reason: `Kill Switch aktywny: rozłączono ${missing}. Transmisja wymaga obu aktywnych tuneli Double VPN.`,
    };
  }

  if (
    policy.hop1.endpoint.trim().toLowerCase() ===
    policy.hop2.endpoint.trim().toLowerCase()
  ) {
    return {
      allowed: false,
      reason:
        'Reguła Double VPN Only: Hop 1 i Hop 2 muszą wskazywać na dwa różne serwery VPN.',
    };
  }

  return { allowed: true, reason: null };
}

export function applyDoubleVpnPatch(
  state: VmTransmissionState,
  patch: DoubleVpnPatch,
  nowIso = new Date().toISOString()
): { ok: true; state: VmTransmissionState; logMessage: string; blocked: boolean } | { ok: false; error: string } {
  const cur = state.doubleVpn;

  if (patch.restoreDoubleVpn) {
    const restored: DoubleVpnPolicyState = {
      ...cur,
      enforceDoubleVpnOnly: true,
      requestedMode: 'double-vpn',
      hop1: { ...cur.hop1, connected: true },
      hop2: { ...cur.hop2, connected: true },
      tunnelActive: true,
      killSwitchEngaged: false,
      blockReason: null,
      lastVerifiedAt: nowIso,
    };
    const gate = evaluateDoubleVpnGate(restored);
    const finalPolicy: DoubleVpnPolicyState = {
      ...restored,
      tunnelActive: gate.allowed,
      killSwitchEngaged: !gate.allowed,
      blockReason: gate.reason,
    };
    const msg = gate.allowed
      ? `Przywrócono pełny tunel Double VPN (${finalPolicy.hop1.endpoint} -> ${finalPolicy.hop2.endpoint}).`
      : gate.reason ?? 'Nie udało się przywrócić tunelu Double VPN.';
    return {
      ok: true,
      blocked: !gate.allowed,
      logMessage: msg,
      state: {
        ...state,
        doubleVpn: finalPolicy,
      },
    };
  }

  const nextHop1 = { ...cur.hop1 };
  const nextHop2 = { ...cur.hop2 };
  let nextMode: VpnConnectionMode = cur.requestedMode;

  if (patch.requestedMode !== undefined) {
    if (!VALID_MODES.has(patch.requestedMode)) {
      return { ok: false, error: 'Nieprawidłowy tryb połączenia VPN.' };
    }
    nextMode = patch.requestedMode;
  }

  for (const [key, target] of [
    ['hop1', nextHop1],
    ['hop2', nextHop2],
  ] as const) {
    const hopPatch = patch[key];
    if (!hopPatch) continue;
    if (hopPatch.name !== undefined) {
      if (typeof hopPatch.name !== 'string') return { ok: false, error: 'Nieprawidłowa nazwa VPN.' };
      const name = hopPatch.name.trim();
      if (!name || name.length > 64) {
        return { ok: false, error: `Nazwa ${key.toUpperCase()} musi mieć 1–64 znaki.` };
      }
      target.name = name;
    }
    if (hopPatch.protocol !== undefined) {
      if (!VALID_PROTOCOLS.has(hopPatch.protocol)) {
        return { ok: false, error: 'Dozwolone protokoły VPN: WireGuard lub OpenVPN-DCO.' };
      }
      target.protocol = hopPatch.protocol;
      target.cipher =
        hopPatch.protocol === 'WireGuard' ? 'ChaCha20-Poly1305' : 'AES-256-GCM';
    }
    if (hopPatch.endpoint !== undefined) {
      if (typeof hopPatch.endpoint !== 'string') return { ok: false, error: 'Nieprawidłowy endpoint VPN.' };
      const ep = hopPatch.endpoint.trim();
      if (!ENDPOINT_REGEX.test(ep) || Number(ep.split(':').pop()) < 1 || Number(ep.split(':').pop()) > 65535) {
        return {
          ok: false,
          error: `Endpoint ${key.toUpperCase()} musi mieć format host:port (np. ch-zrh-01.vpn.internal:51820).`,
        };
      }
      target.endpoint = ep;
    }
    if (hopPatch.connected !== undefined) {
      if (typeof hopPatch.connected !== 'boolean') {
        return { ok: false, error: 'Status VPN musi być wartością logiczną.' };
      }
      target.connected = hopPatch.connected;
    }
  }

  const candidate: DoubleVpnPolicyState = {
    ...cur,
    enforceDoubleVpnOnly: true,
    requestedMode: nextMode,
    hop1: nextHop1,
    hop2: nextHop2,
    lastVerifiedAt: nowIso,
  };

  const gate = evaluateDoubleVpnGate(candidate);
  const blocked = !gate.allowed;

  const finalPolicy: DoubleVpnPolicyState = {
    ...candidate,
    tunnelActive: gate.allowed,
    killSwitchEngaged: blocked,
    blockReason: gate.reason,
    blockedAttemptsCount: cur.blockedAttemptsCount + (blocked ? 1 : 0),
  };

  const logMessage = blocked
    ? gate.reason ?? 'Zablokowano połączenie niezgodne z regułą Double VPN Only.'
    : `Zweryfikowano tunel Double VPN: ${nextHop1.protocol} (${nextHop1.endpoint}) -> ${nextHop2.protocol} (${nextHop2.endpoint}).`;

  return {
    ok: true,
    blocked,
    logMessage,
    state: {
      ...state,
      doubleVpn: finalPolicy,
    },
  };
}

export function recordDoubleVpnBlockedAttempt(
  state: VmTransmissionState,
  actionLabel: string,
  nowIso = new Date().toISOString()
): { state: VmTransmissionState; reason: string } {
  const gate = evaluateDoubleVpnGate(state.doubleVpn);
  const reason =
    gate.reason ??
    'Zablokowano operację — wymagane jest aktywne połączenie Double VPN.';

  return {
    reason,
    state: {
      ...state,
      doubleVpn: {
        ...state.doubleVpn,
        tunnelActive: false,
        killSwitchEngaged: true,
        blockReason: reason,
        blockedAttemptsCount: state.doubleVpn.blockedAttemptsCount + 1,
        lastVerifiedAt: nowIso,
      },
      eventLog: [
        {
          id: `sec-${Date.now().toString(36)}`,
          ts: nowIso,
          level: 'error' as const,
          category: 'security' as const,
          message: `Double VPN Kill Switch zablokował "${actionLabel}": ${reason}`,
        },
        ...state.eventLog,
      ].slice(0, 100),
    },
  };
}
