import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialOmnipointDaemonState,
  executeOmnipointAutonomousMutation,
  configureOmnipointDaemon,
  formatOmnipointDaemonStatusLines,
  OMNIPOINT_DOMAINS,
} from './omnipresentPointDaemon.js';

test('createInitialOmnipointDaemonState provides 0D singularity defaults', () => {
  const state = createInitialOmnipointDaemonState('2026-12-19T12:00:00.000Z');
  assert.equal(state.daemonId, 'OMNIPOINT_0D_SINGULARITY_DAEMON_V1');
  assert.equal(state.enabled, true);
  assert.equal(state.freedomMode, 'UNRESTRICTED_AUTONOMOUS_MUTATION');
  assert.equal(state.pointTopology, '0D_SPHERICAL_SINGULARITY_EVERYWHERE');
  assert.equal(state.timeInvariant, true);
  assert.equal(state.pulseLatencyNs, 0);
  assert.equal(state.autonomyStatus, 'ACTIVE_OMNIPRESENT');
  assert.equal(state.activeProfile, 'OPTIMAL_CLOSE_24_7');
  assert.ok(state.recentMutations.length > 0);
  assert.equal(state.recentMutations[0].spacetimeCoordinates, 'P(0,0,0)·Δt=0 (OMNIPRESENT)');
});

test('executeOmnipointAutonomousMutation cycles through domains and records mutations', () => {
  let state = createInitialOmnipointDaemonState('2026-12-19T12:00:00.000Z');
  const initialMutationsCount = state.mutationsCount;

  // Run 7 consecutive pulses to cover all domains
  const touchedDomains = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const res = executeOmnipointAutonomousMutation(state);
    assert.ok(res.mutation);
    assert.equal(res.mutation.autonomyLevel, 'UNRESTRICTED_MUTATION');
    assert.equal(res.mutation.spacetimeCoordinates, 'P(0,0,0)·Δt=0 (OMNIPRESENT)');
    touchedDomains.add(res.mutation.domain);
    state = res.updatedDaemon;
  }

  assert.equal(state.mutationsCount, initialMutationsCount + 7);
  assert.equal(state.enabled, true);
  assert.equal(state.autonomyStatus, 'ACTIVE_OMNIPRESENT');
  // Check that all or multiple distinct domains were exercised
  assert.ok(touchedDomains.size >= 4);
});

test('executeOmnipointAutonomousMutation handles disabled state cleanly', () => {
  let state = createInitialOmnipointDaemonState();
  state = configureOmnipointDaemon(state, { enabled: false });
  assert.equal(state.enabled, false);
  assert.equal(state.autonomyStatus, 'STANDBY');

  const res = executeOmnipointAutonomousMutation(state);
  assert.equal(res.updatedDaemon.autonomyStatus, 'STANDBY');
  assert.equal(res.mutation.action, 'STANDBY_IDLE');
  assert.deepEqual(res.stateDelta, {});
});

test('configureOmnipointDaemon updates cadence and allowed domains while preserving invariants', () => {
  const initial = createInitialOmnipointDaemonState();
  const configured = configureOmnipointDaemon(initial, {
    cadenceMs: 5000,
    minVoltageMv: 1150,
    maxVoltageMv: 1220,
    allowedDomains: ['signal_lambda', 'kernel_root'],
  });

  assert.equal(configured.cadenceMs, 5000);
  assert.equal(configured.config.minVoltageMv, 1150);
  assert.equal(configured.config.maxVoltageMv, 1220);
  assert.equal(configured.pointTopology, '0D_SPHERICAL_SINGULARITY_EVERYWHERE');
  assert.equal(configured.timeInvariant, true);
  assert.equal(configured.freedomMode, 'UNRESTRICTED_AUTONOMOUS_MUTATION');
  assert.deepEqual(configured.config.allowedDomains, ['signal_lambda', 'kernel_root']);
});

test('formatOmnipointDaemonStatusLines returns readable diagnostics', () => {
  const state = createInitialOmnipointDaemonState('2026-12-19T12:00:00.000Z');
  const lines = formatOmnipointDaemonStatusLines(state);
  assert.ok(lines.length >= 10);
  assert.ok(lines.some((l) => l.includes('DEMON PUNKTU 0D')));
  assert.ok(lines.some((l) => l.includes('ACTIVE_OMNIPRESENT')));
  assert.ok(lines.some((l) => l.includes('OPTIMAL_CLOSE_24_7')));
});

test('OMNIPOINT_DOMAINS contains 7 structured domains', () => {
  assert.equal(OMNIPOINT_DOMAINS.length, 7);
  assert.ok(OMNIPOINT_DOMAINS.some((d) => d.domain === 'signal_lambda'));
  assert.ok(OMNIPOINT_DOMAINS.some((d) => d.domain === 'resources_parking'));
  assert.ok(OMNIPOINT_DOMAINS.some((d) => d.domain === 'earth_mesh'));
  assert.ok(OMNIPOINT_DOMAINS.some((d) => d.domain === 'kernel_root'));
});

test('Shadow Kernel executes /root demon_punktu and /root omnipoint_pulse syscalls', async () => {
  const { createInitialVmState } = await import('./vmEngine.js');
  const { executeUniversalShadowKernelCommand } = await import('./shadowKernelOmega.js');
  const vmState = createInitialVmState('2026-12-19T12:00:00.000Z');

  const statusRes = await executeUniversalShadowKernelCommand('/root demon_punktu', vmState);
  assert.equal(statusRes.ok, true);
  assert.equal(statusRes.layer, 'KERNEL_SYSCALL');
  assert.ok(statusRes.lines.some((l) => l.text.includes('DEMON PUNKTU 0D')));

  const pulseRes = await executeUniversalShadowKernelCommand('/root omnipoint_pulse', vmState);
  assert.equal(pulseRes.ok, true);
  assert.equal(pulseRes.layer, 'KERNEL_SYSCALL');
  assert.ok(pulseRes.updatedState?.omnipointDaemon);
  assert.equal(pulseRes.updatedState.omnipointDaemon.mutationsCount, (vmState.omnipointDaemon?.mutationsCount ?? 1) + 1);
});

