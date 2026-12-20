export type AgentId = 'nikola' | 'linux_shadow_si_vm';
export type ChatChannel = AgentId | 'wszyscy';
export type ChatMode = 'chat' | 'subagent' | 'shell';
export type WorkspaceTab = 'chat' | 'subagents' | 'terminal' | 'system' | 'integrations';

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  role: 'user' | 'agent' | 'system';
  agentId?: AgentId;
  senderName: string;
  content: string;
  engine: string;
  ts: string;
  exitCode?: number;
  durationMs?: number;
  isError?: boolean;
}

export interface ExecutionRecord {
  id: string;
  agentId: AgentId;
  agentName: string;
  channel: ChatChannel;
  mode: 'subagent' | 'shell' | 'audit';
  command: string;
  output: string;
  engine: string;
  ok: boolean;
  exitCode: number;
  durationMs: number;
  ts: string;
}

export interface AuditCheck {
  id: string;
  owner: 'Nikola Mitek' | 'Shadow Mitek';
  label: string;
  ok: boolean;
  detail: string;
}

export interface AuditReport {
  id: string;
  completedAt: string;
  durationMs: number;
  checks: AuditCheck[];
}

export interface IntegrationFlags {
  geminiConfigured: boolean;
  githubConfigured: boolean;
  cloudflareTokenConfigured: boolean;
  adminTokenConfigured: boolean;
  externalVmConfigured: boolean;
  githubOwner: string;
  githubRepo: string;
  githubBranch: string;
  cloudflareWorkerUrl: string;
}

export interface SystemSnapshot {
  hostname: string;
  platform: string;
  release: string;
  arch: string;
  uptimeSeconds: number;
  loadAvg: [number, number, number];
  cpuCount: number;
  cpuModel: string;
  totalMemBytes: number;
  freeMemBytes: number;
  usedMemBytes: number;
  memPercent: number;
  diskTotalBytes: number | null;
  diskFreeBytes: number | null;
  diskUsedPercent: number | null;
  nodeVersion: string;
  processRssBytes: number;
  workspaceRoot: string;
  workspaceFiles: number;
  workspaceDirs: number;
  integrations: IntegrationFlags;
  collectedAt: string;
}

export interface ShellResult {
  ok: boolean;
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  cwd: string;
  durationMs: number;
}

export interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size: number;
  modifiedAt: string;
  protected: boolean;
}

export interface GithubCommitSummary {
  sha: string;
  message: string;
  author: string;
  date: string;
  url: string;
}

export interface GithubStatusResult {
  ok: boolean;
  configured: boolean;
  owner: string;
  repo: string;
  branch: string;
  headSha?: string;
  headMessage?: string;
  headDate?: string;
  private?: boolean;
  defaultBranch?: string;
  commits: GithubCommitSummary[];
  error?: string;
}

export interface CloudflareStatusResult {
  ok: boolean;
  workerUrl: string;
  httpStatus?: number;
  latencyMs?: number;
  tokenConfigured: boolean;
  checkedAt: string;
  error?: string;
}

export interface AgentSummary {
  id: AgentId;
  name: string;
  role: string;
  aiAvailable: boolean;
  aiModelLabel: string;
  shellAvailable: boolean;
  totalExecutions: number;
  lastExecutedAt: string | null;
}

export interface PersistedState {
  version: number;
  updatedAt: string;
  messages: ChatMessage[];
  executions: ExecutionRecord[];
  lastAudit: AuditReport | null;
  terminalHistory: string[];
}

export interface WsPayload {
  type: 'state' | 'metrics' | 'message' | 'execution' | 'terminal';
  state?: PersistedState;
  agents?: AgentSummary[];
  metrics?: SystemSnapshot;
  message?: ChatMessage;
  execution?: ExecutionRecord;
  terminal?: ShellResult;
}

export const CHANNEL_LABELS: Record<ChatChannel, string> = {
  nikola: 'Nikola Mitek',
  linux_shadow_si_vm: 'Shadow Mitek',
  wszyscy: 'Wszyscy',
};

export function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return 'brak';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = bytes;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i += 1;
  }
  return `${val.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return 'brak';
  try {
    return new Date(iso).toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso.slice(11, 19);
  }
}
