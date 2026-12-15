/**
 * Run the QA edition on this computer only. Use the very same Node executable
 * that started npm, including on Windows where a second node may be on PATH.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const next = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const host = '127.0.0.1';
const port = 3106;
const env = { ...process.env, NEXT_PUBLIC_INK_QA: '1' };

function freePort(): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') resolve(false);
      else reject(error);
    });
    server.listen(port, host, () => server.close(() => resolve(true)));
  });
}

function run(...args: string[]): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [next, ...args], { env, cwd: root, stdio: 'inherit', windowsHide: true });
    const stop = () => {
      if (!child.killed) child.kill('SIGTERM');
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    child.once('error', reject);
    child.once('close', (code, signal) => {
      process.off('SIGINT', stop);
      process.off('SIGTERM', stop);
      resolve(code ?? (signal ? 130 : 1));
    });
  });
}

if (!(await freePort())) {
  console.log(`Port ${port} is in use. Check http://${host}:${port}/ and stop the existing server before rebuilding.`);
} else {
  const built = await run('build', '--webpack');
  process.exitCode = built || (await run('start', '--hostname', host, '--port', String(port)));
}
