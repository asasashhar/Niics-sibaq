import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appDir = path.join(rootDir, 'apps', 'niics-victory-showcase');
const viteBin = path.join(rootDir, 'node_modules', '.bin', 'vite');

const child = spawn(viteBin, ['dev', '--host', '0.0.0.0', '--port', '3000'], {
  cwd: appDir,
  stdio: 'inherit',
  env: process.env,
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}

child.on('exit', code => {
  process.exit(code ?? 0);
});
