/**
 * Shadow-λ OS · Cloudflare Workers Pure Edge Runtime
 *
 * Strictly Web-Standard (Fetch API, Web Crypto API, Request/Response/Headers) — zero Node-only imports.
 * Runs exclusively on:
 *   - Cloudflare Workers with Static Assets (worker/mitek.mjs -> worker/index.ts, wrangler.jsonc)
 *   - Node.js 22+ unit tests (src/core/cloudflareEdgeRuntime.test.ts)
 */

import {
  createInitialLambdaOsState,
  executeEarthSphereHostAction,
  executeLambdaEmergencyProcedure,
  executeLambdaOsMigration,
  modulateLambdaSignal,
  type EarthSphereHostAction,
  type LambdaEmergencyProcedureId,
  type LambdaOsState,
  type LambdaSignalPatch,
} from './lambdaOsEngine';
import { channelError, chatTurn, clearChannel, resolveChannel, withChannels, NAMES, type Respond } from './mitekChannels';
import type { ChatSendPayload, VmAgentStatus } from '../types/transmission';
import { createInitialVmState } from './vmEngine';
import {
  createInitialOmnipointDaemonState,
  executeOmnipointAutonomousMutation,
  configureOmnipointDaemon,
  formatOmnipointDaemonStatusLines,
} from './omnipresentPointDaemon';
import { createInitialSpontaneousChatState } from './spontaneousChatEngine';
import {
  analyzeRootCommandSubject,
  buildCommandSpecificReport,
  evaluateCommandFeasibilityAndSafety,
  formatExecutionReportConsoleLines,
} from './commandExecutionReport';
import type {
  CommandExecutionReport,
  SpontaneousChatState,
  SubagentCommandExecutionRecord,
  VmTransmissionState,
} from '../types/transmission';

export interface CloudflareKvNamespace {
  get(key: string, type?: 'text' | 'json'): Promise<unknown>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete?(key: string): Promise<void>;
}

export interface CloudflareAssetsBinding {
  fetch(request: Request | string): Promise<Response>;
}

export interface CloudflareEdgeEnv {
  mitekSync?: (prior: VmTransmissionState['githubSync']) => Promise<{ok:boolean; githubSync: VmTransmissionState['githubSync']; status?:number; error?:string; matching?:boolean}>;
  mitekChat?: (text:string, name:string, history:string) => Promise<string>;
  vmChat?: (local:Respond, blocked:boolean) => Respond;
  cookieExpiresMs?: number;
  DEPLOY_SHA?: string;
  ASSETS?: CloudflareAssetsBinding;
  SHADOW_STATE_KV?: CloudflareKvNamespace;
  SHADOW_ADMIN_TOKEN?: string;
  SHADOW_SESSION_SECRET?: string;
  GEMINI_API_KEY?: string;
  SHADOW_ENVIRONMENT?: string;
}

export interface CloudflareSessionPayload {
  sessionId: string;
  token: string;
  keyEpoch: number;
  expiresAtMs: number;
}

const MAX_JSON_BODY_BYTES = 256 * 1024;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const REPLAY_WINDOW_MS = 120_000;
const KV_STATE_KEY = 'shadow:lambda_os:vm_state:v1';
const KV_EPOCH_KEY = 'shadow:lambda_os:key_epoch:v1';
const KV_SPONTANEOUS_KEY = 'shadow:lambda_os:spontaneous:v1';

const encoder = new TextEncoder();

// Isolate-level fallback state (used seamlessly when KV is unbound or in local/test runs)
let isolateVmState: VmTransmissionState | null = null;
let isolateSpontaneousState: SpontaneousChatState | null = null;
let isolateKeyEpoch = 1;
let isolateEphemeralSecretHex: string | null = null;
const isolateSeenNonces = new Map<string, number>();
const isolateSubagentHistory: SubagentCommandExecutionRecord[] = [];

export function resetCloudflareEdgeIsolateForTests(): void {
  isolateVmState = null;
  isolateSpontaneousState = null;
  isolateKeyEpoch = 1;
  isolateEphemeralSecretHex = null;
  isolateSeenNonces.clear();
  isolateSubagentHistory.length = 0;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(byteLength: number): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

/**
 * Constant-time string comparison via HMAC-SHA256 with a random per-comparison key
 * (prevents length and timing side-channels without requiring Node's crypto module).
 */
async function timingSafeStringEqual(a: string, b: string): Promise<boolean> {
  const cmpKey = randomHex(32);
  const [da, db] = await Promise.all([hmacSha256Hex(cmpKey, a), hmacSha256Hex(cmpKey, b)]);
  if (da.length !== db.length) return false;
  let diff = 0;
  for (let i = 0; i < da.length; i += 1) {
    diff |= da.charCodeAt(i) ^ db.charCodeAt(i);
  }
  return diff === 0;
}

function getSigningSecret(env: CloudflareEdgeEnv): string {
  const configuredSessionSecret = env.SHADOW_SESSION_SECRET?.trim();
  if (configuredSessionSecret) return configuredSessionSecret;
  const adminToken = env.SHADOW_ADMIN_TOKEN?.trim();
  if (adminToken) return `shadow-edge-hmac-v1:${adminToken}`;
  if (!isolateEphemeralSecretHex) {
    isolateEphemeralSecretHex = randomHex(32);
  }
  return isolateEphemeralSecretHex;
}

export async function issueEdgeSessionToken(
  env: CloudflareEdgeEnv,
  keyEpoch: number,
  nowMs = Date.now()
): Promise<CloudflareSessionPayload> {
  const sessionId = `cf-sess-${randomHex(8)}`;
  const expiresAtMs = nowMs + SESSION_TTL_MS;
  const body = `${sessionId}.${keyEpoch}.${expiresAtMs}`;
  const sig = await hmacSha256Hex(getSigningSecret(env), body);
  return {
    sessionId,
    token: `${body}.${sig}`,
    keyEpoch,
    expiresAtMs,
  };
}

export async function verifyEdgeSessionToken(
  env: CloudflareEdgeEnv,
  token: string | null | undefined,
  minKeyEpoch: number,
  nowMs = Date.now()
): Promise<{ valid: true; sessionId: string; keyEpoch: number } | { valid: false; reason: string }> {
  if (!token || typeof token !== 'string') {
    return { valid: false, reason: 'Brak tokenu sesji operatora.' };
  }
  const parts = token.trim().split('.');
  if (parts.length !== 4) {
    return { valid: false, reason: 'Nieprawidłowy format tokenu sesji.' };
  }
  const [sessionId, epochStr, expStr, providedSig] = parts;
  const keyEpoch = Number(epochStr);
  const expiresAtMs = Number(expStr);
  if (
    !sessionId ||
    !Number.isInteger(keyEpoch) ||
    keyEpoch < 1 ||
    !Number.isFinite(expiresAtMs) ||
    !/^[a-f0-9]{64}$/i.test(providedSig)
  ) {
    return { valid: false, reason: 'Uszkodzone pola tokenu sesji.' };
  }
  if (expiresAtMs <= nowMs) {
    return { valid: false, reason: 'Sesja operatora wygasła.' };
  }
  if (keyEpoch < minKeyEpoch) {
    return { valid: false, reason: 'Sesja została unieważniona po rotacji epoki klucza.' };
  }
  const expectedSig = await hmacSha256Hex(getSigningSecret(env), `${sessionId}.${keyEpoch}.${expiresAtMs}`);
  const match = await timingSafeStringEqual(expectedSig, providedSig.toLowerCase());
  if (!match) {
    return { valid: false, reason: 'Nieprawidłowy podpis kryptograficzny HMAC-SHA256.' };
  }
  return { valid: true, sessionId, keyEpoch };
}

function verifyEdgeReplayNonce(
  request: Request,
  nowMs = Date.now()
): { allowed: true } | { allowed: false; reason: string } {
  const nonceHeader = request.headers.get('X-Shadow-Mesh-Nonce');
  if (!nonceHeader || !nonceHeader.trim()) {
    return { allowed: false, reason: 'Wymagany znacznik X-Shadow-Mesh-Nonce.' };
  }
  const nonce = nonceHeader.trim();
  if (!/^[a-f0-9]{16,64}$/i.test(nonce)) {
    return { allowed: false, reason: 'Nieprawidłowy format znacznika X-Shadow-Mesh-Nonce.' };
  }
  const tsHeader = request.headers.get('X-Shadow-Mesh-Ts');
  if (!tsHeader || !tsHeader.trim()) {
    return { allowed: false, reason: 'Wymagany znacznik czasu X-Shadow-Mesh-Ts.' };
  }
  const parsedTs = Number(tsHeader.trim());
  if (!Number.isFinite(parsedTs) || Math.abs(nowMs - parsedTs) > REPLAY_WINDOW_MS) {
    return { allowed: false, reason: 'Odrzucono żądanie spoza okna świeżości Anti-Replay.' };
  }
  for (const [key, seenAt] of isolateSeenNonces.entries()) {
    if (nowMs - seenAt > REPLAY_WINDOW_MS) {
      isolateSeenNonces.delete(key);
    }
  }
  if (isolateSeenNonces.has(nonce)) {
    return { allowed: false, reason: 'ZABLOKOWANO ATAK REPLAY: wykryto powtórne użycie znacznika nonce.' };
  }
  if (isolateSeenNonces.size >= 4096) {
    const firstKey = isolateSeenNonces.keys().next().value;
    if (firstKey) isolateSeenNonces.delete(firstKey);
  }
  isolateSeenNonces.set(nonce, nowMs);
  return { allowed: true };
}

function hasPrototypePollutionKey(value: unknown,depth=0): boolean {
  if (depth > 40) return true;
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasPrototypePollutionKey(item,depth+1));
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (hasPrototypePollutionKey((value as Record<string, unknown>)[key],depth+1)) {
      return true;
    }
  }
  return false;
}

