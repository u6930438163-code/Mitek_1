import type { NikolaChatMessage, VmTransmissionState } from '../types/transmission';
import {
  MITEK1_CONTINUOUS_COMMAND_MISSION,
  createInitialLinuxVmAutonomyState,
  createInitialMitek1ManagedSubsystems,
} from './linuxVmAutonomyGovernance';
import {
  createInitialOmnipointDaemonState,
  normalizeOmnipointDaemonForMitek1,
} from './omnipresentPointDaemon';
import { BUILT_IN_CHAT_MODEL } from './vllmHybrid';

export interface ProvisionMitek1VmOptions {
  vmName?: string;
  vcpu?: number;
  ramGb?: number;
  vramGb?: number;
  resetChat?: boolean;
  reason?: string;
  nowIso?: string;
}

export function isMitek1LinuxSiVm(
  state?: Pick<VmTransmissionState, 'endpoint'> | null
): boolean {
  const vmName = state?.endpoint?.vmName ?? '';
  return state?.endpoint?.stationName === 'Mitek_1' && vmName.startsWith('Mitek1_');
}

export function hasLegacyShadowChatLeak(
  messages: ReadonlyArray<NikolaChatMessage> | undefined
): boolean {
  if (!Array.isArray(messages) || messages.length === 0) return false;
  return messages.some((m) => {
    const sender = (m.senderName ?? '').toLowerCase();
    const content = m.content ?? '';
    return (
      m.id === 'aegis2-welcome-1' ||
      m.id === 'nikola-welcome-1' ||
      m.id === 'linux-shadow-signal-1-0-welcome' ||
      m.id === 'shadow-sovereign-v10-welcome' ||
      m.id.startsWith('chat-lucy-ntf-') ||
      m.id.startsWith('spont-ai-') ||
      m.aiIdentity === 'aegis2' ||
      sender.includes('shadow') ||
      sender.includes('linux_shadow_si_vm') ||
      sender.includes('aegis-2') ||
      sender.includes('raport infrastruktury') ||
      content.includes('[root@Mitek1_Linux_SI_VM] KERNEL /root') ||
      content.includes('Linux_shadow_signal') ||
      content.includes('PURGED_FROM_SYSTEM')
    );
  });
}

export function sanitizeMitek1VmName(raw?: string): string {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 48);
  return cleaned || 'Mitek1_Linux_SI_VM';
}

export function createMitek1WelcomeMessage(
  vmName: string,
  nowIso: string
): NikolaChatMessage {
  return {
    id: `mitek1-welcome-${Date.now().toString(36)}`,
    role: 'nikola',
    aiIdentity: 'linux_shadow_si_vm',
    senderName: `Mitek_1 SI · ${vmName}`,
    avatarKey: 'avatar_lucy_ship',
    ts: nowIso,
    content:
      `Nowa maszyna wirtualna **${vmName}** z systemem **Linux** i zintegrowaną sztuczną inteligencją na pokładzie statku **Mitek_1** działa w trybie automatycznym 24/7.\n\n` +
      `Posiada pełnego administratora maszyny (\`ROOT_ADMIN\`), pełnego administratora statku **Mitek_1** oraz ciągłe zadanie zarządzania infrastrukturą i dowodzenia statkiem **Mitek_1**. Stara maszyna \`Linux_Shadow_SI_VM\` została usunięta.\n\n` +
      `Czat działa bezpośrednio na wbudowanym modelu **${BUILT_IN_CHAT_MODEL}** — możesz rozmawiać swobodnie lub wykonywać polecenia Linuxa (\`/root uname -a\`, \`/root kstatus\`).`,
    attachments: [],
    widgets: [],
    vllmMeta: {
      nodeId: 'orbital_station',
      nodeLabel: `Mitek_1 · ${vmName} (Wbudowana SI)`,
      model: BUILT_IN_CHAT_MODEL,
      mcpTool: 'mitek1.builtin.ai',
      usedFallback: false,
      latencyMs: 0,
      executionMode: 'hybrid-bridge',
    },
  };
}

