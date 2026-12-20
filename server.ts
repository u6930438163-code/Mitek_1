import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  buildAgentSummaries,
  executeSubagentTask,
  handleAgentChatTurn,
  runDualAuditMission,
} from './server/agents.ts';
import {
  createWorkspaceDirectory,
  deleteWorkspaceEntry,
  listWorkspaceDirectory,
  readWorkspaceFile,
  writeWorkspaceFile,
} from './server/files.ts';
import { getCloudflareStatus, getGithubStatus, pushCleanRepoToGithub } from './server/integrations.ts';
import { executeLinuxCommand } from './server/linuxShell.ts';
import {
  claimInitialAdminPassword,
  createSession,
  extractBearerToken,
  getAuthMode,
  getSession,
  isTrustedOrigin,
  revokeSession,
  verifyAdminCredential,
} from './server/security.ts';
import { StateStore } from './server/store.ts';
import { collectSystemSnapshot } from './server/sysinfo.ts';
import type { AgentId, ChatChannel, ChatMessage, ChatMode, WsPayload } from './server/types.ts';

const WORKSPACE_ROOT = process.cwd();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST?.trim() || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

const store = new StateStore(WORKSPACE_ROOT);
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });
const terminalCwds = new Map<string, string>();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

function broadcast(payload: WsPayload): void {
  const serialized = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  }
}

function getRequestToken(req: express.Request): string {
  const bearer = extractBearerToken(req.headers.authorization);
  if (bearer) return bearer;
  const headerToken = req.headers['x-mitek-session'];
  return typeof headerToken === 'string' ? headerToken.trim() : '';
}

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const token = getRequestToken(req);
  const session = getSession(token);
  if (!session) {
    res.status(401).json({ ok: false, authRequired: true, error: 'Wymagane logowanie operatora.' });
    return;
  }
  next();
}

// Public health & auth mode probe
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, version: '3.0.0', system: 'Mitek_1 Linux SI' });
});

app.get('/api/auth/mode', (_req, res) => {
  res.json({ ok: true, mode: getAuthMode(WORKSPACE_ROOT) });
});