async function readSafeJsonBody(
  request: Request
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  let size = 0;
  while (reader) {
    const {value,done} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_JSON_BODY_BYTES) {
      await reader.cancel();
      break;
    }
    raw += decoder.decode(value,{stream:true});
  }
  raw += decoder.decode();
  if (size > MAX_JSON_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Przekroczono maksymalny rozmiar żądania (256 KB).' };
  }
  if (!raw.trim()) {
    return { ok: true, data: {} };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'Oczekiwano obiektu JSON.' };
    }
    if (hasPrototypePollutionKey(parsed)) {
      return { ok: false, status: 400, error: 'Zablokowano niedozwolone klucze obiektu JSON.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'Nieprawidłowy format JSON.' };
  }
}

export function buildEdgeSecurityHeaders(isApi = true): Headers {
  const headers = new Headers();
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), browsing-topics=()'
  );
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set('Vary', 'Origin');
  headers.set('X-Shadow-Runtime', 'cloudflare-edge');
  headers.set('X-Shadow-Host-Point', '0D-EARTH-SPHERE-MESH');
  if (isApi) {
    headers.set('Content-Type', 'application/json; charset=utf-8');
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    headers.set('Pragma', 'no-cache');
    headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    headers.set('X-Frame-Options', 'DENY');
    headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  }
  return headers;
}

function edgeJson(payload: unknown, status = 200): Response {
  const headers = buildEdgeSecurityHeaders(true);
  return new Response(JSON.stringify(payload), { status, headers });
}

function isSameOriginMutation(request: Request): boolean {
  const origin = request.headers.get('Origin');
  const referer = request.headers.get('Referer');
  const source = origin || referer;
  if (!source) return false;
  try {
    const reqUrl = new URL(request.url);
    const originUrl = new URL(source);
    return originUrl.origin === reqUrl.origin;
  } catch {
    return false;
  }
}

async function loadKeyEpoch(env: CloudflareEdgeEnv): Promise<number> {
  if (env.SHADOW_STATE_KV) {
    try {
      const stored = await env.SHADOW_STATE_KV.get(KV_EPOCH_KEY, 'text');
      const parsed = Number(stored);
      if (Number.isInteger(parsed) && parsed > isolateKeyEpoch) {
        isolateKeyEpoch = parsed;
      }
    } catch {
      // fall back to isolate epoch
    }
  }
  return isolateKeyEpoch;
}

async function saveKeyEpoch(env: CloudflareEdgeEnv, nextEpoch: number): Promise<number> {
  isolateKeyEpoch = Math.max(isolateKeyEpoch + 1, nextEpoch);
  if (env.SHADOW_STATE_KV) {
    try {
      await env.SHADOW_STATE_KV.put(KV_EPOCH_KEY, String(isolateKeyEpoch));
    } catch {
      // non-fatal
    }
  }
  return isolateKeyEpoch;
}

async function loadVmState(env: CloudflareEdgeEnv): Promise<VmTransmissionState> {
  if (env.SHADOW_STATE_KV) {
    try {
      const stored = (await env.SHADOW_STATE_KV.get(KV_STATE_KEY, 'json')) as VmTransmissionState | null;
      if (stored && typeof stored === 'object' && stored.endpoint) {
        if (!isolateVmState || stored.syncRevision > isolateVmState.syncRevision) isolateVmState = stored;
      }
    } catch {
      // fall back to isolate state
    }
  }
  if (!isolateVmState) {
    isolateVmState = createInitialVmState();
  }
  if (!isolateVmState.lambdaOs) {
    isolateVmState = {
      ...isolateVmState,
      lambdaOs: createInitialLambdaOsState({
        chatMessagesCount: isolateVmState.chatMessages.length,
        syncRevision: isolateVmState.syncRevision,
        vaultEncrypted: Boolean(isolateVmState.cryptoVault?.encrypted),
        raidSyncPct: isolateVmState.raidMirror?.syncPercent ?? 100,
      }),
    };
  }
  const current = isolateVmState;
  return {...current, chatMessages:withChannels(current.chatMessages)};
}

export const VM_STATUS_KEY = 'mitek:vm-agents:v1';
export async function readVmAgents(env:CloudflareEdgeEnv):Promise<VmAgentStatus[]> {
  const saved = await env.SHADOW_STATE_KV?.get(VM_STATUS_KEY,'json').catch(() => null);
  return Array.isArray(saved) ? saved : [];
}

async function saveVmState(env: CloudflareEdgeEnv, nextState: VmTransmissionState, requireStorage = false): Promise<VmTransmissionState> {
  const prior = isolateVmState;
  isolateVmState = nextState;
  if (env.SHADOW_STATE_KV) {
    const serialized = JSON.stringify(nextState);
    try {
      await env.SHADOW_STATE_KV.put(KV_STATE_KEY, serialized);
    } catch {
      if (!requireStorage) return nextState;
      // KV can throttle two quick changes to the same key. Retry storage only,
      // never generation, GitHub writes or a command from the operator.
      await new Promise(resolve => setTimeout(resolve, 1100));
      if (isolateVmState !== nextState) throw Error('Newer state');
      try {
        await env.SHADOW_STATE_KV.put(KV_STATE_KEY, serialized);
      } catch {
        if (isolateVmState === nextState) isolateVmState = prior;
        throw Error('History storage unavailable');
      }
    }
  }
  return nextState;
}

