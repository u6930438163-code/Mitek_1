import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import type { SshCall } from './mitekVm';

// Only a configured OpenSSH alias and one of two fixed commands reach ssh.
// Chat, tasks and operator input travel on stdin, never through a shell.
export const invokeSsh: SshCall = async (alias, mode, request) => {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,62}$/.test(alias)) throw Error('Nieprawidłowy alias SSH');
  const hybrid = mode === 'ssh+mcp';
  const child = spawn(
    'ssh',
    [
      '-T',
      '-oBatchMode=yes',
      '-oStrictHostKeyChecking=yes',
      '-oClearAllForwardings=yes',
      '-oForwardAgent=no',
      '-oConnectTimeout=6',
      '--',
      alias,
      hybrid ? 'mitek-vm --stdio' : 'mitek-vm --once',
    ],
    {
      stdio: ['pipe', 'pipe', 'ignore'],
      shell: false,
      timeout: 35000,
    },
  );
  const completed = new Promise<boolean>((resolve) => {
    child.once('error', () => resolve(false));
    child.once('close', (code) => resolve(code === 0));
  });
  child.stdin.on('error', () => child.kill());
  let size = 0;
  child.stdout.on('data', (chunk) => {
    if ((size += chunk.length) > 512000) child.kill();
  });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const write = (value: unknown) => child.stdin.write(JSON.stringify(value) + '\n');
  async function read(id?: number) {
    const line = await lines.next();
    if (line.done || size > 512000) throw Error();
    const data = JSON.parse(line.value);
    if (!id) return data;
    if (data.id !== id || data.jsonrpc !== '2.0' || !data.result || data.error || data.result.isError)
      throw Error();
    return data.result;
  }
  try {
    if (hybrid) {
      write({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'Mitek_1', version: '1.0' },
        },
      });
      const init = await read(1);
      if (!init.capabilities?.tools) throw Error();
      write({ jsonrpc: '2.0', method: 'notifications/initialized' });
      write({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: request });
    } else write(request);
    child.stdin.end();
    const result = hybrid ? (await read(2)).structuredContent : await read();
    if (!(await completed)) throw Error();
    return result;
  } finally {
    child.kill();
  }
};