app.post('/api/auth/setup', (req, res) => {
  if (!isTrustedOrigin(req.headers.origin, req.headers.host)) {
    res.status(403).json({ ok: false, error: 'Nieprawidłowe źródło żądania.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const result = claimInitialAdminPassword(WORKSPACE_ROOT, password);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  const session = createSession('Mateusz Mitek');
  res.json({
    ok: true,
    token: session.token,
    label: session.label,
    expiresAtMs: session.expiresAtMs,
  });
});

app.post('/api/auth/session', (req, res) => {
  if (!isTrustedOrigin(req.headers.origin, req.headers.host)) {
    res.status(403).json({ ok: false, error: 'Nieprawidłowe źródło żądania.' });
    return;
  }
  const credential =
    typeof req.body?.token === 'string'
      ? req.body.token
      : extractBearerToken(req.headers.authorization);
  const existing = getSession(getRequestToken(req));
  if (existing && !credential) {
    res.json({
      ok: true,
      token: existing.token,
      label: existing.label,
      expiresAtMs: existing.expiresAtMs,
    });
    return;
  }
  if (!verifyAdminCredential(WORKSPACE_ROOT, credential)) {
    res.status(401).json({
      ok: false,
      authRequired: true,
      mode: getAuthMode(WORKSPACE_ROOT),
      error: 'Nieprawidłowy token lub hasło administratora.',
    });
    return;
  }
  const label = typeof req.body?.label === 'string' ? req.body.label : 'Mateusz Mitek';
  const session = createSession(label);
  res.json({
    ok: true,
    token: session.token,
    label: session.label,
    expiresAtMs: session.expiresAtMs,
  });
});

app.post('/api/auth/logout', (req, res) => {
  revokeSession(getRequestToken(req));
  res.json({ ok: true });
});

// Protected API routes
app.use('/api', (req, res, next) => {
  if (
    req.path === '/health' ||
    req.path === '/auth/mode' ||
    req.path === '/auth/setup' ||
    req.path === '/auth/session' ||
    req.path === '/auth/logout'
  ) {
    next();
    return;
  }
  requireAuth(req, res, next);
});

app.get('/api/state', (_req, res) => {
  const state = store.getState();
  res.json({
    ok: true,
    state,
    agents: buildAgentSummaries(state.executions),
    metrics: collectSystemSnapshot(WORKSPACE_ROOT),
  });
});

app.get('/api/system/info', (_req, res) => {
  res.json({ ok: true, metrics: collectSystemSnapshot(WORKSPACE_ROOT) });
});

app.post('/api/chat/send', async (req, res) => {
  const rawChannel = req.body?.channel;
  const channel: ChatChannel =
    rawChannel === 'nikola' || rawChannel === 'linux_shadow_si_vm' || rawChannel === 'wszyscy'
      ? rawChannel
      : 'nikola';
  const rawMode = req.body?.mode;
  const mode: ChatMode = rawMode === 'subagent' || rawMode === 'shell' ? rawMode : 'chat';
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

  if (!text) {
    res.status(400).json({ ok: false, error: 'Wpisz wiadomość lub polecenie.' });
    return;
  }
  if (text.length > 8000) {
    res.status(400).json({ ok: false, error: 'Wiadomość jest zbyt długa (limit 8000 znaków).' });
    return;
  }

  const nowIso = new Date().toISOString();
  const userMessage: ChatMessage = {
    id: `usr-${crypto.randomBytes(5).toString('hex')}`,
    channel,
    role: 'user',
    senderName: 'Mateusz Mitek',
    content: text,
    engine: mode,
    ts: nowIso,
  };
  store.appendMessage(userMessage);
  broadcast({ type: 'message', message: userMessage });

  const history = store.getState().messages.filter((m) => m.channel === channel);
  const targets: AgentId[] = channel === 'wszyscy' ? ['nikola', 'linux_shadow_si_vm'] : [channel];

  const results = await Promise.all(
    targets.map((agentId) =>
      handleAgentChatTurn({
        agentId,
        channel,
        text,
        mode,
        history,
        workspaceRoot: WORKSPACE_ROOT,
      })
    )
  );

  for (const r of results) {
    store.appendMessage(r.message);
    broadcast({ type: 'message', message: r.message });
    if (r.execution) {
      store.appendExecution(r.execution);
      broadcast({ type: 'execution', execution: r.execution });
    }
  }

  const state = store.getState();
  const agents = buildAgentSummaries(state.executions);
  broadcast({ type: 'state', state, agents });
  res.json({ ok: true, userMessage, replies: results.map((r) => r.message), state, agents });
});

app.post('/api/chat/clear', (req, res) => {
  const rawChannel = req.body?.channel;
  const channel: ChatChannel =
    rawChannel === 'nikola' || rawChannel === 'linux_shadow_si_vm' || rawChannel === 'wszyscy'
      ? rawChannel
      : 'nikola';
  const state = store.clearChannel(channel);
  const agents = buildAgentSummaries(state.executions);
  broadcast({ type: 'state', state, agents });
  res.json({ ok: true, state, agents });
});

app.post('/api/subagents/execute', async (req, res) => {
  const target = req.body?.target;
  const command = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
  const postToChat = Boolean(req.body?.postToChat);

  if (!command) {
    res.status(400).json({ ok: false, error: 'Podaj polecenie do wykonania.' });
    return;
  }

  const agentIds: AgentId[] =
    target === 'both'
      ? ['nikola', 'linux_shadow_si_vm']
      : target === 'nikola' || target === 'linux_shadow_si_vm'
        ? [target]
        : ['nikola', 'linux_shadow_si_vm'];

  const channel: ChatChannel = target === 'both' ? 'wszyscy' : agentIds[0];
  const executions = await Promise.all(
    agentIds.map((agentId) =>
      executeSubagentTask({
        agentId,
        channel,
        command,
        workspaceRoot: WORKSPACE_ROOT,
      })
    )
  );

  for (const ex of executions) {
    store.appendExecution(ex);
    broadcast({ type: 'execution', execution: ex });
    if (postToChat) {
      const msg: ChatMessage = {
        id: `msg-${crypto.randomBytes(5).toString('hex')}`,
        channel,
        role: 'agent',
        agentId: ex.agentId,
        senderName: ex.agentName,
        content: `**Polecenie:** \`${ex.command}\`\n\n\`\`\`text\n${ex.output}\n\`\`\``,
        engine: ex.engine,
        ts: ex.ts,
        exitCode: ex.exitCode,
        durationMs: ex.durationMs,
        isError: !ex.ok,
      };
      store.appendMessage(msg);
      broadcast({ type: 'message', message: msg });
    }
  }

  const state = store.getState();
  const agents = buildAgentSummaries(state.executions);
  broadcast({ type: 'state', state, agents });
  res.json({ ok: true, executions, state, agents });
});

app.post('/api/subagents/audit', async (_req, res) => {
  const report = await runDualAuditMission(WORKSPACE_ROOT);
  store.setAuditReport(report);
  const state = store.getState();
  broadcast({ type: 'state', state, agents: buildAgentSummaries(state.executions) });
  res.json({ ok: true, report, state });
});

app.post('/api/terminal/exec', async (req, res) => {
  const command = typeof req.body?.command === 'string' ? req.body.command : '';
  const sessionToken = getRequestToken(req);
  const currentCwd = terminalCwds.get(sessionToken) ?? WORKSPACE_ROOT;
  const result = await executeLinuxCommand(command, WORKSPACE_ROOT, currentCwd);
  const nextAbsCwd = result.cwd === '/' ? WORKSPACE_ROOT : path.join(WORKSPACE_ROOT, result.cwd.slice(1));
  terminalCwds.set(sessionToken, nextAbsCwd);
  if (command.trim() && command.trim() !== 'clear') {
    store.pushTerminalCommand(command.trim());
  }
  broadcast({ type: 'terminal', terminal: result });
  res.json({ ok: true, result, history: store.getState().terminalHistory });
});

// Sandboxed File Explorer APIs
app.get('/api/files/list', (req, res) => {
  const relPath = typeof req.query.path === 'string' ? req.query.path : '';
  const result = listWorkspaceDirectory(WORKSPACE_ROOT, relPath);
  res.status(result.ok ? 200 : 400).json(result);
});

app.get('/api/files/read', (req, res) => {
  const relPath = typeof req.query.path === 'string' ? req.query.path : '';
  const result = readWorkspaceFile(WORKSPACE_ROOT, relPath);
  res.status(result.ok ? 200 : 400).json(result);
});

app.post('/api/files/write', (req, res) => {
  const relPath = typeof req.body?.path === 'string' ? req.body.path : '';
  const content = typeof req.body?.content === 'string' ? req.body.content : '';
  const result = writeWorkspaceFile(WORKSPACE_ROOT, relPath, content);
  res.status(result.ok ? 200 : 400).json(result);
});

app.post('/api/files/mkdir', (req, res) => {
  const relPath = typeof req.body?.path === 'string' ? req.body.path : '';
  const result = createWorkspaceDirectory(WORKSPACE_ROOT, relPath);
  res.status(result.ok ? 200 : 400).json(result);
});

app.delete('/api/files/entry', (req, res) => {
  const relPath = typeof req.query.path === 'string' ? req.query.path : '';
  const result = deleteWorkspaceEntry(WORKSPACE_ROOT, relPath);
  res.status(result.ok ? 200 : 400).json(result);
});

// Integrations APIs
app.get('/api/github/status', async (_req, res) => {
  const status = await getGithubStatus();
  res.json(status);
});

app.post('/api/github/sync', async (req, res) => {
  const message =
    typeof req.body?.message === 'string'
      ? req.body.message
      : 'Mitek_1 Linux SI v3.0: nowa wersja systemu w repozytorium';
  const result = await pushCleanRepoToGithub(WORKSPACE_ROOT, message);
  res.status(result.ok ? 200 : 502).json(result);
});

app.get('/api/cloudflare/status', async (_req, res) => {
  const status = await getCloudflareStatus();
  res.json(status);
});

// Authenticated WebSocket upgrade
server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (url.pathname !== '/ws') {
    socket.destroy();
    return;
  }
  const protoHeader = req.headers['sec-websocket-protocol'] || '';
  const parts = String(protoHeader)
    .split(',')
    .map((p) => p.trim());
  const tokenPart = parts.find((p) => p.startsWith('token.'));
  const token = tokenPart ? tokenPart.slice('token.'.length) : '';
  if (!getSession(token)) {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req);
  });
});

wss.on('connection', (ws) => {
  const state = store.getState();
  const initial: WsPayload = {
    type: 'state',
    state,
    agents: buildAgentSummaries(state.executions),
    metrics: collectSystemSnapshot(WORKSPACE_ROOT),
  };
  ws.send(JSON.stringify(initial));
});

// Push lightweight real Linux metrics every 4 seconds only when a client is connected
const metricsTimer = setInterval(() => {
  if (wss.clients.size === 0) return;
  broadcast({ type: 'metrics', metrics: collectSystemSnapshot(WORKSPACE_ROOT, false) });
}, 4_000);
metricsTimer.unref?.();

async function start() {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(WORKSPACE_ROOT, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, HOST, () => {
    console.log(`[Mitek_1 Linux SI v3.0] Serwer uruchomiony na http://${HOST}:${PORT}`);
  });
}

void start();
