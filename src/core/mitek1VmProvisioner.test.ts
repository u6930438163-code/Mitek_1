import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialVmState } from './vmEngine';
import { BUILT_IN_CHAT_MODEL } from './vllmHybrid';
import { applyLinuxVmAutonomyAndMitek1Admin } from './linuxVmAutonomyGovernance';
import {
  createMitek1WelcomeMessage,
  hasLegacyLinuxShadowVmTraces,
  hasLegacyShadowChatLeak,
  isMitek1LinuxSiVm,
  provisionNewMitek1VmState,
  purgeLegacyLinuxShadowVmFromState,
  sanitizeMitek1VmName,
} from './mitek1VmProvisioner';
import { processNikolaChatMessage } from './nikolaChat';

test('provisionNewMitek1VmState creates and connects a Linux + AI VM on spaceship Mitek_1 with 24/7 autonomy and full admin', () => {
  const base = createInitialVmState('2026-12-19T17:00:00.000Z');
  const provisioned = provisionNewMitek1VmState(base, {
    vmName: 'Mitek1 Custom Linux!!',
    vcpu: 16,
    ramGb: 48,
    vramGb: 36,
    resetChat: true,
    nowIso: '2026-12-19T17:08:00.000Z',
  });

  assert.equal(sanitizeMitek1VmName('Mitek1 Custom Linux!!'), 'Mitek1_Custom_Linux');
  assert.equal(isMitek1LinuxSiVm(base), false);
  assert.equal(isMitek1LinuxSiVm(provisioned), true);
  assert.equal(provisioned.powerState, 'RUNNING');
  assert.equal(provisioned.endpoint.stationName, 'Mitek_1');
  assert.equal(provisioned.endpoint.vmName, 'Mitek1_Custom_Linux');
  assert.equal(provisioned.vllmHybrid.primary.vllmModel, BUILT_IN_CHAT_MODEL);
  assert.equal(provisioned.kernelRoot?.unlocked, true);
  assert.equal(provisioned.linuxVmAutonomy?.enabled, true);
  assert.equal(provisioned.linuxVmAutonomy?.adminPrivilegesVm, true);
  assert.equal(provisioned.linuxVmAutonomy?.adminPrivilegesMitek1, true);
  assert.equal(provisioned.linuxVmAutonomy?.mitek1InfrastructureManaged, true);
  assert.equal(provisioned.linuxVmAutonomy?.commandAuthority, 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER');
  assert.ok(provisioned.linuxVmAutonomy?.continuousMission?.includes('Mitek_1'));
  assert.equal(provisioned.omnipointDaemon?.enabled, true);
  assert.equal(provisioned.chatMessages.length, 1);
  assert.equal(provisioned.chatMessages[0]?.senderName, 'Mitek_1 SI · Mitek1_Custom_Linux');
  assert.ok(!provisioned.chatMessages[0]?.senderName?.includes('Shadow'));
  assert.ok(provisioned.chatMessages[0]?.content.includes('Mitek_1'));
  assert.ok(provisioned.chatMessages[0]?.content.includes(BUILT_IN_CHAT_MODEL));
  assert.equal(hasLegacyShadowChatLeak(provisioned.chatMessages), false);
  assert.equal(hasLegacyLinuxShadowVmTraces(provisioned), false);
});

test('purgeLegacyLinuxShadowVmFromState removes Linux_Shadow_SI_VM, VM_Shadow_01, and VM_Shadow_02 and preserves ship command', () => {
  const base = createInitialVmState('2026-12-19T17:00:00.000Z');
  const withMitekEndpoint = {
    ...base,
    endpoint: {
      ...base.endpoint,
      stationName: 'Mitek_1',
      vmName: 'Mitek1_Linux_SI_VM',
    },
    fleet: {
      ...base.fleet,
      assets: [
        ...base.fleet.assets,
        {
          ...base.fleet.assets[0],
          id: 'ship-mitek-1',
          kind: 'ship' as const,
          name: 'Mitek_1',
          callsign: 'MITEK-1',
          role: 'Statek główny · Linux_Shadow_SI_VM & AEGIS-2',
          status: 'NOMINAL' as const,
          hullIntegrity: 100,
          reactorOutputPct: 100,
          position: { x: 1, y: 0, z: 0 },
          velocityKms: 0,
          orbitLabel: 'Orbita Ziemska',
          lastScan: {
            scanId: 'scan-legacy-1',
            assetId: 'ship-mitek-1',
            scannedAt: '2026-12-19T17:00:00.000Z',
            routedNodeId: 'orbital_station' as const,
            routedNodeLabel: 'Mitek_1',
            usedFallback: false,
            mcpTool: 'telemetry.scan',
            sshRoute: 'root@mitek-1.binary-hyperspace.internal:2222',
            latencyMs: 1,
            signalToNoiseDb: 42,
            radiationMsvH: 0.01,
            thermalSignatureK: 294,
            gravityAnomalyG: 0,
            summary: 'Legacy scan Linux_Shadow_SI_VM',
            spectrum: [],
            contacts: [],
          },
        },
      ],
    },
    windows: [
      {
        id: 'win-legacy',
        title: 'Linux_Shadow_SI_VM Console',
        process: 'bash',
        x: 0,
        y: 0,
        w: 640,
        h: 400,
        minimized: false,
        focused: true,
        zIndex: 1,
      },
    ],
  };

  assert.equal(hasLegacyLinuxShadowVmTraces(withMitekEndpoint), true);

  const cleaned = purgeLegacyLinuxShadowVmFromState(withMitekEndpoint, '2026-12-19T17:09:00.000Z');
  assert.equal(hasLegacyLinuxShadowVmTraces(cleaned), false);

  const nodeIds = (cleaned.raidMirror?.vmNodes ?? []).map((n) => n.id);
  assert.ok(nodeIds.includes('Mitek1_Linux_SI_VM'));
  assert.ok(!nodeIds.includes('Linux_Shadow_SI_VM'));
  assert.ok(!nodeIds.includes('VM_Shadow_01'));
  assert.ok(!nodeIds.includes('VM_Shadow_02'));
  assert.equal(cleaned.raidMirror?.primaryLeg.vmId, 'Mitek1_Linux_SI_VM');

  const mitek1Ship = cleaned.fleet.assets.find((a) => a.id === 'ship-mitek-1');
  assert.ok(mitek1Ship);
  assert.ok(mitek1Ship.role.includes('Mitek1_Linux_SI_VM'));
  assert.ok(!mitek1Ship.role.includes('Linux_Shadow_SI_VM'));
  assert.ok(!mitek1Ship.role.includes('AEGIS-2'));
  assert.ok(!cleaned.windows.some((w) => w.title.includes('Linux_Shadow_SI_VM')));

  const autonomyApplied = applyLinuxVmAutonomyAndMitek1Admin(cleaned, {
    enableAutonomy: true,
    adminPrivilegesVm: true,
    adminPrivilegesMitek1: true,
    mitek1InfrastructureManaged: true,
    nowIso: '2026-12-19T17:09:30.000Z',
  });
  assert.equal(autonomyApplied.state.linuxVmAutonomy?.commandAuthority, 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER');
  assert.equal(autonomyApplied.state.linuxVmAutonomy?.managedSubsystemsCount, 6);
  assert.equal(hasLegacyLinuxShadowVmTraces(autonomyApplied.state), false);
});

test('hasLegacyShadowChatLeak detects old Shadow / AEGIS-2 / root spam chat turns', () => {
  const cleanMsg = createMitek1WelcomeMessage('Mitek1_Linux_SI_VM', '2026-12-19T17:10:00.000Z');
  assert.equal(hasLegacyShadowChatLeak([cleanMsg]), false);
  assert.equal(
    hasLegacyShadowChatLeak([
      {
        ...cleanMsg,
        id: 'old-shadow-msg',
        senderName: 'Shadow (Linux_Shadow_SI_VM · Rytm Sferyczny O(0))',
      },
    ]),
    true
  );
  assert.equal(
    hasLegacyShadowChatLeak([
      {
        ...cleanMsg,
        id: 'chat-lucy-ntf-1',
        role: 'system',
        senderName: 'Raport Infrastruktury · MISJA',
      },
    ]),
    true
  );
});

test('processNikolaChatMessage responds strictly as Mitek_1 SI on Mitek1_Linux_SI_VM without Shadow identity', async () => {
  const base = createInitialVmState('2026-12-19T17:00:00.000Z');
  const provisioned = provisionNewMitek1VmState(base, {
    vmName: 'Mitek1_Linux_SI_VM',
    resetChat: true,
    nowIso: '2026-12-19T17:12:00.000Z',
  });

  const result = await processNikolaChatMessage(
    provisioned,
    {
      text: 'Opisz proszę nową maszynę wirtualną na statku Mitek_1.',
      operatorName: 'Mateusz Mitek',
      targetAi: 'linux_shadow_si_vm',
      model: BUILT_IN_CHAT_MODEL,
    },
    {
      strictBuiltInModel: true,
      soleShadowOnly: false,
      llmGenerator: async () => ({
        ok: true,
        text: 'Działa nowa maszyna Mitek1_Linux_SI_VM na pokładzie Mitek_1 z wbudowanym modelem A97-Omega.',
        latencyMs: 12,
        modelUsed: BUILT_IN_CHAT_MODEL,
      }),
    }
  );

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.userMessage.senderName, 'Mateusz Mitek');
    assert.equal(result.replyMessage.senderName, 'Mitek_1 SI · Mitek1_Linux_SI_VM');
    assert.ok(!result.replyMessage.senderName?.includes('Shadow'));
    assert.ok(!result.replyMessage.content.includes('Linux_Shadow_SI_VM'));
  }
});
