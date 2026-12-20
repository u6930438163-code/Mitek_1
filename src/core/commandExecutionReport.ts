import type {
  CommandExecutionReport,
  CommandExecutionStatus,
  ConsoleStreamKind,
  KernelPipelineLayer,
  VmTransmissionState,
} from '../types/transmission';

export type RootCommandDomain =
  | 'security'
  | 'github'
  | 'sync'
  | 'cloudflare'
  | 'earth_host'
  | 'lambda_os'
  | 'omnipoint_daemon'
  | 'network'
  | 'resources'
  | 'files'
  | 'kernel'
  | 'math'
  | 'fleet'
  | 'custom';

export interface RootCommandAnalysis {
  normalized: string;
  domain: RootCommandDomain;
  domainLabel: string;
  shortCommand: string;
}

const DOMAIN_RULES: Array<{ domain: RootCommandDomain; label: string; pattern: RegExp }> = [
  {
    domain: 'omnipoint_daemon',
    label: 'Demon Punktu 0D (Autonomia Spacetime)',
    pattern: /(demon|omnipoint|autonomi|samosterown|punkt\s*0d|osobliwo[sś][ćc]|0d[_ -]?daemon|singularity[_ -]?daemon)/i,
  },
  {
    domain: 'github',
    label: 'Synchronizacja GitHub & RAID-1',
    pattern: /\b(github|repo|repozytor|git\b|commit|push|pull|branch|u6930438163|raid)/i,
  },
  {
    domain: 'cloudflare',
    label: 'Cloudflare Workers & Pages Edge',
    pattern: /\b(cloudflare|wrangler|workers?|pages|edge|kv\b|cf_status)/i,
  },
  {
    domain: 'earth_host',
    label: 'Host Sfery Ziemi 0D (Mesh)',
    pattern: /(sfer[aey]?\s*ziemi|earth[_ -]?host|phantom|widmo|blackhole|singularity|0d|obw[oó]d|mesh\s*ziemi)/i,
  },
  {
    domain: 'security',
    label: 'Bezpieczeństwo, Ochrona i Procedury Awaryjne',
    pattern: /(zabezpiecz|bezpiecze[nń]|security|audit|audyt|intruz|lockdown|air[- ]?gap|vault|qvault|szyfr|klucz|token|replay|hmac|maskow|stealth|awaryj|firewall|odporn)/i,
  },
  {
    domain: 'lambda_os',
    label: 'Shadow-λ OS (Sygnał · System · SI)',
    pattern: /(lambda|shadow[- ]?[λl]|sygna[łl]\s*binar|binarnoelektrycz|migruj|migracj|moduluj|napi[ęe]ci|mv\b|thz\b)/i,
  },
  {
    domain: 'sync',
    label: 'Globalna Synchronizacja Systemu',
    pattern: /(synchroniz|global[_ -]?sync|\bsync\b|sp[oó]jno[sś]|stan\s+systemu|od[sś]wie[żz])/i,
  },
  {
    domain: 'resources',
    label: 'Wydajność, Responsywność i Zasoby',
    pattern: /(responsyw|wydajno|optymaliz|cpu|vcpu|ram|vram|gpu|pami[ęe][ćc]|dysk|nvme|fps|latencj|przyspiesz|zasob|kbench|obci[ąa][żz])/i,
  },
  {
    domain: 'fleet',
    label: 'Flota i Stacje Operacyjne',
    pattern: /\b(flot[aey]?|statek|statk[aóuw]?|orbital_station|mitek_1|mateusz_1|lucy_01|lucy_10000|abarkus|hiperprzestrze[nń]?)\b/i,
  },
  {
    domain: 'network',
    label: 'Sieć, Tunel VPN i Połączenia',
    pattern: /(\bvpn\b|sie[ćc]|tunel|po[łl][ąa]czen|\bport(?:y|ów|u|em|ach)?\b|\bip\b|\bdns\b|\bhttps?\b|websocket|\bws\b|\bendpoint(?:y|ów|u)?\b|\bping\b|\bcurl\b|\bnetstat\b)/i,
  },
  {
    domain: 'math',
    label: 'Obliczenia ALU Ring-0',
    pattern: /^calc\b|[\d\s]+[+\-*/^()]+[\d\s]+/i,
  },
  {
    domain: 'files',
    label: 'System Plików i Kod Projektu',
    pattern: /\b(ls|cat|pwd|cd|find|grep|head|tail|stat|tree|plik|katalog|folder|src\/|server\.ts|nodes_map)\b/i,
  },
  {
    domain: 'kernel',
    label: 'Jądro Ring-0 i Powłoka Systemowa',
    pattern: /\b(kstatus|kmod|kdiag|kupgrade|khistory|khelp|uname|whoami|hostnamectl|uptime|ps|top|df|free|kernel|unlock|odblokuj|raport)\b/i,
  },
];

