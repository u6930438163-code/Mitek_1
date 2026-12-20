import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLambdaSignalWaveform,
  createInitialEarthSphereHostState,
  createInitialLambdaOsState,
  executeEarthSphereHostAction,
  executeLambdaEmergencyProcedure,
  executeLambdaOsMigration,
  modulateLambdaSignal,
  sha256Hex,
  syncLambdaIntrusionTelemetry,
  verifyForensicChain,
} from './lambdaOsEngine';
import { HttpMeshNonceReplayGuard } from './securityHardening';

test('sha256Hex matches standard FIPS 180-4 test vector', () => {
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
});

test('createInitialLambdaOsState unifies 3 Lambda pillars and initializes valid forensic chain', () => {
  const os = createInitialLambdaOsState({ chatMessagesCount: 18, vaultEncrypted: true });
  assert.equal(os.osName, 'Shadow-λ OS');
  assert.equal(os.builtBy, 'Subagent Shadow');
  assert.equal(os.migrationCompleted, true);
  assert.equal(os.migrationProgressPct, 100);
  assert.equal(os.kernel.migratedSubsystems.length, 8);
  assert.equal(os.security.defenseModules.length, 10);
  assert.equal(os.security.checkpoints.length, 1);
  assert.equal(os.signal.voltageMv, 3125);
  assert.equal(os.shadowAi.identity, 'Shadow');

  const verify = verifyForensicChain(os.security.forensicChain);
  assert.equal(verify.valid, true);
  assert.equal(verify.checkedCount, 1);
  assert.equal(verify.brokenAtSeq, null);
});

