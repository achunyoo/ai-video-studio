// 阶段缓存原语：ensureStage 用「输入 hash + 产物文件 hash」判断一个中间阶段能否复用。
// 命中条件：记录里的 inputHash 相同，且 files 列出的每个产物仍存在且哈希一致；否则在临时目录重算。
// 产物先写 .work/<name>-uuid 临时目录，成功后逐个 rename 发布，再原子落记录，避免半成品被复用。
// mapLimit 是有界并发执行器（1–32），用于 TTS/渲染等任务池；validFiles 单独校验一组文件哈希。
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {hash,fileHash,readJson,writeJson} from './project.mjs';

export function validFiles(directory, files) {
  try {return Object.entries(files).every(([name,digest])=>fileHash(path.join(directory,name))===digest);}
  catch {return false;}
}

export async function ensureStage({stateDir,directory,name,input,files,produce}) {
  const record=path.join(stateDir,name+'.json'),inputHash=hash(input),started=Date.now();
  let old;
  try {old=readJson(record);}catch {}
  if(old?.inputHash===inputHash&&files.every(f=>old.files[f])&&validFiles(directory,old.files)) {
    console.log(JSON.stringify({stage:name,cache:'hit',milliseconds:Date.now()-started}));
    return old;
  }
  const temporary=path.join(directory,'.work',name+'-'+randomUUID());
  fs.mkdirSync(temporary,{recursive:true});
  try {
    const data=await produce(temporary);
    const digests=Object.fromEntries(files.map(f=>[f,fileHash(path.join(temporary,f))]));
    for(const file of files) {
      const target=path.join(directory,file);fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.renameSync(path.join(temporary,file),target);
    }
    const result={schemaVersion:1,inputHash,files:digests,data:data??null};
    writeJson(record,result);
    console.log(JSON.stringify({stage:name,cache:'miss',reason:old?.inputHash===inputHash?'missing-or-changed-output':'input-changed',milliseconds:Date.now()-started}));
    return result;
  } finally {fs.rmSync(temporary,{recursive:true,force:true});}
}

export async function mapLimit(items,limit,work) {
  if(!Number.isInteger(limit)||limit<1||limit>32)throw new Error('Task concurrency must be an integer between 1 and 32');
  const results=new Array(items.length);let next=0,failure;
  await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{
    while(!failure){const index=next++;if(index>=items.length)return;
      try {results[index]=await work(items[index],index);}catch(error){failure=error;}
    }
  }));
  if(failure)throw failure;
  return results;
}