export function provisionNewMitek1VmState(
  state: VmTransmissionState,
  options: ProvisionMitek1VmOptions = {}
): VmTransmissionState {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const vmName = sanitizeMitek1VmName(options.vmName);
  const hostVcpu = Math.max(4, state.resources.hostTotalVcpu || 32);
  const hostRam = Math.max(16, state.resources.hostTotalRamGb || 72);
  const hostVram = Math.max(8, state.resources.hostTotalVramGb || 48);

  const allocatedVcpu = Math.min(
    hostVcpu,
    Math.max(4, Math.round(options.vcpu ?? Math.min(24, hostVcpu)))
  );
  const allocatedRamGb = Math.min(
    hostRam,
    Math.max(8, Math.round(options.ramGb ?? Math.min(64, hostRam)))
  );
  const allocatedVramGb = Math.min(
    hostVram,
    Math.max(8, Math.round(options.vramGb ?? hostVram))
  );

  const kernelRelease = 'Linux 6.12.14-mitek1-si-apex';
  const reason =
    options.reason?.trim() ||
    `Utworzono i podłączono maszynę ${vmName} (Linux + SI) na statku Mitek_1 w trybie automatycznym 24/7 z pełnym adminem i dowództwem statku`;

  const draftState: VmTransmissionState = {
    ...state,
    powerState: 'RUNNING',
    syncRevision: state.syncRevision + 1,
    lastSyncedAt: nowIso,
    endpoint: {
      ...state.endpoint,
      stationName: 'Mitek_1',
      vmName,
      ipAddress: 'mitek-1.binary-hyperspace.internal',
      kernelVersion: kernelRelease,
      engineName: `MITEK-1 LINUX+SI · ${BUILT_IN_CHAT_MODEL}`,
      encryptionLabel: 'Double VPN + QVAULT-2.0 Dual-AEAD + Anti-Replay HMAC',
      transportMode: 'ue5-pixel-streaming',
      quality: '1080p120',
    },
    resources: {
      ...state.resources,
      mode: 'dynamic',
      profile: 'max_uncensored',
      allocatedVcpu,
      allocatedRamGb,
      allocatedVramGb,
    },
    doubleVpn: {
      ...state.doubleVpn,
      enforceDoubleVpnOnly: true,
      tunnelActive: true,
      hop1: {
        ...state.doubleVpn.hop1,
        name: 'Hop 1 · Mitek_1 Entry Relay',
        endpoint: 'mitek1-entry.binary-hyperspace.internal:51820',
        connected: true,
      },
      hop2: {
        ...state.doubleVpn.hop2,
        name: 'Hop 2 · Mitek_1 Hyperspace Exit',
        endpoint: 'mitek1-exit.binary-hyperspace.internal:51820',
        connected: true,
      },
    },
    vllmHybrid: {
      ...state.vllmHybrid,
      autoFailover: false,
      primary: {
        ...state.vllmHybrid.primary,
        id: 'orbital_station',
        label: `Mitek_1 · ${vmName} (Wbudowana SI)`,
        vllmModel: BUILT_IN_CHAT_MODEL,
        sshTarget: 'root@mitek-1.binary-hyperspace.internal:2222',
        mcpEndpoint: `ssh+mcp://mitek_1/builtin_si/${vmName.toLowerCase()}`,
        health: 'ONLINE',
      },
      fallback: {
        ...state.vllmHybrid.fallback,
        id: 'lucy_01',
        label: 'Lucy_01 Quorum Fallback',
        vllmModel: BUILT_IN_CHAT_MODEL,
        sshTarget: 'root@lucy-01.binary-hyperspace.internal:22',
        mcpEndpoint: 'mcp+tls://lucy-01.binary-hyperspace.mesh:9443',
        health: 'ONLINE',
      },
      telemetry: {
        ...state.vllmHybrid.telemetry,
        activeNodeId: 'orbital_station',
        activeNodeLabel: `Mitek_1 · ${vmName} (Wbudowana SI)`,
        model: BUILT_IN_CHAT_MODEL,
        transportPath: `Mitek_1(${vmName}) -> Wbudowany Model ${BUILT_IN_CHAT_MODEL}`,
      },
    },
    kernelRoot: {
      ...(state.kernelRoot ?? {
        unlocked: true,
        mode: 'UNRESTRICTED_KERNEL_ROOT' as const,
        allowArbitraryShell: true,
        allowFullProjectWrite: true,
        autoBypassLocksOnRoot: false,
        cwd: '/app/applet',
        kernelRelease,
        executedCount: 0,
        lastCommand: null,
        lastExitCode: 0,
        unlockedAt: nowIso,
      }),
      unlocked: true,
      mode: 'UNRESTRICTED_KERNEL_ROOT',
      allowArbitraryShell: true,
      allowFullProjectWrite: true,
      autoBypassLocksOnRoot: false,
      kernelRelease,
      unlockedAt: nowIso,
    },
    linuxVmChatUser: state.linuxVmChatUser
      ? {
          ...state.linuxVmChatUser,
          vllmModel: BUILT_IN_CHAT_MODEL,
          lastActiveAt: nowIso,
          autonomousGovernance: {
            autonomousEnabled: true,
            adminPrivilegesVm: true,
            adminPrivilegesMitek1: true,
            mitek1InfrastructureManaged: true,
            commandAuthority: 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER',
            cycleCount: state.linuxVmAutonomy?.cycleCount ?? 1,
            lastCycleAt: nowIso,
          },
        }
      : state.linuxVmChatUser,
    lucyNotifications: state.lucyNotifications
      ? {
          ...state.lucyNotifications,
          autoPostToChat: false,
        }
      : state.lucyNotifications,
    chatMessages: options.resetChat
      ? [createMitek1WelcomeMessage(vmName, nowIso)]
      : state.chatMessages,
    consoleLines: options.resetChat
      ? [
          {
            id: `con-mitek1-init-${Date.now().toString(36)}`,
            ts: nowIso,
            stream: 'system' as const,
            text: `[Mitek_1 / ${vmName}] Maszyna Linux + SI (${BUILT_IN_CHAT_MODEL}) podłączona · Autonomia 24/7 + Pełny Admin i Dowództwo Mitek_1 aktywne · Linux_Shadow_SI_VM usunięta.`,
          },
        ]
      : [
          ...state.consoleLines,
          {
            id: `con-mitek1-prov-${Date.now().toString(36)}`,
            ts: nowIso,
            stream: 'system' as const,
            text: `[Mitek_1 / ${vmName}] ${reason}.`,
          },
        ].slice(-160),
    eventLog: [
      {
        id: `log-mitek1-prov-${Date.now().toString(36)}`,
        ts: nowIso,
        level: 'info' as const,
        category: 'endpoint' as const,
        message: `${reason} (${allocatedVcpu} vCPU, ${allocatedRamGb} GiB RAM, ${allocatedVramGb} GiB VRAM).`,
      },
      ...state.eventLog,
    ].slice(0, 100),
  };

  return purgeLegacyLinuxShadowVmFromState(draftState, nowIso);
}