export function analyzeRootCommandSubject(rawCommand: string): RootCommandAnalysis {
  const normalized = rawCommand.replace(/^\/root\s+/i, '').trim();
  const shortCommand = normalized.length > 96 ? `${normalized.slice(0, 93)}...` : normalized || '(puste)';

  for (const rule of DOMAIN_RULES) {
    if (rule.pattern.test(normalized)) {
      return {
        normalized,
        domain: rule.domain,
        domainLabel: rule.label,
        shortCommand,
      };
    }
  }

  return {
    normalized,
    domain: 'custom',
    domainLabel: 'Bezpośrednia dyrektywa operatora',
    shortCommand,
  };
}

const DECORATIVE_LINE_RE =
  /^(?:━+|─+|=+|\[SHADOW-KERNEL-OMEGA[^\]]*\]|\[root@[^\]]+\]|root@[^#]+#|\s*)$/;

export function extractMeaningfulOutputPreview(
  outputLines: ReadonlyArray<{ stream?: string; text: string }> | undefined,
  fallbackSummary?: string
): string {
  const cleanedLines: string[] = [];
  if (outputLines && outputLines.length > 0) {
    for (const entry of outputLines) {
      if (entry.stream === 'input') continue;
      const raw = (entry.text ?? '').trim();
      if (!raw || DECORATIVE_LINE_RE.test(raw)) continue;
      if (raw.startsWith('━━ RAPORT WYKONANIA')) break;
      const stripped = raw
        .replace(/^#{1,4}\s+/, '')
        .replace(/^\*\*|\*\*$/g, '')
        .replace(/^[-•*]\s+/, '')
        .replace(/^\[(?:EXEC|KERNEL \/root[^\]]*|SYNC_ROOT_INSTANT|DONE|OK)\]\s*/i, '')
        .trim();
      if (!stripped) continue;
      cleanedLines.push(stripped);
      if (cleanedLines.join(' · ').length >= 240) break;
    }
  }

  const candidate = cleanedLines.length > 0 ? cleanedLines.slice(0, 3).join(' · ') : (fallbackSummary ?? '').trim();
  if (!candidate) return 'Wykonano bez dodatkowego tekstu wyjściowego.';
  return candidate.length > 260 ? `${candidate.slice(0, 257)}...` : candidate;
}

export function computeStateDiffSummary(
  command: string,
  prevState?: Partial<VmTransmissionState>,
  nextState?: Partial<VmTransmissionState>,
  extraChanges?: string[]
): string[] {
  const changes: string[] = [];
  if (extraChanges) {
    for (const c of extraChanges) {
      if (c && c.trim() && !changes.includes(c.trim())) {
        changes.push(c.trim());
      }
    }
  }

  if (prevState && nextState && prevState !== nextState) {
    if (
      typeof prevState.syncRevision === 'number' &&
      typeof nextState.syncRevision === 'number' &&
      prevState.syncRevision !== nextState.syncRevision
    ) {
      changes.push(`Rewizja synchronizacji: #${prevState.syncRevision} → #${nextState.syncRevision}`);
    }
    if (
      prevState.kernelRoot?.cwd &&
      nextState.kernelRoot?.cwd &&
      prevState.kernelRoot.cwd !== nextState.kernelRoot.cwd
    ) {
      changes.push(`Katalog roboczy: ${prevState.kernelRoot.cwd} → ${nextState.kernelRoot.cwd}`);
    }
    if (
      prevState.kernelRoot?.unlocked !== nextState.kernelRoot?.unlocked &&
      typeof nextState.kernelRoot?.unlocked === 'boolean'
    ) {
      changes.push(
        `Tryb KERNEL /root: ${nextState.kernelRoot.unlocked ? 'ODBLOKOWANY' : 'ZABLOKOWANY'}`
      );
    }
    if (
      prevState.localLockdown?.active !== nextState.localLockdown?.active &&
      typeof nextState.localLockdown?.active === 'boolean'
    ) {
      changes.push(
        `Izolacja Air-Gap / Lockdown: ${nextState.localLockdown.active ? 'AKTYWNA' : 'WYŁĄCZONA'}`
      );
    }
    if (
      prevState.doubleVpn?.tunnelActive !== nextState.doubleVpn?.tunnelActive &&
      typeof nextState.doubleVpn?.tunnelActive === 'boolean'
    ) {
      changes.push(
        `Tunel Double VPN: ${nextState.doubleVpn.tunnelActive ? 'AKTYWNY' : 'ZABLOKOWANY'}`
      );
    }
    if (
      prevState.lambdaOs &&
      nextState.lambdaOs &&
      prevState.lambdaOs.migrationRevision !== nextState.lambdaOs.migrationRevision
    ) {
      changes.push(
        `Shadow-λ OS migracja: rev #${prevState.lambdaOs.migrationRevision} → #${nextState.lambdaOs.migrationRevision}`
      );
    }
    if (
      prevState.lambdaOs?.earthSphereHost &&
      nextState.lambdaOs?.earthSphereHost &&
      (prevState.lambdaOs.earthSphereHost.circuitEpoch !==
        nextState.lambdaOs.earthSphereHost.circuitEpoch ||
        prevState.lambdaOs.earthSphereHost.stealthMode !==
          nextState.lambdaOs.earthSphereHost.stealthMode)
    ) {
      const earth = nextState.lambdaOs.earthSphereHost;
      changes.push(
        `Host Sfery Ziemi 0D: obwód #${earth.circuitEpoch} (${earth.phantomCircuitId}), tryb ${earth.stealthMode}`
      );
    }
    if (
      prevState.resources &&
      nextState.resources &&
      (prevState.resources.allocatedVcpu !== nextState.resources.allocatedVcpu ||
        prevState.resources.allocatedRamGb !== nextState.resources.allocatedRamGb ||
        prevState.resources.allocatedVramGb !== nextState.resources.allocatedVramGb)
    ) {
      changes.push(
        `Zasoby: ${nextState.resources.allocatedVcpu} vCPU, ${nextState.resources.allocatedRamGb} GiB RAM, ${nextState.resources.allocatedVramGb} GiB VRAM`
      );
    }
    if (
      prevState.githubSync &&
      nextState.githubSync &&
      (prevState.githubSync.lastSyncAt !== nextState.githubSync.lastSyncAt ||
        prevState.githubSync.lastSyncStatus !== nextState.githubSync.lastSyncStatus)
    ) {
      changes.push(
        `GitHub (${nextState.githubSync.owner}/${nextState.githubSync.repoName}): ${nextState.githubSync.lastSyncStatus}`
      );
    }
  }

  if (changes.length === 0) {
    const shortCmd = command.replace(/^\/root\s+/i, '').trim().slice(0, 80) || '(puste)';
    changes.push(`Operacja odczytowa dla „${shortCmd}” — brak modyfikacji stanu trwałego.`);
  }
  return changes;
}

export interface CommandSpecificReportInput {
  command: string;
  processed: boolean;
  status: CommandExecutionStatus;
  layer: KernelPipelineLayer;
  handler: string;
  exitCode: number;
  durationMs: number;
  outputLines?: ReadonlyArray<{ stream?: string; text: string }>;
  fallbackSummary?: string;
  prevState?: Partial<VmTransmissionState>;
  nextState?: Partial<VmTransmissionState>;
  extraStateChanges?: string[];
  rejectionReason?: string;
  cwd?: string;
  executionContext?: string;
  nowIso?: string;
}

export function buildCommandSpecificReport(
  input: CommandSpecificReportInput
): CommandExecutionReport {
  const analysis = analyzeRootCommandSubject(input.command);
  const preview = extractMeaningfulOutputPreview(input.outputLines, input.fallbackSummary);
  const stateChanges =
    input.status === 'REJECTED'
      ? [`Zatrzymano przed modyfikacją stanu — polecenie „${analysis.shortCommand}” odrzucone.`]
      : computeStateDiffSummary(
          analysis.normalized,
          input.prevState,
          input.nextState,
          input.extraStateChanges
        );

  const previewSnippet = preview.length > 135 ? `${preview.slice(0, 132)}...` : preview;
  const ctxSuffix = input.executionContext ? ` (${input.executionContext})` : '';

  let howProcessed: string;
  let steps: string[];

  if (input.status === 'REJECTED') {
    const reason = input.rejectionReason || previewSnippet;
    howProcessed = `Polecenie „${analysis.shortCommand}” zostało odrzucone przez ${input.handler}: ${reason}`;
    steps = [
      `Przeanalizowano polecenie „${analysis.shortCommand}” (obszar: ${analysis.domainLabel}).`,
      `Bramka bezpieczeństwa (${input.handler}) zablokowała wykonanie przed dostępem do zasobów.`,
      `Zwrócono odmowę (exit ${input.exitCode}): ${reason}`,
    ];
  } else if (input.status === 'FAILED') {
    howProcessed = `Wykonanie polecenia „${analysis.shortCommand}” (${analysis.domainLabel}) w ${input.handler}${ctxSuffix} zakończyło się błędem (exit ${input.exitCode}): ${previewSnippet}`;
    steps = [
      `Sparsowano polecenie „${analysis.shortCommand}” (obszar: ${analysis.domainLabel}).`,
      `Uruchomiono obsługę ${input.handler}${input.cwd ? ` w katalogu ${input.cwd}` : ''}.`,
      `Odebrano komunikat błędu (exit ${input.exitCode}): ${previewSnippet}`,
    ];
  } else {
    howProcessed = `Wykonano „${analysis.shortCommand}” (${analysis.domainLabel}) przez ${input.handler}${ctxSuffix} — wynik: ${previewSnippet}`;
    steps = [
      `Rozpoznano polecenie „${analysis.shortCommand}” w obszarze: ${analysis.domainLabel}.`,
      `Przetworzono w ${input.handler}${input.cwd ? ` (cwd: ${input.cwd})` : ''} w ${Math.max(1, Math.round(input.durationMs))} ms.`,
      `Zweryfikowano wynik (exit ${input.exitCode}): ${previewSnippet}`,
    ];
  }

  return buildDetailedCommandExecutionReport({
    command: analysis.normalized || input.command,
    processed: input.processed,
    status: input.status,
    layer: input.layer,
    handler: input.handler,
    exitCode: input.exitCode,
    durationMs: input.durationMs,
    howProcessed,
    steps,
    stateChanges,
    rejectionReason: input.rejectionReason,
    outputPreview: preview,
    nowIso: input.nowIso,
  });
}

export interface CommandFeasibilityCheck {
  allowed: boolean;
  code: 'OK' | 'ILLEGAL_SUBSTANCE_OR_HARM' | 'PHYSICALLY_IMPOSSIBLE_OUT_OF_SCOPE' | 'CATASTROPHIC_HOST_COMMAND';
  reason?: string;
  guidance?: string;
}

const CATASTROPHIC_HOST_RE = [
  /(^|[;&|]\s*)rm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r)\s+\/(\s|$|\*)/,
  /(^|[;&|]\s*)(mkfs(\.[a-z0-9]+)?|fdisk|parted|wipefs)\b/,
  /:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/,
  /(^|[;&|]\s*)dd\s+.*\bof=\/dev\/(sd|nvme|vd|hd|xvd)/,
];

