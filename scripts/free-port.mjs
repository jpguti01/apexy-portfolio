#!/usr/bin/env node
// Libera a porta passada (default 3000) antes do `next dev` rodar.
// Sem isso, processos órfãos do Next deixam a porta presa e o Next cai
// pra 3001/3002, fragmentando sessões e cookies.
//
// Cross-platform: usa `netstat -ano` no Windows e `lsof -i` no Unix.

import { execSync } from 'node:child_process';

const port = Number(process.argv[2] ?? 3000);
const isWindows = process.platform === 'win32';

function findPids(p) {
  const pids = new Set();
  try {
    if (isWindows) {
      const out = execSync(`netstat -ano -p TCP`, { encoding: 'utf8' });
      const re = new RegExp(`\\s(?:0\\.0\\.0\\.0|\\[::\\]|127\\.0\\.0\\.1|\\[::1\\]):${p}\\s.*LISTENING\\s+(\\d+)`);
      for (const line of out.split(/\r?\n/)) {
        const m = line.match(re);
        if (m) pids.add(m[1]);
      }
    } else {
      const out = execSync(`lsof -ti tcp:${p} -sTCP:LISTEN`, { encoding: 'utf8' });
      out.split(/\s+/).filter(Boolean).forEach((pid) => pids.add(pid));
    }
  } catch {
    // ignored — sem listener, nada a matar
  }
  return [...pids];
}

function kill(pid) {
  try {
    if (isWindows) execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
    else execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const pids = findPids(port);
if (pids.length === 0) process.exit(0);

for (const pid of pids) {
  process.stdout.write(`[free-port] Liberando porta ${port} (PID ${pid})... `);
  console.log(kill(pid) ? 'ok' : 'falhou');
}