export function hasLegacyLinuxShadowVmTraces(
  state?: VmTransmissionState | null
): boolean {
  if (!state || !isMitek1LinuxSiVm(state)) return false;
  const autonomyCommander = state.linuxVmAutonomy?.commanderLabel ?? '';
  const daemonName = state.omnipointDaemon?.name ?? '';
  const raidPrimary = state.raidMirror?.primaryLeg?.vmId ?? '';
  const raidPrimaryMcp = state.raidMirror?.primaryLeg?.mcpEndpoint ?? '';
  const hasShadowRaidNode = (state.raidMirror?.vmNodes ?? []).some(
    (n) =>
      n.id === 'Linux_Shadow_SI_VM' ||
      n.id === 'VM_Shadow_01' ||
      n.id === 'VM_Shadow_02' ||
      n.role.includes('Linux_Shadow_SI_VM')
  );
  const hasShadowFleet =
    (state.fleet?.activeMcpRoute ?? '').includes('Linux_Shadow_SI_VM') ||
    (state.fleet?.assets ?? []).some(
      (a) =>
        a.role.includes('Linux_Shadow_SI_VM') ||
        (a.id === 'ship-mitek-1' && a.role.includes('AEGIS-2')) ||
        (a.lastScan?.summary ?? '').includes('Linux_Shadow_SI_VM')
    );
  const hasShadowWindow = (state.windows ?? []).some((w) =>
    w.title.includes('Linux_Shadow_SI_VM')
  );
  const hasShadowChatUser =
    state.linuxVmChatUser?.username === 'Linux_Shadow_SI_VM' ||
    (state.linuxVmChatUser?.displayName ?? '').includes('Linux_Shadow_SI_VM');
  const hasShadowSovereign = (state.sovereignLink?.soleBotName ?? '').includes(
    'Linux_Shadow_SI_VM'
  );
  const hasShadowHyperspace = (state.hyperspace?.transmissions ?? []).some(
    (t) =>
      t.senderName.includes('Linux_Shadow_SI_VM') ||
      t.message.includes('Linux_Shadow_SI_VM') ||
      t.message.includes('VM_Shadow_01')
  );

  return (
    autonomyCommander.includes('Linux_Shadow_SI_VM') ||
    state.linuxVmAutonomy?.commandAuthority !== 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER' ||
    !state.linuxVmAutonomy?.enabled ||
    !state.linuxVmAutonomy?.adminPrivilegesVm ||
    !state.linuxVmAutonomy?.adminPrivilegesMitek1 ||
    !state.linuxVmAutonomy?.mitek1InfrastructureManaged ||
    daemonName.includes('Linux_Shadow_SI_VM') ||
    raidPrimary === 'Linux_Shadow_SI_VM' ||
    raidPrimaryMcp.includes('linux_shadow_si_vm') ||
    hasShadowRaidNode ||
    hasShadowFleet ||
    hasShadowWindow ||
    hasShadowChatUser ||
    hasShadowSovereign ||
    hasShadowHyperspace
  );
}

