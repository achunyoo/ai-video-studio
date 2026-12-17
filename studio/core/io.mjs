import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';

export function temporaryFile(file) {
  const ext = path.extname(file);
  return (ext ? file.slice(0,-ext.length) : file) + '.' + process.pid + '.' + randomUUID() + '.tmp' + ext;
}

export function atomicWrite(file, content) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const temp = temporaryFile(file);
  try {
    fs.writeFileSync(temp, content);
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, {force: true});
  }
}

// Exclusive creation also works on Windows. A stale lock is never silently stolen.
export async function withLock(file, task) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  let fd;
  try {
    fd = fs.openSync(file, 'wx');
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Project is locked: ' + file + '. Check its PID and active processes before removing a stale lock.');
    throw error;
  }
  try {
    fs.writeFileSync(fd, JSON.stringify({pid: process.pid, startedAt: new Date().toISOString()}));
    return await task();
  } finally {
    fs.closeSync(fd);
    fs.rmSync(file, {force: true});
  }
}
