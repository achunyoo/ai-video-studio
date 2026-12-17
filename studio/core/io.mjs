// 文件写入基础设施：temporaryFile 生成带 PID/UUID 的临时名；atomicWrite 先写临时文件再 rename，
// 保证配置/清单落盘要么完整、要么不出现半成品。withLock 提供同项目级的互斥锁，防并发串写。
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