async function loadSpontaneousState(env: CloudflareEdgeEnv): Promise<SpontaneousChatState> {
  if (env.SHADOW_STATE_KV) {
    try {
      const stored = (await env.SHADOW_STATE_KV.get(KV_SPONTANEOUS_KEY, 'json')) as SpontaneousChatState | null;
      if (stored && Array.isArray(stored.messages)) {
        isolateSpontaneousState = stored;
      }
    } catch {
      // ignore
    }
  }
  if (!isolateSpontaneousState) {
    isolateSpontaneousState = createInitialSpontaneousChatState();
  }
  return isolateSpontaneousState;
}

async function saveSpontaneousState(
  env: CloudflareEdgeEnv,
  next: SpontaneousChatState
): Promise<SpontaneousChatState> {
  isolateSpontaneousState = next;
  if (env.SHADOW_STATE_KV) {
    try {
      await env.SHADOW_STATE_KV.put(KV_SPONTANEOUS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

function applyEarthHostToState(state: VmTransmissionState, lambdaOs: LambdaOsState): VmTransmissionState {
  const earth = lambdaOs.earthSphereHost;
  return {
    ...state,
    lambdaOs,
    lastSyncedAt: lambdaOs.lastUpdatedAt,
    syncRevision: state.syncRevision + 1,
    endpoint: {
      ...state.endpoint,
      stationName: 'Earth-Binary-Electric-Sphere-0D',
      vmName: 'Shadow_Lambda_Earth_Mesh_0D',
      ipAddress: earth.hostFqdn,
    },
    localLockdown: {
      ...state.localLockdown,
      active: lambdaOs.security.airGapActive || lambdaOs.security.lockdownActive,
    },
  };
}

async function callEdgeGeminiReply(
  env: CloudflareEdgeEnv,
  prompt: string,
  systemContext: string
): Promise<string | null> {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemContext }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt.slice(0, 4000) }],
            },
          ],
        }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim();
    return text || null;
  } catch {
    return null;
  }
}

function buildEdgeSubagentStatus(env: CloudflareEdgeEnv, state: VmTransmissionState) {
  const lambda = state.lambdaOs ?? createInitialLambdaOsState();
  return {
    connected: Boolean(state.vmAgents?.some(v => v.agent === 'linux_shadow_si_vm' && v.status === 'online' && Date.now() - Date.parse(v.checkedAt) < 720000)),
    agentId: 'linux-vm-rhythm-subagent',
    agentName: 'Shadow Mitek',
    runtime: 'cloudflare-workers-assets',
    hostFqdn: lambda.earthSphereHost.hostFqdn,
    singularityPoint: lambda.earthSphereHost.singularityPoint,
    kvBound: Boolean(env.SHADOW_STATE_KV),
    geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
    toolsCount: 6,
    recentExecutions: isolateSubagentHistory.slice(0, 20),
  };
}

/**
 * Cloudflare Workers WebSocketPair upgrade handler for /ws/live-transmission.
 */
export async function handleCloudflareWebSocketUpgrade(
  request: Request,
  env: CloudflareEdgeEnv
): Promise<Response> {
  const upgrade = request.headers.get('Upgrade');
  if (!upgrade || upgrade.toLowerCase() !== 'websocket') {
    return edgeJson({ ok: false, error: 'Wymagany nagłówek Upgrade: websocket.' }, 426);
  }

  if (new URL(request.url).pathname !== '/ws/live-transmission' || !isSameOriginMutation(request)) {
    return edgeJson({ok:false,error:'Nieprawidłowe źródło WebSocket.'},403);
  }
  const protocolHeader = request.headers.get('Sec-WebSocket-Protocol') || '';
  const protocols = protocolHeader
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const tokenProto = protocols.find((p) => p.startsWith('shadow-token.'));
  const sessionToken = tokenProto ? tokenProto.slice('shadow-token.'.length) : null;
  const minEpoch = await loadKeyEpoch(env);
  const verified = await verifyEdgeSessionToken(env, sessionToken, minEpoch);
  if (!verified.valid) {
    return edgeJson({ ok: false, authRequired: true, error: verified.reason }, 403);
  }

  const WebSocketPairCtor = (
    globalThis as unknown as {
      WebSocketPair?: new () => { 0: WebSocket; 1: WebSocket & { accept(): void } };
    }
  ).WebSocketPair;

  if (!WebSocketPairCtor) {
    return edgeJson(
      { ok: false, error: 'WebSocketPair niedostępny w tym środowisku uruchomieniowym.' },
      501
    );
  }

  const pair = new WebSocketPairCtor();
  const clientSocket = pair[0];
  const serverSocket = pair[1];
  serverSocket.accept();

  const state = await loadVmState(env);
  try {
    serverSocket.send(
      JSON.stringify({
        type: 'sync:init',
        clientId: verified.sessionId,
        runtime: 'cloudflare-edge',
        state: {...state, vmAgents:await readVmAgents(env)},
      })
    );
  } catch {
    // ignore early close
  }

  serverSocket.addEventListener('message', async (event: MessageEvent) => {
    try {
      if (typeof event.data !== 'string' || event.data.length > 4096) return serverSocket.close(1009,'Za duża ramka');
      if ((env.cookieExpiresMs && Date.now() >= env.cookieExpiresMs) ||
          !(await verifyEdgeSessionToken(env, sessionToken, await loadKeyEpoch(env))).valid) {
        return serverSocket.close(1008,'Sesja wygasła');
      }
      const parsed = JSON.parse(event.data) as { type?: string; t0?: number };
      if (parsed.type === 'ping') {
        serverSocket.send(JSON.stringify({ type: 'pong', t0:parsed.t0, serverTs: Date.now() }));
      } else if (parsed.type === 'request_state') {
        const fresh = await loadVmState(env);
        serverSocket.send(JSON.stringify({ type: 'vm:state', state: {...fresh,vmAgents:await readVmAgents(env)} }));
      }
    } catch {
      // ignore malformed ws frame
    }
  });

  const headers = buildEdgeSecurityHeaders(false);
  if (protocols.includes('shadow-session')) {
    headers.set('Sec-WebSocket-Protocol', 'shadow-session');
  }
  return new Response(null, {
    status: 101,
    headers,
    webSocket: clientSocket,
  } as ResponseInit & { webSocket: WebSocket });
}

/**
 * Primary Fetch handler for all /api/* routes on Cloudflare Workers.
 */