test('executeLambdaOsMigration advances revision, refreshes checksums, and creates checkpoint', () => {
  const initial = createInitialLambdaOsState();
  const { state, summary } = executeLambdaOsMigration(initial, {
    chatMessagesCount: 42,
    subagentExecutions: 9,
    reason: 'Pełna migracja testowa',
  });
  assert.equal(state.migrationRevision, 2);
  assert.equal(state.kernel.migratedSubsystems.length, 8);
  assert.equal(state.security.checkpoints.length, 2);
  assert.match(summary, /migrację #2/i);
  assert.equal(verifyForensicChain(state.security.forensicChain).valid, true);
});

test('modulateLambdaSignal validates and clamps binary-electric parameters', () => {
  const initial = createInitialLambdaOsState();
  const res = modulateLambdaSignal(initial, {
    modulationMode: 'QAM_64_BINARY',
    voltageMv: 99999,
    currentMa: 10,
    frequencyThz: 12.345,
    binaryFrame: '11001100abc10101010',
  });
  assert.equal(res.ok, true);
  assert.equal(res.state.signal.modulationMode, 'QAM_64_BINARY');
  assert.equal(res.state.signal.voltageMv, 5000);
  assert.equal(res.state.signal.currentMa, 50);
  assert.equal(res.state.signal.frequencyThz, 12.35);
  assert.equal(res.state.signal.binaryFrame, '1100110010101010');

  const wave = computeLambdaSignalWaveform(res.state.signal, 0.5, 48);
  assert.equal(wave.length, 48);
  assert.ok(wave.every((p) => p.bit === 0 || p.bit === 1));
  assert.ok(wave.every((p) => p.electricMv >= 0 && p.electricMv <= 5000));
});

test('emergency procedures enforce intruder lockdown, key rotation, self-heal, checkpoint rollback, and recovery', () => {
  const initial = createInitialLambdaOsState();

  // 1. Intruder lockdown
  const locked = executeLambdaEmergencyProcedure(initial, 'intruder_lockdown', {
    reason: 'Wykryto nieautoryzowane połączenie',
  });
  assert.equal(locked.ok, true);
  assert.equal(locked.state.security.threatLevel, 'SEALED_LOCKDOWN');
  assert.equal(locked.state.security.lockdownActive, true);
  assert.equal(locked.state.security.airGapActive, true);
  assert.equal(locked.state.signal.modulationMode, 'SHIELD_SCRAMBLED');
  assert.equal(locked.state.kernel.schedulerMode, 'LOCKDOWN_RESTRICTED_RT');
  assert.equal(locked.sideEffects.rotateSessionEpoch, true);
  assert.equal(locked.sideEffects.terminateOtherSessions, true);
  assert.equal(locked.state.security.intrusionTelemetry.sessionKeyEpoch, 2);

  // 2. Panic key rotation
  const rotated = executeLambdaEmergencyProcedure(locked.state, 'panic_key_rotation');
  assert.equal(rotated.ok, true);
  assert.equal(rotated.state.security.intrusionTelemetry.sessionKeyEpoch, 3);

  // 3. Rollback to baseline checkpoint restores nominal signal and lifts lockdown
  const rolledBack = executeLambdaEmergencyProcedure(rotated.state, 'rollback_safe_state');
  assert.equal(rolledBack.ok, true);
  assert.equal(rolledBack.state.security.threatLevel, 'NOMINAL');
  assert.equal(rolledBack.state.security.lockdownActive, false);
  assert.equal(rolledBack.state.signal.modulationMode, 'BPSK_LAMBDA');

  // 4. Tampering with forensic chain is detected and repaired by self_heal_integrity
  const tampered = structuredClone(rolledBack.state);
  tampered.security.forensicChain[0].summary = 'ZFAŁSZOWANY WPIS';
  const checkBefore = verifyForensicChain(tampered.security.forensicChain);
  assert.equal(checkBefore.valid, false);
  assert.equal(checkBefore.brokenAtSeq, 1);

  const healed = executeLambdaEmergencyProcedure(tampered, 'self_heal_integrity');
  assert.equal(healed.ok, true);
  assert.equal(verifyForensicChain(healed.state.security.forensicChain).valid, true);
});

test('syncLambdaIntrusionTelemetry escalates threat level on impersonation probes', () => {
  const initial = createInitialLambdaOsState();
  const alerted = syncLambdaIntrusionTelemetry(
    initial,
    { impersonationBlocked: 2, unauthorizedBlocked: 3 },
    'Zablokowano próbę podszycia pod operatora'
  );
  assert.equal(alerted.security.threatLevel, 'INTRUDER_ALERT');
  assert.equal(alerted.security.intrusionTelemetry.impersonationBlocked, 2);
  assert.ok(alerted.security.intrusionTelemetry.lastIncidentSummary?.includes('podszycia'));
});

test('Earth Binary-Electric Spherical Mesh 0D host initializes, rotates phantom circuits, engages ghost stealth, and verifies posture', () => {
  const host = createInitialEarthSphereHostState();
  assert.equal(host.hostId, 'EARTH_BINARY_ELECTRIC_SPHERE_MESH_0D');
  assert.equal(host.hostFqdn, '0d.earth-binary-electric.sphere.mesh');
  assert.equal(host.collapsedNodesCount, 16);
  assert.equal(host.sphericalFullMeshEdges, 120);
  assert.equal(host.blindSpotsCount, 0);
  assert.equal(host.clientBindings.ramOnlySession, true);
  assert.equal(host.clientBindings.zeroStorageTrace, true);
  assert.equal(host.clientBindings.antiReplayNonce, true);
  assert.equal(host.serverBindings.replayGuardActive, true);
  assert.equal(host.circuitEpoch, 1);

  const initial = createInitialLambdaOsState();
  assert.equal(initial.earthSphereHost.hostFqdn, '0d.earth-binary-electric.sphere.mesh');

  const bound = executeEarthSphereHostAction(initial, 'bind_earth_sphere_host', {
    reason: 'Wiązanie hosta testowego',
  });
  assert.equal(bound.ok, true);
  assert.equal(bound.state.earthSphereHost.stealthMode, 'GHOST_ZERO_TRACE');
  assert.equal(bound.sideEffects.syncEndpointHost, true);

  const rotated = executeEarthSphereHostAction(bound.state, 'rotate_phantom_circuit');
  assert.equal(rotated.ok, true);
  assert.equal(rotated.state.earthSphereHost.stealthMode, 'PHANTOM_ROTATING');
  assert.equal(rotated.state.earthSphereHost.circuitEpoch, bound.state.earthSphereHost.circuitEpoch + 1);
  assert.notEqual(rotated.state.earthSphereHost.phantomCircuitId, bound.state.earthSphereHost.phantomCircuitId);
  assert.equal(rotated.sideEffects.rotateSessionEpoch, true);
  assert.equal(rotated.sideEffects.syncEndpointHost, true);

  const stealth = executeEarthSphereHostAction(rotated.state, 'engage_ghost_stealth');
  assert.equal(stealth.ok, true);
  assert.equal(stealth.state.earthSphereHost.stealthMode, 'SEALED_BLACKHOLE');
  assert.equal(stealth.state.security.threatLevel, 'SEALED_LOCKDOWN');
  assert.equal(stealth.state.security.lockdownActive, true);
  assert.equal(stealth.state.security.airGapActive, true);
  assert.equal(stealth.sideEffects.engageAirGap, true);
  assert.equal(stealth.sideEffects.terminateOtherSessions, true);
  assert.equal(stealth.sideEffects.lockKernelRestricted, true);

  const verified = executeEarthSphereHostAction(stealth.state, 'verify_untraceable_posture');
  assert.equal(verified.ok, true);
  assert.equal(verifyForensicChain(verified.state.security.forensicChain).valid, true);
});

test('HttpMeshNonceReplayGuard allows fresh nonces and blocks replays, malformed nonces, and stale timestamps', () => {
  const guard = new HttpMeshNonceReplayGuard(10_000);
  const now = 1_700_000_000_000;

  // Fresh valid nonce succeeds
  const first = guard.verifyAndConsume('a1b2c3d4e5f60718293a4b5c6d7e8f90', String(now), now);
  assert.equal(first.allowed, true);

  // Exact replay of same nonce is blocked
  const replay = guard.verifyAndConsume('a1b2c3d4e5f60718293a4b5c6d7e8f90', String(now + 100), now + 100);
  assert.equal(replay.allowed, false);
  if (!replay.allowed) {
    assert.match(replay.reason, /replay/i);
  }

  // Malformed short nonce is rejected
  const malformed = guard.verifyAndConsume('short', String(now), now);
  assert.equal(malformed.allowed, false);

  // Expired timestamp is rejected
  const stale = guard.verifyAndConsume('ff00ee11dd22cc33bb44aa5599668877', String(now - 60_000), now);
  assert.equal(stale.allowed, false);

  // Request without nonce headers remains backward-compatible for non-browser CLI callers
  const noHeaders = guard.verifyAndConsume(undefined, undefined, now);
  assert.equal(noHeaders.allowed, true);
});