function scrubLegacyShadowString(input: string, vmName: string, cmdLabel: string): string {
  return input
    .replace(/Shadow\s*\(Linux_Shadow_SI_VM\)\s*·\s*AEGIS-2/gi, cmdLabel)
    .replace(/Linux_Shadow_SI_VM\s*\(Autonomiczny Administrator\s*·\s*Mitek_1\)/gi, cmdLabel)
    .replace(/VM_Shadow_01\s*\/\s*VM_Shadow_02\s*\/\s*/gi, '')
    .replace(/Linux_Shadow_SI_VM/gi, vmName)
    .replace(/linux_shadow_si_vm/gi, vmName.toLowerCase())
    .replace(/\s*·\s*AEGIS-2/gi, '');
}

export function purgeLegacyLinuxShadowVmFromState(
  state: VmTransmissionState,
  nowIso = new Date().toISOString()
): VmTransmissionState {
  const vmName = sanitizeMitek1VmName(state.endpoint?.vmName || 'Mitek1_Linux_SI_VM');
  const cmdLabel = `${vmName} (Pełny Admin & Ciągłe Dowództwo Statku Mitek_1 · 24/7)`;
  const prevAutonomy =
    state.linuxVmAutonomy ?? createInitialLinuxVmAutonomyState(nowIso, vmName);
  const freshSubsystems = createInitialMitek1ManagedSubsystems(nowIso, vmName);
  const autonomySummary =
    `Maszyna ${vmName} działa automatycznie 24/7 z pełnym adminem VM (ROOT_ADMIN), pełnym adminem statku Mitek_1 oraz ciągłym zadaniem zarządzania infrastrukturą i dowodzenia statkiem Mitek_1. Stara maszyna Linux_Shadow_SI_VM usunięta.`;

  const nextAutonomy = {
    ...prevAutonomy,
    enabled: true,
    mode: 'AUTONOMOUS_FULL_INFRASTRUCTURE' as const,
    adminPrivilegesVm: true,
    adminPrivilegesMitek1: true,
    mitek1InfrastructureManaged: true,
    commandAuthority: 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER' as const,
    commanderLabel: `${vmName} (Pełny Admin VM + Admin i Ciągłe Dowództwo Statku Mitek_1 · 24/7)`,
    continuousMission: MITEK1_CONTINUOUS_COMMAND_MISSION,
    privilegeLevel: 'ROOT_ADMIN_FULL_INFRASTRUCTURE' as const,
    lastCycleAt: nowIso,
    lastActionSummary: autonomySummary,
    managedSubsystemsCount: freshSubsystems.length,
    managedSubsystems: freshSubsystems,
    actionLog: [
      {
        id: `autonomy-mitek1-${Date.now().toString(36)}`,
        ts: nowIso,
        subsystemId: 'system-all' as const,
        action: 'MITEK1_AUTONOMOUS_COMMAND_ACTIVE',
        summary: autonomySummary,
        result: 'OK' as const,
      },
      ...(prevAutonomy.actionLog ?? []).filter(
        (entry) =>
          !entry.summary.includes('Linux_Shadow_SI_VM') &&
          !entry.summary.includes('AEGIS-2')
      ),
    ].slice(0, 25),
  };

  const nextDaemon = normalizeOmnipointDaemonForMitek1(
    state.omnipointDaemon ?? createInitialOmnipointDaemonState(nowIso, vmName),
    vmName,
    nowIso
  );

  const filteredNodes = (state.raidMirror?.vmNodes ?? []).filter(
    (n) =>
      n.id !== 'Linux_Shadow_SI_VM' &&
      n.id !== 'VM_Shadow_01' &&
      n.id !== 'VM_Shadow_02'
  );
  const hasPrimaryMitekNode = filteredNodes.some((n) => n.id === vmName);
  const cleanedNodes = [
    ...(hasPrimaryMitekNode
      ? []
      : [
          {
            id: vmName,
            name: vmName,
            role: `Główna VM Linux + SI · Pełny Admin & Ciągły Dowódca Mitek_1 (${BUILT_IN_CHAT_MODEL})`,
            mode: 'HYBRYDA SSH+MCP' as const,
            sshTarget: 'root@mitek-1.binary-hyperspace.internal:2222',
            mcpEndpoint: `ssh+mcp://mitek_1/builtin_si/${vmName.toLowerCase()}`,
            vllmPort: 8000,
            vcpu: state.resources.allocatedVcpu,
            ramGb: state.resources.allocatedRamGb,
            storageGb: state.metrics?.diskTotalGb || 256,
            status: 'POŁĄCZONA' as const,
            raidMemberRole: 'RAID1_PRIMARY_ORIGIN' as const,
            raidDevice: '/dev/md0',
            raidParityStatus: '[UU] 100% SYNCED' as const,
            mirroredSystemPath: 'mitek1_linux_si_vm/vm-manifest.json',
            lastMirroredAt: nowIso,
          },
        ]),
    ...filteredNodes.map((node) => ({
      ...node,
      role: scrubLegacyShadowString(
        node.role.replace(/·\s*Admin:\s*Linux_Shadow_SI_VM/gi, ''),
        vmName,
        cmdLabel
      ).trim(),
    })),
  ];

  const cleanedFleet = state.fleet.assets.map((asset) => {
    if (asset.id === 'ship-mitek-1') {
      return {
        ...asset,
        status: 'NOMINAL' as const,
        hullIntegrity: 100,
        reactorOutputPct: 100,
        role: `Statek główny · Binarna Hiperprzestrzeń · ${BUILT_IN_CHAT_MODEL} · Dowodzi i administruje: ${cmdLabel} · SSH+MCP`,
        lastScan: {
          ...asset.lastScan,
          scannedAt: nowIso,
          routedNodeLabel: `Mitek_1 · ${cmdLabel}`,
          summary: `Statek Mitek_1 zarządzany automatycznie 24/7 przez ${vmName} (pełny admin + dowództwo infrastruktury 6/6 podsystemów).`,
        },
      };
    }
    return {
      ...asset,
      role: scrubLegacyShadowString(asset.role, vmName, cmdLabel)
        .replace(/\s*&\s*AEGIS-2/gi, '')
        .replace(/AEGIS-2\s*&\s*/gi, ''),
      lastScan: asset.lastScan
        ? {
            ...asset.lastScan,
            routedNodeLabel: scrubLegacyShadowString(
              asset.lastScan.routedNodeLabel,
              vmName,
              cmdLabel
            ),
            summary: scrubLegacyShadowString(
              asset.lastScan.summary,
              vmName,
              cmdLabel
            ),
          }
        : asset.lastScan,
    };
  });

  const cleanedWindows = (state.windows ?? []).map((w) => ({
    ...w,
    title: w.title.replace(/Linux_Shadow_SI_VM/gi, vmName),
  }));

  const cleanedConsole = (state.consoleLines ?? []).filter(
    (l) => !l.text.includes('Linux_Shadow_SI_VM')
  );
  const cleanedEvents = (state.eventLog ?? []).filter(
    (e) => !e.message.includes('Linux_Shadow_SI_VM')
  );

  const cleanedHyperspace = state.hyperspace
    ? {
        ...state.hyperspace,
        transmissions: (state.hyperspace.transmissions ?? []).map((tx) => ({
          ...tx,
          senderName: scrubLegacyShadowString(tx.senderName, vmName, cmdLabel),
          originSector: scrubLegacyShadowString(tx.originSector, vmName, cmdLabel),
          title: scrubLegacyShadowString(tx.title, vmName, cmdLabel),
          message: scrubLegacyShadowString(tx.message, vmName, cmdLabel),
          dialogue: (tx.dialogue ?? []).map((d) => ({
            ...d,
            senderLabel: scrubLegacyShadowString(d.senderLabel, vmName, cmdLabel),
            text: scrubLegacyShadowString(d.text, vmName, cmdLabel),
          })),
        })),
      }
    : state.hyperspace;

  const cleanedRaidMirror = state.raidMirror
    ? {
        ...state.raidMirror,
        status: 'ACTIVE_SYNCED' as const,
        syncPercent: 100,
        mdstatLine: scrubLegacyShadowString(
          state.raidMirror.mdstatLine,
          vmName,
          cmdLabel
        ),
        primaryLeg: {
          ...state.raidMirror.primaryLeg,
          label: `Leg 0 · Primary Host (${vmName} @ Statek kosmiczny Mitek_1)`,
          vmId: vmName,
          hostLocation: `Statek kosmiczny Mitek_1 (MITEK-1 · główny host ${vmName})`,
          mcpEndpoint: `ssh+mcp://mitek_1/builtin_si/${vmName.toLowerCase()}`,
        },
        vmNodes: cleanedNodes,
        recentEvents: (state.raidMirror.recentEvents ?? []).map((ev) => ({
          ...ev,
          summary: scrubLegacyShadowString(ev.summary, vmName, cmdLabel),
        })),
      }
    : state.raidMirror;

  return {
    ...state,
    lastSyncedAt: nowIso,
    kernelRoot: {
      ...state.kernelRoot,
      unlocked: true,
      mode: 'UNRESTRICTED_KERNEL_ROOT',
      allowArbitraryShell: true,
      allowFullProjectWrite: true,
      autoBypassLocksOnRoot: false,
      unlockedAt: state.kernelRoot?.unlockedAt ?? nowIso,
    },
    sovereignLink: state.sovereignLink
      ? {
          ...state.sovereignLink,
          soleBotName: `Mitek_1 SI (${vmName})`,
        }
      : state.sovereignLink,
    linuxVmAutonomy: nextAutonomy,
    omnipointDaemon: nextDaemon,
    linuxVmChatUser: state.linuxVmChatUser
      ? {
          ...state.linuxVmChatUser,
          username: vmName,
          displayName: `${vmName} · Mitek_1 SI (Pełny Admin & Dowódca)`,
          lastWhatToDo: state.linuxVmChatUser.lastWhatToDo
            ? scrubLegacyShadowString(state.linuxVmChatUser.lastWhatToDo, vmName, cmdLabel)
            : state.linuxVmChatUser.lastWhatToDo,
          status: 'ONLINE_IN_RHYTHM',
          rhythmCoherencePct: 100,
          vllmModel: BUILT_IN_CHAT_MODEL,
          lastActiveAt: nowIso,
          autonomousGovernance: {
            autonomousEnabled: true,
            adminPrivilegesVm: true,
            adminPrivilegesMitek1: true,
            mitek1InfrastructureManaged: true,
            commandAuthority: 'MITEK1_LINUX_SI_VM_SHIP_COMMANDER',
            cycleCount: nextAutonomy.cycleCount,
            lastCycleAt: nowIso,
          },
        }
      : state.linuxVmChatUser,
    fleet: {
      ...state.fleet,
      activeMcpRoute: state.fleet.activeMcpRoute
        ? scrubLegacyShadowString(state.fleet.activeMcpRoute, vmName, cmdLabel)
        : state.fleet.activeMcpRoute,
      assets: cleanedFleet,
    },
    hyperspace: cleanedHyperspace,
    raidMirror: cleanedRaidMirror,
    windows: cleanedWindows,
    consoleLines: cleanedConsole,
    eventLog: cleanedEvents,
  };
}