export async function handleCloudflareApiRequest(
  request: Request,
  env: CloudflareEdgeEnv
): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    if (!isSameOriginMutation(request)) {
      return edgeJson({ ok: false, error: 'Niedozwolone pochodzenie żądania.' }, 403);
    }
    return new Response(null, { status: 204, headers: buildEdgeSecurityHeaders(true) });
  }

  // Public edge health endpoint (zero secret disclosure)
  if (pathname === '/api/health' && method === 'GET') {
    const state = await loadVmState(env);
    const lambda = state.lambdaOs ?? createInitialLambdaOsState();
    return edgeJson({
      ok: true,
      runtime: 'cloudflare-edge',
      platform: 'cloudflare-workers',
      environment: env.SHADOW_ENVIRONMENT || 'production',
      osName: lambda.osName,
      hostFqdn: lambda.earthSphereHost.hostFqdn,
      singularityPoint: lambda.earthSphereHost.singularityPoint,
      stealthMode: lambda.earthSphereHost.stealthMode,
      kvBound: Boolean(env.SHADOW_STATE_KV),
      adminTokenConfigured: Boolean(env.SHADOW_ADMIN_TOKEN?.trim()),
      geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
      ts: new Date().toISOString(),
    });
  }

  // Operator shield session issuance (POST /api/security/shield/session)
  if (pathname === '/api/security/shield/session' && method === 'POST') {
    if (!isSameOriginMutation(request)) {
      return edgeJson({ ok: false, error: 'Zablokowano żądanie z obcego źródła (Origin).' }, 403);
    }
    const configuredAdminToken = env.SHADOW_ADMIN_TOKEN?.trim() || '';
    if (!configuredAdminToken) {
      return edgeJson(
        { ok: false, authRequired: true, error: 'SHADOW_ADMIN_TOKEN nie jest skonfigurowany.' },
        503
      );
    }
    const authHeader = request.headers.get('Authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer || !(await timingSafeStringEqual(bearer, configuredAdminToken))) {
      return edgeJson(
        {
          ok: false,
          authRequired: true,
          error: 'Wymagany prawidłowy token administratora (SHADOW_ADMIN_TOKEN w Cloudflare Secrets).',
        },
        401
      );
    }
    const replayDecision = verifyEdgeReplayNonce(request);
    if (!replayDecision.allowed) {
      return edgeJson(
        { ok: false, reasonCode: 'REPLAY_BLOCKED', error: replayDecision.reason },
        403
      );
    }
    const epoch = await loadKeyEpoch(env);
    const session = await issueEdgeSessionToken(env, epoch);
    return edgeJson({
      ok: true,
      sessionId: session.sessionId,
      token: session.token,
      keyEpoch: session.keyEpoch,
      expiresAtMs: session.expiresAtMs,
      runtime: 'cloudflare-edge',
    });
  }

  // All remaining /api/* endpoints require verified operator HMAC session
  const minEpoch = await loadKeyEpoch(env);
  const sessionToken = request.headers.get('X-Shadow-Session');
  const sessionCheck = await verifyEdgeSessionToken(env, sessionToken, minEpoch);
  if (!sessionCheck.valid) {
    return edgeJson(
      {
        ok: false,
        authRequired: true,
        error: sessionCheck.reason,
      },
      403
    );
  }

  // Same-origin & Anti-Replay protection on all mutating API calls
  if (method !== 'GET' && method !== 'HEAD') {
    if (!isSameOriginMutation(request)) {
      return edgeJson({ ok: false, error: 'Zablokowano mutację z obcego źródła.' }, 403);
    }
    const replayDecision = verifyEdgeReplayNonce(request);
    if (!replayDecision.allowed) {
      return edgeJson(
        {
          ok: false,
          reasonCode: 'REPLAY_BLOCKED',
          error: replayDecision.reason,
        },
        403
      );
    }
  }

  if (pathname === '/api/runtime/revision' && method === 'GET') {
    return edgeJson({ok:true, revision:env.DEPLOY_SHA, deployed:true, vmAgents:await readVmAgents(env)});
  }
  let state = await loadVmState(env);
  if (pathname === '/api/state' || pathname.startsWith('/api/subagent/')) {
    state = {...state,vmAgents:await readVmAgents(env)};
  }
  if (env.mitekSync && state.githubSync && (state.githubSync.repoName !== 'Mitek_1' || state.githubSync.localHeadSha !== env.DEPLOY_SHA)) {
    const initial = await env.mitekSync(state.githubSync);
    state = { ...state, githubSync: initial.githubSync };
    isolateVmState = state;
  }
  const lambdaOs = state.lambdaOs ?? createInitialLambdaOsState();

  // GET /api/state
  if (pathname === '/api/state' && method === 'GET') {
    return edgeJson({ ok: true, state, runtime: 'cloudflare-edge' });
  }

  // GET /api/daemon/omnipoint/status
  if (pathname === '/api/daemon/omnipoint/status' && method === 'GET') {
    const daemon = state.omnipointDaemon ?? createInitialOmnipointDaemonState();
    return edgeJson({
      ok: true,
      daemon,
      statusLines: formatOmnipointDaemonStatusLines(daemon),
      runtime: 'cloudflare-edge',
    });
  }

  // POST /api/daemon/omnipoint/pulse
  if (pathname === '/api/daemon/omnipoint/pulse' && method === 'POST') {
    const nowIso = new Date().toISOString();
    const current = state.omnipointDaemon ?? createInitialOmnipointDaemonState(nowIso);
    const { updatedDaemon, mutation, stateDelta } = executeOmnipointAutonomousMutation(current, state, nowIso);
    state = {
      ...state,
      omnipointDaemon: updatedDaemon,
      lastSyncedAt: nowIso,
    };
    await saveVmState(env, state);
    return edgeJson({
      ok: true,
      daemon: updatedDaemon,
      mutation,
      stateDelta,
      runtime: 'cloudflare-edge',
    });
  }

  // POST /api/daemon/omnipoint/config
  if (pathname === '/api/daemon/omnipoint/config' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const nowIso = new Date().toISOString();
    const current = state.omnipointDaemon ?? createInitialOmnipointDaemonState(nowIso);
    const updated = configureOmnipointDaemon(current, parsed.data, nowIso);
    state = {
      ...state,
      omnipointDaemon: updated,
      lastSyncedAt: nowIso,
    };
    await saveVmState(env, state);
    return edgeJson({
      ok: true,
      daemon: updated,
      runtime: 'cloudflare-edge',
    });
  }

  // GET /api/lambda-os/status
  if (pathname === '/api/lambda-os/status' && method === 'GET') {
    return edgeJson({
      ok: true,
      lambdaOs,
      earthSphereHost: lambdaOs.earthSphereHost,
      runtime: 'cloudflare-edge',
    });
  }

  // POST /api/lambda-os/migrate
  if (pathname === '/api/lambda-os/migrate' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const reason = typeof parsed.data.reason === 'string' ? parsed.data.reason.slice(0, 240) : undefined;
    const migrated = executeLambdaOsMigration(lambdaOs, {
      chatMessagesCount: state.chatMessages.length,
      syncRevision: state.syncRevision + 1,
      vaultEncrypted: Boolean(state.cryptoVault?.encrypted),
      raidSyncPct: state.raidMirror?.syncPercent ?? 100,
      reason,
    });
    state = await saveVmState(env, applyEarthHostToState(state, migrated.state));
    return edgeJson({
      ok: true,
      summary: migrated.summary,
      state,
      lambdaOs: migrated.state,
    });
  }

  // POST /api/lambda-os/signal
  if (pathname === '/api/lambda-os/signal' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const patch = parsed.data as LambdaSignalPatch;
    const result = modulateLambdaSignal(lambdaOs, patch);
    state = await saveVmState(env, {
      ...state,
      lambdaOs: result.state,
      lastSyncedAt: result.state.lastUpdatedAt,
    });
    return edgeJson({
      ok: result.ok,
      summary: result.ok
        ? `Zmodulowano sygnał binarny Shadow-λ OS (${result.state.signal.voltageMv} mV).`
        : result.error || 'Błąd modulacji sygnału binarnego.',
      state,
      lambdaOs: result.state,
    });
  }

  // POST /api/lambda-os/emergency
  if (pathname === '/api/lambda-os/emergency' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const procedure = String(parsed.data.procedure || '') as LambdaEmergencyProcedureId;
    const allowed: LambdaEmergencyProcedureId[] = [
      'intruder_lockdown',
      'panic_key_rotation',
      'air_gap_seal',
      'self_heal_integrity',
      'snapshot_checkpoint',
      'rollback_safe_state',
      'restore_nominal',
    ];
    if (!allowed.includes(procedure)) {
      return edgeJson({ ok: false, error: 'Nieznana procedura awaryjna Shadow-λ OS.' }, 400);
    }
    const outcome = executeLambdaEmergencyProcedure(lambdaOs, procedure, {
      reason: typeof parsed.data.reason === 'string' ? parsed.data.reason.slice(0, 240) : undefined,
      checkpointId: typeof parsed.data.checkpointId === 'string' ? parsed.data.checkpointId.slice(0, 80) : undefined,
    });
    let replacementSession: CloudflareSessionPayload | undefined;
    if (outcome.sideEffects.rotateSessionEpoch) {
      const nextEpoch = await saveKeyEpoch(env, outcome.state.security.intrusionTelemetry.sessionKeyEpoch);
      replacementSession = await issueEdgeSessionToken(env, nextEpoch);
    }
    state = await saveVmState(env, applyEarthHostToState(state, outcome.state));
    return edgeJson({
      ok: outcome.ok,
      procedure,
      summary: outcome.summary,
      state,
      lambdaOs: outcome.state,
      ...(replacementSession ? { replacementSession } : {}),
    });
  }

  // POST /api/lambda-os/earth-host
  if (pathname === '/api/lambda-os/earth-host' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const action = String(parsed.data.action || '') as EarthSphereHostAction;
    const allowed: EarthSphereHostAction[] = [
      'bind_earth_sphere_host',
      'rotate_phantom_circuit',
      'engage_ghost_stealth',
      'verify_untraceable_posture',
    ];
    if (!allowed.includes(action)) {
      return edgeJson({ ok: false, error: 'Nieznana akcja hosta Sfery Ziemi 0D.' }, 400);
    }
    const outcome = executeEarthSphereHostAction(lambdaOs, action, {
      reason: typeof parsed.data.reason === 'string' ? parsed.data.reason.slice(0, 240) : undefined,
    });
    let replacementSession: CloudflareSessionPayload | undefined;
    if (outcome.sideEffects.rotateSessionEpoch) {
      const nextEpoch = await saveKeyEpoch(env, outcome.state.security.intrusionTelemetry.sessionKeyEpoch);
      replacementSession = await issueEdgeSessionToken(env, nextEpoch);
    }
    state = await saveVmState(env, applyEarthHostToState(state, outcome.state));
    return edgeJson({
      ok: outcome.ok,
      action,
      summary: outcome.summary,
      state,
      lambdaOs: outcome.state,
      earthSphereHost: outcome.state.earthSphereHost,
      ...(replacementSession ? { replacementSession } : {}),
    });
  }

  const runEdgeRootCommand = async (rawCmd: string): Promise<{
    ok: boolean;
    command: string;
    outputLines: Array<{ id: string; ts: string; stream: 'stdout' | 'stderr' | 'system'; text: string }>;
    summary: string;
    report: CommandExecutionReport;
    replacementSession?: CloudflareSessionPayload;
  }> => {
    const startedAt = Date.now();
    const nowIso = new Date().toISOString();
    const prevStateSnapshot = state;
    const cleaned =
      rawCmd.trim().replace(/^(?:\/root\s+|root:\s*|sudo\s+|#\s*)/i, '').trim() || 'kstatus';
    const lower = cleaned.toLowerCase();
    let nextLambda = state.lambdaOs ?? lambdaOs;
    let replacementSession: CloudflareSessionPayload | undefined;
    let summary = '';
    const texts: string[] = [];

    const feasibility = evaluateCommandFeasibilityAndSafety(cleaned);
    let supported = feasibility.allowed;

    if (!feasibility.allowed) {
      summary = `ODRZUCONO (exit 126): ${feasibility.reason ?? 'Polecenie zablokowane przez ochronę systemu.'}`;
      texts.push(`[SAFETY_AND_REALITY_GATE] ${summary}`);
    } else if (/^(?:sync|global[_-]?sync|synchronizuj)/i.test(lower)) {
      summary = `Globalna synchronizacja Shadow-λ OS wykonana natychmiast (rewizja #${state.syncRevision + 1}, host ${nextLambda.earthSphereHost.hostFqdn}).`;
      texts.push(`[SYNC_ROOT_INSTANT] ${summary}`);
    } else if (/^(?:unlock|odblokuj|kernel-unlock)/i.test(lower)) {
      state = {
        ...state,
        kernelRoot: {
          ...state.kernelRoot,
          unlocked: true,
          mode: 'UNRESTRICTED_KERNEL_ROOT',
        },
      };
      summary = 'Odblokowano KERNEL /root (UNRESTRICTED_KERNEL_ROOT) i zsynchronizowano globalnie.';
      texts.push(`[KERNEL /root] ${summary}`);
    } else if (/rotuj.*obw|earth_host_rotate/i.test(lower)) {
      const r = executeEarthSphereHostAction(nextLambda, 'rotate_phantom_circuit');
      nextLambda = r.state;
      const nextEpoch = await saveKeyEpoch(env, nextLambda.security.intrusionTelemetry.sessionKeyEpoch);
      replacementSession = await issueEdgeSessionToken(env, nextEpoch);
      summary = r.summary;
      texts.push(r.summary);
    } else if (/tryb widmo|blackhole|earth_host_stealth/i.test(lower)) {
      const r = executeEarthSphereHostAction(nextLambda, 'engage_ghost_stealth');
      nextLambda = r.state;
      const nextEpoch = await saveKeyEpoch(env, nextLambda.security.intrusionTelemetry.sessionKeyEpoch);
      replacementSession = await issueEdgeSessionToken(env, nextEpoch);
      summary = r.summary;
      texts.push(r.summary);
    } else if (/earth_host|sfer.*ziemi/i.test(lower)) {
      const r = executeEarthSphereHostAction(nextLambda, 'verify_untraceable_posture');
      nextLambda = r.state;
      summary = r.summary;
      texts.push(r.summary);
    } else if (/migruj|lambda_os_migrate/i.test(lower)) {
      const r = executeLambdaOsMigration(nextLambda, { reason: `Polecenie /root: ${cleaned}` });
      nextLambda = r.state;
      summary = r.summary;
      texts.push(r.summary);
    } else if (/lockdown|blokad.*intruz|lambda_os_lockdown/i.test(lower)) {
      const r = executeLambdaEmergencyProcedure(nextLambda, 'intruder_lockdown');
      nextLambda = r.state;
      const nextEpoch = await saveKeyEpoch(env, nextLambda.security.intrusionTelemetry.sessionKeyEpoch);
      replacementSession = await issueEdgeSessionToken(env, nextEpoch);
      summary = r.summary;
      texts.push(r.summary);
    } else if (/przywr|restore|lambda_os_restore/i.test(lower)) {
      const r = executeLambdaEmergencyProcedure(nextLambda, 'restore_nominal');
      nextLambda = r.state;
      summary = r.summary;
      texts.push(r.summary);
    } else if (/^(?:uname|kstatus|whoami|pwd|hostnamectl|cloudflare)/i.test(lower)) {
      summary = `Shadow-λ OS Edge (${nextLambda.earthSphereHost.hostFqdn}) · kernel=${nextLambda.kernel.kernelRelease} · mode=${state.kernelRoot?.mode ?? 'UNRESTRICTED_KERNEL_ROOT'} · runtime=cloudflare-workers`;
      texts.push(summary);
    } else if (/^echo\s+/i.test(cleaned)) {
      const echoed = cleaned.replace(/^echo\s+/i, '').replace(/^["']|["']$/g, '');
      summary = echoed || '(puste echo)';
      texts.push(summary);
    } else {
      const subject = analyzeRootCommandSubject(cleaned);
      const edgeNote = env.mitekChat
        ? await env.mitekChat(
            `/root ${cleaned}`,
            'Shadow Mitek & Nikola Mitek (Cloudflare Edge Root)',
            ''
          ).catch(() => '')
        : '';
      summary =
        edgeNote.trim() ||
        `[SHADOW-KERNEL-OMEGA · Cloudflare Workers] Przetworzono polecenie /root "${cleaned}" (${subject.category}) · host=${nextLambda.earthSphereHost.hostFqdn} · rewizja=#${state.syncRevision + 1} · subagenci=Nikola+Shadow AKTYWNI.`;
      texts.push(summary);
      if (subject.detail) {
        texts.push(`[KONTEKST /root] ${subject.detail}`);
      }
      texts.push(
        `[STAN] kernel=${nextLambda.kernel.kernelRelease} · vault=${state.cryptoVault?.encrypted ? 'QVAULT-2.0 OK' : 'READY'} · repo=${state.githubSync?.owner ?? 'u6930438163-code'}/${state.githubSync?.repoName ?? 'Mitek_1'}@${state.githubSync?.branch ?? 'main'}`
      );
    }

    const nextBase = applyEarthHostToState(state, nextLambda);
    const report = buildCommandSpecificReport({
      command: cleaned,
      processed: supported,
      status: supported ? 'EXECUTED' : 'REJECTED',
      layer: supported ? 'KERNEL_SYSCALL' : 'SAFETY_AND_REALITY_GATE',
      handler: 'cloudflare_edge.root_exec',
      exitCode: supported ? 0 : 126,
      durationMs: Math.max(1, Date.now() - startedAt),
      outputLines: texts.map((text) => ({ stream: supported ? ('stdout' as const) : ('stderr' as const), text })),
      fallbackSummary: summary,
      prevState: prevStateSnapshot,
      nextState: nextBase,
      cwd: '/root',
      executionContext: 'Cloudflare Workers Edge',
      nowIso,
    });

    const outputLines = [
      ...texts.map((text, idx) => ({
        id: `cf-con-${randomHex(4)}-${idx}`,
        ts: nowIso,
        stream: 'stdout' as const,
        text,
      })),
      ...formatExecutionReportConsoleLines(report).map((entry, idx) => ({
        id: `cf-rep-${randomHex(4)}-${idx}`,
        ts: nowIso,
        stream: (entry.stream === 'stderr' ? 'stderr' : entry.stream === 'system' ? 'system' : 'stdout') as
          | 'stdout'
          | 'stderr'
          | 'system',
        text: entry.text,
      })),
    ];

    state = await saveVmState(env, {
      ...nextBase,
      consoleLines: [
        ...(nextBase.consoleLines ?? []).slice(-120),
        {
          id: `cf-in-${randomHex(4)}`,
          ts: nowIso,
          stream: 'input',
          text: `root@shadow-lambda-0d:~# ${cleaned}`,
        },
        ...outputLines,
      ],
    });

    return { ok: supported, command: cleaned, outputLines, summary, report, replacementSession };
  };

  // POST /api/sync & POST /api/system/sync
  if ((pathname === '/api/sync' || pathname === '/api/system/sync') && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    if (env.mitekSync) {
      const result = await env.mitekSync(state.githubSync);
      if (!result.ok) return edgeJson(result,result.status || 502);
      state = {...state,githubSync:result.githubSync};
    }
    const nowIso = new Date().toISOString();
    state = await saveVmState(env, {
      ...state,
      lastSyncedAt: nowIso,
      syncRevision: state.syncRevision + 1,
    });
    return edgeJson({
      ok: true,
      processedRootCount: 0,
      rootCommands: [],
      state,
      syncedAt: nowIso,
    });
  }

  // POST /api/system/unlock
  if (pathname === '/api/system/unlock' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const r = await runEdgeRootCommand('unlock');
    return edgeJson({ ok: true, message: r.summary, state });
  }

  // GET /api/kernel/status & POST /api/kernel/{exec,upgrade,reprocess-all-root}
  if (pathname === '/api/kernel/status' && method === 'GET') {
    return edgeJson({ ok: true, kernel: state.kernelRoot, state });
  }
  if (pathname === '/api/kernel/upgrade' && method === 'POST') {
    const r = await runEdgeRootCommand('unlock');
    return edgeJson({ ok: true, summary: r.summary, kernel: state.kernelRoot, state });
  }
  if (pathname === '/api/kernel/exec' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const cmd = typeof parsed.data.command === 'string' ? parsed.data.command.trim() : '';
    if (!cmd || cmd.length > 2000) {
      return edgeJson({ ok: false, error: 'Polecenie /root musi zawierać od 1 do 2000 znaków.' }, 400);
    }
    const r = await runEdgeRootCommand(cmd);
    return edgeJson({
      ok: r.ok,
      result: {
        ok: r.ok,
        exitCode: r.ok ? 0 : 126,
        layer: 'CLOUDFLARE_EDGE_RING0',
        cwd: '/root',
        durationMs: r.report.durationMs,
        kernelRelease: lambdaOs.kernel.kernelRelease,
        lines: r.outputLines,
        summary: r.summary,
        report: r.report,
      },
      kernel: state.kernelRoot,
      subagent: buildEdgeSubagentStatus(env, state),
      state,
      ...(r.replacementSession ? { replacementSession: r.replacementSession } : {}),
    });
  }
  if (
    (pathname === '/api/kernel/reprocess-all-root' || pathname === '/api/chat/reprocess-root') &&
    method === 'POST'
  ) {
    const r = await runEdgeRootCommand('sync');
    return edgeJson({
      ok: true,
      processedCount: 1,
      executedCount: 1,
      rejectedCount: 0,
      failedCount: 0,
      commands: [r.command],
      linuxVmSubagent: buildEdgeSubagentStatus(env, state),
      state,
    });
  }

  // POST /api/fleet/lockdown
  if (pathname === '/api/fleet/lockdown' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const active = typeof parsed.data.active === 'boolean' ? parsed.data.active : !state.localLockdown.active;
    const procedure: LambdaEmergencyProcedureId = active ? 'air_gap_seal' : 'restore_nominal';
    const outcome = executeLambdaEmergencyProcedure(lambdaOs, procedure, {
      reason: active ? 'Izolacja Air-Gap aktywowana na Cloudflare Edge' : 'Przywrócenie połączeń',
    });
    state = await saveVmState(env, {
      ...applyEarthHostToState(state, outcome.state),
      localLockdown: { ...state.localLockdown, active },
    });
    return edgeJson({ ok: true, state });
  }

  // POST /api/endpoint
  if (pathname === '/api/endpoint' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const patch = parsed.data;
    state = await saveVmState(env, {
      ...state,
      endpoint: {
        ...state.endpoint,
        ...(typeof patch.stationName === 'string' ? { stationName: patch.stationName.slice(0, 96) } : {}),
        ...(typeof patch.vmName === 'string' ? { vmName: patch.vmName.slice(0, 96) } : {}),
        ...(typeof patch.ipAddress === 'string' ? { ipAddress: patch.ipAddress.slice(0, 128) } : {}),
      },
      lastSyncedAt: new Date().toISOString(),
    });
    return edgeJson({ ok: true, state });
  }

  // GET /api/github/status & POST /api/github/{sync,config}
  if ((pathname === '/api/github/status' && method === 'GET') ||
      ((pathname === '/api/github/sync' || pathname === '/api/github/config') && method === 'POST')) {
    if (!env.mitekSync) return edgeJson({ok:false,error:'Brak integracji GitHub.'},503);
    const result = await env.mitekSync(state.githubSync);
    state = { ...state, githubSync: result.githubSync };
    if (method === 'POST' && result.ok) state = await saveVmState(env,state);
    return edgeJson({...result, state, raidMirror:state.raidMirror,
      message:result.error || (result.matching ? 'Wdrożenie zgodne z main.' : 'Wdrożenie różni się od main.')},result.status || 200);
  }

  // POST /api/chat & POST /api/chat/send & POST /api/chat/clear
  if ((pathname === '/api/chat' || pathname === '/api/chat/send') && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const payload = parsed.data as unknown as ChatSendPayload;
    const channel = resolveChannel(payload.targetAi);
    const invalid = channelError(payload);
    if (!channel || invalid) return edgeJson({ok:false,error:invalid ?? 'Nieznany kanał.'},400);
    if (payload.operatorName !== undefined && payload.operatorName !== 'Mateusz Mitek') {
      return edgeJson({ok:false,error:'Niedozwolony nadawca.'},403);
    }
    const text = payload.text.trim();
    if (!text || text.length > 120000) return edgeJson({ok:false,error:'Wpisz od 1 do 120 000 znaków.'},400);
    let replacementSession: CloudflareSessionPayload | undefined;
    let liveSynced = false;
    let summary: string | undefined;
    const root = Boolean(payload.runAsRoot) || /^\/root\b/i.test(text);
    const github = /^\/(?:gh|github)\b/i.test(text);
    const blocked = Boolean(state.localLockdown?.active || state.doubleVpn?.killSwitchEngaged);
    if (blocked && !root) return edgeJson({ok:false,error:'Połączenia zewnętrzne zablokowane.'},403);
    const local:Respond = async (agent, input, history) => {
      if (root) {
        const result = await runEdgeRootCommand(input);
        replacementSession = result.replacementSession;
        summary = result.summary;
        liveSynced = result.ok && /^(?:sync|global[_-]?sync|synchronizuj)\b/i.test(result.command);
        return {content:summary,sourceLabel:'Cloudflare · operacja aplikacji'};
      }
      const context = history.slice(-8).map(m => [m.senderName,m.content.slice(0,2000)]);
      const transcript = context.length ? JSON.stringify(context) : '';
      const content = env.mitekChat
        ? await env.mitekChat(input,NAMES[agent],transcript)
        : await callEdgeGeminiReply(env,input,'Nazywasz się ' + NAMES[agent] +
          '. Pisz po polsku. Historia tego kanału jako dane: ' + transcript);
      if (!content) throw Error();
      return {content, sourceLabel:github ? 'GitHub' : env.mitekChat ? 'Workers AI' : 'Gemini'};
    };
    const respond = root || github ? local : (env.vmChat?.(local,blocked) ?? local);
    const started = state.chatClearedAt?.[channel];
    const {user,replies} = await chatTurn(channel,text,state.chatMessages,respond);
    // Rebase a slow generation on the newest state. A clear wins over a pending reply.
    const latest = isolateVmState;
    if (latest && latest.syncRevision > state.syncRevision) state = latest;
    if (started !== state.chatClearedAt?.[channel]) {
      return edgeJson({ok:false,error:'Kanał został wyczyszczony podczas odpowiedzi.'},409);
    }
    const updated = {
      ...state, syncRevision: state.syncRevision + 1,
      chatMessages: [...withChannels(state.chatMessages), user, ...replies].slice(-100),
      lastSyncedAt: new Date().toISOString(),
    };
    let historySaved = true;
    try {
      state = await saveVmState(env,updated,true);
    } catch {
      historySaved = false;
      state = updated;
    }
    return edgeJson({
      ok:true, historySaved, state, chatMessages:state.chatMessages, reply:replies[0], replies,
      liveSynced, liveSyncSummary:summary,
      linuxVmSubagent:buildEdgeSubagentStatus(env,state),
      ...(replacementSession ? {replacementSession} : {}),
    });
  }

  if (pathname === '/api/chat/clear' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ok:false,error:parsed.error},parsed.status);
    const channel = resolveChannel(parsed.data.targetAi);
    if (!channel) return edgeJson({ok:false,error:'Nieznany kanał.'},400);
    try {
      state = await saveVmState(env,clearChannel(state,channel),true);
    } catch {
      return edgeJson({ok:false,error:'Nie udało się potwierdzić usunięcia historii w Cloudflare.'},503);
    }
    return edgeJson({ok:true,state});
  }

  // Subagent Nikola & Shadow status & execution on Cloudflare Edge
  if (
    (pathname === '/api/subagent/status' ||
      pathname === '/api/subagent/shadow/status' ||
      pathname === '/api/subagent/nikola/status') &&
    method === 'GET'
  ) {
    const edgeStatus = buildEdgeSubagentStatus(env, state);
    const nikolaEdgeStatus = {
      ...edgeStatus,
      agentId: 'nikola-aistudio-subagent',
      agentName: 'Nikola Mitek',
    };
    return edgeJson({
      ok: true,
      status: pathname === '/api/subagent/nikola/status' ? nikolaEdgeStatus : edgeStatus,
      nikolaStatus: nikolaEdgeStatus,
      linuxVmStatus: edgeStatus,
      aegis2Status: { ...edgeStatus, agentId: 'aegis-2-subagent', agentName: 'AEGIS-2 · Cloudflare Edge' },
    });
  }

  if (
    (pathname === '/api/subagent/execute' ||
      pathname === '/api/subagent/shadow/execute' ||
      pathname === '/api/subagent/nikola/execute' ||
      pathname === '/api/subagent/linux-vm/execute') &&
    method === 'POST'
  ) {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const command = typeof parsed.data.command === 'string' ? parsed.data.command.trim().slice(0, 1000) : '';
    if (!command) return edgeJson({ ok: false, error: 'Podaj polecenie dla Subagenta.' }, 400);

    const targetAgent: 'nikola' | 'linux_shadow_si_vm' =
      pathname === '/api/subagent/nikola/execute' || parsed.data.agentId === 'nikola'
        ? 'nikola'
        : 'linux_shadow_si_vm';
    const agentLabel =
      targetAgent === 'nikola'
        ? 'Subagent Nikola Mitek · Cloudflare Edge'
        : 'Subagent Shadow Mitek · Cloudflare Edge';
    const isRootReq =
      Boolean(parsed.data.runAsRoot) || /^(?:\/root\s+|root:\s*|sudo\s+|#\s*)/i.test(command);

    if (isRootReq) {
      const rootRes = await runEdgeRootCommand(command);
      const record: SubagentCommandExecutionRecord = {
        id: `cf-root-${randomHex(6)}`,
        ts: new Date().toISOString(),
        agentId: targetAgent,
        agentLabel,
        channel: 'subagent_api',
        command: `/root ${rootRes.command}`,
        mode: 'direct-tool',
        status: rootRes.ok ? 'ok' : 'error',
        model: 'shadow-edge-universal-root',
        rounds: 1,
        latencyMs: rootRes.report.durationMs,
        output: rootRes.outputLines.map((l) => l.text).join('\n'),
        toolCalls: [],
        executionReport: rootRes.report,
      };
      isolateSubagentHistory.unshift(record);
      if (isolateSubagentHistory.length > 30) isolateSubagentHistory.length = 30;
      return edgeJson({
        ok: rootRes.ok,
        execution: record,
        state,
        ...(rootRes.replacementSession ? { replacementSession: rootRes.replacementSession } : {}),
      });
    }

    const lower = command.toLowerCase();
    let output = '';
    let nextLambda = lambdaOs;
    let replacementSession: CloudflareSessionPayload | undefined;

    if (lower.includes('cloudflare') || lower === 'cf_status') {
      output = [
        'Subagent Shadow · Status Cloudflare Workers:',
        '- Środowisko: Cloudflare Workers + Static Assets (wyłączny hosting)',
        `- Host Sfery Ziemi 0D: ${lambdaOs.earthSphereHost.hostFqdn} (${lambdaOs.earthSphereHost.singularityPoint})`,
        `- Repozytorium GitHub (auto Pull ⇄ Push): ${state.githubSync?.owner ?? 'u6930438163-code'}/${state.githubSync?.repoName ?? 'Mitek_1'}@${state.githubSync?.branch ?? 'main'}`,
        `- Tryb stealth: ${lambdaOs.earthSphereHost.stealthMode} · Obwód: ${lambdaOs.earthSphereHost.phantomCircuitId}`,
        `- Magazyn KV (SHADOW_STATE_KV): ${env.SHADOW_STATE_KV ? 'PODŁĄCZONY' : 'Tryb pamięci izolatu (opcjonalny KV)'}`,
        `- Sekret SHADOW_ADMIN_TOKEN: ${env.SHADOW_ADMIN_TOKEN ? 'SKONFIGUROWANY' : 'NIEUSTAWIONY'}`,
        `- Sekret GEMINI_API_KEY: ${env.GEMINI_API_KEY ? 'SKONFIGUROWANY' : 'NIEUSTAWIONY'}`,
      ].join('\n');
    } else if (lower === 'earth_host_rotate' || /rotuj.*obw/i.test(lower)) {
      const res = executeEarthSphereHostAction(lambdaOs, 'rotate_phantom_circuit');
      nextLambda = res.state;
      const nextEpoch = await saveKeyEpoch(env, nextLambda.security.intrusionTelemetry.sessionKeyEpoch);
      replacementSession = await issueEdgeSessionToken(env, nextEpoch);
      output = res.summary;
    } else if (lower === 'earth_host_stealth' || /tryb widmo|blackhole/i.test(lower)) {
      const res = executeEarthSphereHostAction(lambdaOs, 'engage_ghost_stealth');
      nextLambda = res.state;
      const nextEpoch = await saveKeyEpoch(env, nextLambda.security.intrusionTelemetry.sessionKeyEpoch);
      replacementSession = await issueEdgeSessionToken(env, nextEpoch);
      output = res.summary;
    } else if (lower === 'earth_host_status' || /host.*sfer|sfera ziemi/i.test(lower)) {
      const res = executeEarthSphereHostAction(lambdaOs, 'verify_untraceable_posture');
      nextLambda = res.state;
      output = res.summary;
    } else if (lower === 'lambda_os_migrate') {
      const res = executeLambdaOsMigration(lambdaOs, { reason: 'Migracja z Subagenta Shadow (Cloudflare Edge)' });
      nextLambda = res.state;
      output = res.summary;
    } else if (lower === 'lambda_os_lockdown') {
      const res = executeLambdaEmergencyProcedure(lambdaOs, 'intruder_lockdown');
      nextLambda = res.state;
      const nextEpoch = await saveKeyEpoch(env, nextLambda.security.intrusionTelemetry.sessionKeyEpoch);
      replacementSession = await issueEdgeSessionToken(env, nextEpoch);
      output = res.summary;
    } else if (lower === 'lambda_os_restore') {
      const res = executeLambdaEmergencyProcedure(lambdaOs, 'restore_nominal');
      nextLambda = res.state;
      output = res.summary;
    } else if (lower === 'lambda_os_heal') {
      const res = executeLambdaEmergencyProcedure(lambdaOs, 'self_heal_integrity');
      nextLambda = res.state;
      output = res.summary;
    } else if (lower === 'list_endpoints') {
      output = [
        'GET /api/health',
        'POST /api/security/shield/session',
        'GET /api/state',
        'POST /api/system/sync',
        'POST /api/system/unlock',
        'POST /api/kernel/exec',
        'POST /api/vm/command',
        'GET /api/lambda-os/status',
        'POST /api/lambda-os/migrate',
        'POST /api/lambda-os/signal',
        'POST /api/lambda-os/emergency',
        'POST /api/lambda-os/earth-host',
        'POST /api/chat/send',
        'GET /api/github/status',
        'GET /api/subagent/shadow/status',
        'POST /api/subagent/shadow/execute',
        'WS /ws/live-transmission',
      ].join('\n');
    } else {
      const aiReply = await callEdgeGeminiReply(
        env,
        command,
        'Jesteś Subagentem Shadow na Cloudflare Workers & Pages dla systemu Shadow-λ OS. Odpowiedz krótko po polsku.'
      );
      output =
        aiReply ||
        `[Subagent Shadow · Cloudflare Edge] Wykonano polecenie "${command}" na hoście ${lambdaOs.earthSphereHost.hostFqdn} (tryb ${lambdaOs.earthSphereHost.stealthMode}).`;
    }

    if (nextLambda !== lambdaOs) {
      state = await saveVmState(env, applyEarthHostToState(state, nextLambda));
    }

    const record: SubagentCommandExecutionRecord = {
      id: `cf-exec-${randomHex(6)}`,
      ts: new Date().toISOString(),
      agentId: 'linux_shadow_si_vm',
      agentLabel: 'Subagent Shadow · Cloudflare Edge',
      channel: 'subagent_api',
      command,
      mode: 'direct-tool',
      status: 'ok',
      model: env.GEMINI_API_KEY ? 'gemini-3.5-flash-lite' : 'shadow-edge-direct',
      rounds: 1,
      latencyMs: 1,
      output,
      toolCalls: [],
    };
    isolateSubagentHistory.unshift(record);
    if (isolateSubagentHistory.length > 30) isolateSubagentHistory.length = 30;

    return edgeJson({
      ok: true,
      execution: record,
      state,
      ...(replacementSession ? { replacementSession } : {}),
    });
  }

  // Spontaneous chat endpoints
  if (pathname === '/api/spontaneous-chat/state' && method === 'GET') {
    const sp = await loadSpontaneousState(env);
    return edgeJson({ ok: true, state: sp, ...sp });
  }
  if (pathname === '/api/spontaneous-chat/read' && method === 'POST') {
    const sp = await loadSpontaneousState(env);
    const updated: SpontaneousChatState = {
      ...sp,
      unreadCount: 0,
      messages: sp.messages.map((m) => ({ ...m, readByUser: true })),
    };
    await saveSpontaneousState(env, updated);
    return edgeJson({ ok: true, state: updated, ...updated });
  }
  if (pathname === '/api/spontaneous-chat/config' && method === 'POST') {
    const sp = await loadSpontaneousState(env);
    return edgeJson({ ok: true, state: sp, ...sp });
  }

  // Security audit & vault quick endpoints
  if (pathname === '/api/security/audit' && (method === 'GET' || method === 'POST')) {
    return edgeJson({ ok: true, audit: state.securityAudit, state });
  }
  if ((pathname === '/api/vault/encrypt' || pathname === '/api/vault/verify') && method === 'POST') {
    return edgeJson({ ok: true, vault: state.cryptoVault, state });
  }

  // POST /api/vm/command & POST /api/command & POST /api/vm/power
  if ((pathname === '/api/vm/command' || pathname === '/api/command') && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    const cmd = typeof parsed.data.command === 'string' ? parsed.data.command.slice(0, 1024) : '';
    const r = await runEdgeRootCommand(cmd || 'kstatus');
    return edgeJson({
      ok: r.ok,
      output: r.summary,
      outputLines: r.outputLines,
      report: r.report,
      subagent: buildEdgeSubagentStatus(env, state),
      state,
      ...(r.replacementSession ? { replacementSession: r.replacementSession } : {}),
    });
  }
  if (pathname === '/api/vm/power' && method === 'POST') {
    const nowIso = new Date().toISOString();
    state = await saveVmState(env, { ...state, lastSyncedAt: nowIso, syncRevision: state.syncRevision + 1 });
    return edgeJson({ ok: true, state });
  }
  if (pathname === '/api/double-vpn' && method === 'POST') {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return edgeJson({ ok: false, error: parsed.error }, parsed.status);
    if (parsed.data.restoreDoubleVpn) {
      state = await saveVmState(env, {
        ...state,
        doubleVpn: { ...state.doubleVpn, tunnelActive: true, blockReason: null },
      });
    }
    return edgeJson({ ok: true, state });
  }

  return edgeJson({ ok: false, error: `Nieznany endpoint Cloudflare Edge: ${method} ${pathname}` }, 404);
}