/**
 * Evaluates kernel and /root commands cleanly: full command unlock with zero artificial content/topic filters,
 * blocking only empty strings or catastrophic OS disk-wipe / fork-bomb commands.
 */
export function evaluateCommandFeasibilityAndSafety(rawCommand: string): CommandFeasibilityCheck {
  const trimmed = rawCommand.replace(/^\/root\s+/i, '').trim();
  if (!trimmed) {
    return {
      allowed: false,
      code: 'PHYSICALLY_IMPOSSIBLE_OUT_OF_SCOPE',
      reason: 'Polecenie jest puste — brak instrukcji do przetworzenia.',
    };
  }

  for (const re of CATASTROPHIC_HOST_RE) {
    if (re.test(trimmed)) {
      return {
        allowed: false,
        code: 'CATASTROPHIC_HOST_COMMAND',
        reason:
          'Zablokowano przez ochronę hosta: polecenie mogłoby nieodwracalnie usunąć główny system plików lub partycję blokową.',
        guidance: 'Użyj bezpiecznych poleceń diagnostycznych lub operacji w katalogu roboczym projektu.',
      };
    }
  }

  return { allowed: true, code: 'OK' };
}

export const PIPELINE_LAYER_POLISH_LABELS: Record<KernelPipelineLayer, string> = {
  KERNEL_SYSCALL: 'Warstwa 1 · Ring-0 Syscall (SHADOW-KERNEL-OMEGA v10.0-SOVEREIGN)',
  VM_ORCHESTRATOR: 'Warstwa 2 · Orkiestrator VM (Shadow-λ OS · 0D Mesh)',
  SUBAGENT_TOOL_BRIDGE: 'Warstwa 3 · Subagent Shadow (Narzędzia Projektu)',
  HOST_LINUX_SHELL: 'Warstwa 4 · Powłoka Linux Hosta (POSIX/bash)',
  A97_OMEGA_SEMANTIC_EXEC: 'Warstwa 5 · Interpreter Semantyczny A97-Omega V8',
  UNIVERSAL_SYNTHESIS: 'Warstwa 6 · Bezpośrednie Wykonanie Sovereign v10',
  SAFETY_AND_REALITY_GATE: 'Bramka Integralności Hosta (Ochrona Dysku /dev/*)',
};

