import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';

const argv = process.argv.slice(2);
const separator = argv.indexOf('--');
if (!argv[0] || separator < 1 || separator === argv.length - 1) {
  console.error('Usage: node scripts/safe-run.mjs <name> -- <command> [args...]');
  process.exit(2);
}

const name = argv[0].replace(/[^a-zA-Z0-9._-]/g, '_');
const commandParts = argv.slice(separator + 1);
const root = process.env.SAFE_RUN_ROOT ? path.resolve(process.env.SAFE_RUN_ROOT) : process.cwd();
const stateDir = path.join(root, '.codebuddy', 'safe-run');
fs.mkdirSync(stateDir, {recursive: true});

const statePath = path.join(stateDir, `${name}.json`);
const logPath = path.join(stateDir, `${name}.log`);
const timeoutMs = Number(process.env.SAFE_RUN_TIMEOUT_MS ?? 300000);
const heartbeatMs = Number(process.env.SAFE_RUN_HEARTBEAT_MS ?? 15000);

const readState = () => {
  if (!fs.existsSync(statePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(statePath, 'utf8'));
  } catch {
    return null;
  }
};

const writeState = (state) => {
  fs.writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
};

const previous = readState();
if (previous?.status === 'completed') {
  console.log(`[safe-run:${name}] already completed at ${previous.finishedAt}; skipping.`);
  process.exit(0);
}

const startedAt = new Date().toISOString();
writeState({
  name,
  status: 'running',
  command: commandParts,
  startedAt,
  lastHeartbeat: startedAt,
  timeoutMs,
  log: logPath,
});

const logStream = fs.createWriteStream(logPath, {flags: 'a'});
const writeLog = (chunk) => {
  process.stdout.write(chunk);
  logStream.write(chunk);
};

writeLog(`\n[safe-run:${name}] START ${startedAt}\n`);
writeLog(`[safe-run:${name}] CMD ${commandParts.join(' ')}\n`);

const child = spawn(commandParts[0], commandParts.slice(1), {
  cwd: root,
  env: process.env,
  windowsHide: true,
});

let timedOut = false;
const timeout = setTimeout(() => {
  timedOut = true;
  writeLog(`\n[safe-run:${name}] TIMEOUT after ${timeoutMs}ms; terminating child.\n`);
  child.kill();
}, timeoutMs);

const heartbeat = setInterval(() => {
  const now = new Date().toISOString();
  writeState({
    name,
    status: 'running',
    command: commandParts,
    startedAt,
    lastHeartbeat: now,
    timeoutMs,
    log: logPath,
  });
  writeLog(`[safe-run:${name}] heartbeat ${now}\n`);
}, heartbeatMs);

child.stdout.on('data', (chunk) => writeLog(chunk.toString()));
child.stderr.on('data', (chunk) => writeLog(chunk.toString()));
child.on('error', (error) => {
  clearTimeout(timeout);
  clearInterval(heartbeat);
  const finishedAt = new Date().toISOString();
  writeState({name, status: 'failed', command: commandParts, startedAt, finishedAt, error: String(error), log: logPath});
  writeLog(`[safe-run:${name}] ERROR ${String(error)}\n`);
  logStream.end();
  process.exit(1);
});

child.on('close', (code, signal) => {
  clearTimeout(timeout);
  clearInterval(heartbeat);
  const finishedAt = new Date().toISOString();
  const status = code === 0 && !timedOut ? 'completed' : 'failed';
  writeState({
    name,
    status,
    command: commandParts,
    startedAt,
    finishedAt,
    exitCode: code,
    signal,
    timedOut,
    log: logPath,
  });
  writeLog(`[safe-run:${name}] END status=${status} code=${code} signal=${signal} at ${finishedAt}\n`);
  logStream.end(() => process.exit(status === 'completed' ? 0 : 1));
});
