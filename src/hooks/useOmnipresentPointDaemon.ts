/**
 * Client-Side Omnipresent 0D Point Daemon Hook
 *
 * Implements the continuous, autonomous heartbeat loop for Linux_Shadow_SI_VM.
 * Operates across all spacetime coordinates invariant to physical constraints (0 ns latency,
 * zero-dimensional point P=(0,0,0) everywhere simultaneously).
 */

import { useCallback, useEffect, useRef } from 'react';
import {
  OmnipointDaemonConfig,
  OmnipointDaemonState,
  OmnipointDomainKind,
  OmnipointMutationRecord,
  VmTransmissionState,
  WsClientMessage,
} from '../types/transmission';
import {
  configureOmnipointDaemon,
  createInitialOmnipointDaemonState,
  executeOmnipointAutonomousMutation,
} from '../core/omnipresentPointDaemon';
import { shieldFetch } from '../core/clientShieldSession';

export interface UseOmnipresentPointDaemonProps {
  state: VmTransmissionState;
  updateState: (updater: (prev: VmTransmissionState) => VmTransmissionState) => void;
  sendWsMessage?: (msg: WsClientMessage) => void;
}

export interface UseOmnipresentPointDaemonReturn {
  daemon: OmnipointDaemonState;
  isOmnipresentActive: boolean;
  triggerPulse: () => void;
  toggleDaemon: (enable?: boolean) => void;
  updateConfig: (patch: Partial<OmnipointDaemonConfig>) => void;
  recentMutations: OmnipointMutationRecord[];
  lastMutation: OmnipointMutationRecord | null;
}

export function useOmnipresentPointDaemon({
  state,
  updateState,
  sendWsMessage,
}: UseOmnipresentPointDaemonProps): UseOmnipresentPointDaemonReturn {
  const daemon = state.omnipointDaemon ?? createInitialOmnipointDaemonState(state.lastSyncedAt);
  const daemonRef = useRef<OmnipointDaemonState>(daemon);
  daemonRef.current = daemon;

  const stateRef = useRef<VmTransmissionState>(state);
  stateRef.current = state;

  const isEnabled = daemon.enabled;
  const cadenceMs = Math.max(3000, daemon.config.cadenceMs || 12000);

  // Core mutation execution runner
  const runMutationCycle = useCallback(() => {
    const currentDaemon = daemonRef.current;
    if (!currentDaemon.enabled) return;

    const nowIso = new Date().toISOString();
    const currentState = stateRef.current;
    const { updatedDaemon, mutation, stateDelta } = executeOmnipointAutonomousMutation(
      currentDaemon,
      currentState,
      nowIso
    );

    updateState((prev) => {
      const next: VmTransmissionState = {
        ...prev,
        omnipointDaemon: updatedDaemon,
        lastSyncedAt: nowIso,
      };

      // Apply physical/mathematical state delta to system domains
      if (stateDelta.voltageMv !== undefined && next.lambdaOs?.signal) {
        next.lambdaOs = {
          ...next.lambdaOs,
          signal: {
            ...next.lambdaOs.signal,
            voltageMv: stateDelta.voltageMv,
            frequencyThz: stateDelta.frequencyThz ?? next.lambdaOs.signal.frequencyThz,
            phaseCoherencePct: Math.min(100, (next.lambdaOs.signal.phaseCoherencePct || 99.8) + (stateDelta.coherencePctDelta || 0.1)),
            lastModulatedAt: nowIso,
          },
        };
      }

      if (stateDelta.parkingDefragExecuted && next.resources?.smartParking) {
        next.resources = {
          ...next.resources,
          smartParking: {
            ...next.resources.smartParking,
            fragmentationPercent: 0,
            lastDefragAt: nowIso,
            smartGuidanceMessage: 'Autonomiczny defrag 0D: 100% spójności pamięci i slotów vCPU bez przestoju.',
          },
        };
      }

      if (stateDelta.phantomRotated && next.hamachiSphericalMesh) {
        next.hamachiSphericalMesh = {
          ...next.hamachiSphericalMesh,
          lastPulseAt: nowIso,
          lastPulseSummary: 'Punkt 0D: Rotacja obwodów widmowych w sferze Ziemi wykonana. Śledzenie = 0%.',
          coherencePct: 100,
        };
      }

      // Add a concise system console log
      const consoleLog = `[DEMON 0D · SHADOW] ${mutation.action}: ${mutation.deltaSummary}`;
      next.consoleLines = [
        ...(next.consoleLines || []).slice(-80),
        {
          id: `con-daemon-${Date.now()}`,
          ts: nowIso,
          stream: 'stdout',
          text: consoleLog,
        },
      ];

      return next;
    });

    // Notify backend pulse endpoint if available in background
    void shieldFetch('/api/daemon/omnipoint/pulse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lastAction: mutation.action,
        domain: mutation.domain,
        deltaSummary: mutation.deltaSummary,
      }),
    }).catch(() => {});
  }, [updateState]);

  // Autonomous interval timer
  useEffect(() => {
    if (!isEnabled) return;
    const interval = setInterval(() => {
      runMutationCycle();
    }, cadenceMs);

    return () => clearInterval(interval);
  }, [isEnabled, cadenceMs, runMutationCycle]);

  // Instant manual pulse trigger
  const triggerPulse = useCallback(() => {
    runMutationCycle();
  }, [runMutationCycle]);

  // Enable/disable toggle
  const toggleDaemon = useCallback(
    (enable?: boolean) => {
      const nextEnable = enable !== undefined ? enable : !daemonRef.current.enabled;
      const patched = configureOmnipointDaemon(daemonRef.current, { enabled: nextEnable });
      updateState((prev) => ({
        ...prev,
        omnipointDaemon: patched,
      }));

      if (sendWsMessage) {
        sendWsMessage({
          type: 'daemon:omnipoint-config',
          patch: { enabled: nextEnable },
        });
      }

      void shieldFetch('/api/daemon/omnipoint/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextEnable }),
      }).catch(() => {});
    },
    [sendWsMessage, updateState]
  );

  // Configuration patch updater
  const updateConfig = useCallback(
    (patch: Partial<OmnipointDaemonConfig>) => {
      const patched = configureOmnipointDaemon(daemonRef.current, patch);
      updateState((prev) => ({
        ...prev,
        omnipointDaemon: patched,
      }));

      if (sendWsMessage) {
        sendWsMessage({
          type: 'daemon:omnipoint-config',
          patch,
        });
      }

      void shieldFetch('/api/daemon/omnipoint/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }).catch(() => {});
    },
    [sendWsMessage, updateState]
  );

  const recentMutations = daemon.recentMutations || [];
  const lastMutation = recentMutations.length > 0 ? recentMutations[0] : null;

  return {
    daemon,
    isOmnipresentActive: isEnabled,
    triggerPulse,
    toggleDaemon,
    updateConfig,
    recentMutations,
    lastMutation,
  };
}