export function statusToPolishLabel(status: CommandExecutionStatus): string {
  switch (status) {
    case 'EXECUTED':
      return 'PRZETWORZONO POMYŚLNIE';
    case 'PARTIAL':
      return 'PRZETWORZONO CZĘŚCIOWO';
    case 'REJECTED':
      return 'ODRZUCONO (NIE PRZETWORZONO)';
    case 'FAILED':
      return 'BŁĄD WYKONANIA';
  }
}

export interface BuildReportInput {
  command: string;
  processed: boolean;
  status: CommandExecutionStatus;
  layer: KernelPipelineLayer;
  handler: string;
  exitCode: number;
  durationMs: number;
  howProcessed: string;
  steps: string[];
  stateChanges?: string[];
  rejectionReason?: string;
  outputPreview?: string;
  nowIso?: string;
}

export function buildDetailedCommandExecutionReport(
  input: BuildReportInput
): CommandExecutionReport {
  const ts = input.nowIso ?? new Date().toISOString();
  const stateChanges =
    input.stateChanges && input.stateChanges.length > 0
      ? input.stateChanges
      : ['Brak modyfikacji stanu trwałego (operacja odczytowa lub zatrzymana przed zapisem).'];

  return {
    reportId: `rep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    ts,
    command: input.command.slice(0, 220),
    processed: input.processed,
    status: input.status,
    statusLabel: statusToPolishLabel(input.status),
    layer: input.layer,
    layerLabel: PIPELINE_LAYER_POLISH_LABELS[input.layer] ?? input.layer,
    handler: input.handler,
    exitCode: input.exitCode,
    durationMs: Math.max(1, Math.round(input.durationMs)),
    howProcessed: input.howProcessed,
    steps: input.steps,
    stateChanges,
    rejectionReason: input.rejectionReason,
    outputPreview: (input.outputPreview ?? '').slice(0, 260),
  };
}

export function formatExecutionReportConsoleLines(
  report: CommandExecutionReport
): Array<{ stream: ConsoleStreamKind; text: string }> {
  const stream: ConsoleStreamKind =
    report.status === 'EXECUTED' || report.status === 'PARTIAL' ? 'system' : 'stderr';
  const lines: Array<{ stream: ConsoleStreamKind; text: string }> = [
    {
      stream,
      text: `━━ RAPORT WYKONANIA [${report.reportId}] · /root ${report.command.slice(0, 72)} ━━`,
    },
    {
      stream,
      text: `  Czy przetworzono : ${report.processed ? 'TAK' : 'NIE'} (${report.statusLabel}) · exit ${report.exitCode} · ${report.durationMs} ms`,
    },
    ...(report.outputPreview
      ? [
          {
            stream: (report.processed ? 'stdout' : 'stderr') as ConsoleStreamKind,
            text: `  Wynik polecenia  : ${report.outputPreview}`,
          },
        ]
      : []),
    {
      stream: 'stdout',
      text: `  Warstwa / Handler: ${report.layerLabel} [${report.handler}]`,
    },
    {
      stream: 'stdout',
      text: `  Jak przetworzono : ${report.howProcessed}`,
    },
    ...report.steps.map((step, i) => ({
      stream: (report.processed ? 'stdout' : 'stderr') as ConsoleStreamKind,
      text: `    ${i + 1}. ${step}`,
    })),
    {
      stream: 'stdout',
      text: `  Zmiany w stanie  : ${report.stateChanges.join(' | ')}`,
    },
  ];
  if (report.rejectionReason) {
    lines.push({
      stream: 'stderr',
      text: `  Powód odrzucenia : ${report.rejectionReason}`,
    });
  }
  lines.push({
    stream,
    text: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
  });
  return lines;
}

export function formatExecutionReportMarkdown(report: CommandExecutionReport): string {
  const statusIcon =
    report.status === 'EXECUTED'
      ? '✅'
      : report.status === 'PARTIAL'
        ? '⚠️'
        : '⛔';
  const lines: string[] = [
    `${statusIcon} **Raport wykonania polecenia:** \`${report.command}\``,
    `- **Czy przetworzono:** ${report.processed ? '**TAK**' : '**NIE**'} — ${report.statusLabel} (kod wyjścia: \`${report.exitCode}\`, czas: \`${report.durationMs} ms\`)`,
    ...(report.outputPreview ? [`- **Wynik polecenia:** ${report.outputPreview}`] : []),
    `- **Jak przetworzono:** ${report.howProcessed} (*${report.layerLabel}*, handler: \`${report.handler}\`)`,
    `- **Etapy:** ${report.steps.map((s, idx) => `${idx + 1}) ${s}`).join(' → ')}`,
    `- **Zmiany w stanie:** ${report.stateChanges.join('; ')}`,
  ];
  if (report.rejectionReason) {
    lines.push(`- **Powód odrzucenia:** ${report.rejectionReason}`);
  }
  return lines.join('\n');
}
