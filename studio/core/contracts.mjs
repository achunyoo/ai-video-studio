// 内容与表现的合并契约：resolveModules 校验 content.json / direction.json 的 schema 与 sceneId 对齐，
// 并把导演的 visual 合并进对应内容场景。强制 direction 只能带 sceneId + visual 两个字段，
// 从结构层阻止导演 Agent 越权修改口播、音色或屏幕数据。
import fs from 'node:fs';
import path from 'node:path';
export function resolveModules(p,dir){
 if(!p.contentFile&&!p.directionFile)return p;
 if(!p.contentFile||!p.directionFile)throw new Error('Both contentFile and directionFile are required');
 const read=f=>JSON.parse(fs.readFileSync(path.resolve(dir,f),'utf8').replace(/^\uFEFF/u,''));
 const content=read(p.contentFile),direction=read(p.directionFile);
 if(content.schemaVersion!==1||direction.schemaVersion!==1)throw new Error('Module schemaVersion must be 1');
 if(!Array.isArray(content.scenes)||!Array.isArray(direction.scenes))throw new Error('Modules require scenes arrays');
 const ids=direction.scenes.map(s=>s.sceneId);
 if(new Set(ids).size!==ids.length)throw new Error('Duplicate direction sceneId');
 if(ids.some(id=>!content.scenes.some(s=>s.id===id)))throw new Error('Direction references unknown scene');
 return {...p,creative:content.brief??{},voices:content.voices,scenes:content.scenes.map(s=>{
  const d=direction.scenes.find(x=>x.sceneId===s.id);if(!d)throw new Error('Missing direction for '+s.id);
  if(Object.keys(d).some(k=>!['sceneId','visual'].includes(k)))throw new Error('Direction agent cannot override content fields');
  if(!d.visual||typeof d.visual!=='object'||Array.isArray(d.visual))throw new Error('Direction requires visual');
  if('visual'in s)throw new Error('Content agent cannot provide visual direction');
  return {...s,visual:d.visual};
 })};
}

