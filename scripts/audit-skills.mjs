import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {root,fileHash,readJson} from '../studio/core/project.mjs';

const inventory=directory=>fs.existsSync(directory)?fs.readdirSync(directory,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name).sort():[];
function files(directory){
 const result={};if(!fs.existsSync(directory))return result;
 const walk=dir=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else result[path.relative(directory,file).replace(/\\/g,'/')]=fileHash(file);}};
 walk(directory);return result;
}
const source=files(path.join(root,'skills/vector-video-studio')),installed=files(path.join(os.homedir(),'.codex/skills/vector-video-studio'));
const names=[...new Set([...Object.keys(source),...Object.keys(installed)])].sort();
const lock=readJson(path.join(root,'skills-lock.json'));
console.log(JSON.stringify({policy:'A: retain vendored directories as references; do not automatically load or move them',vendored:inventory(path.join(root,'.claude/skills')),
 lock:Object.entries(lock.skills).map(([name,s])=>({name,path:s.vendoredPath||s.skillPath,exists:fs.existsSync(path.join(root,s.vendoredPath||s.skillPath))})),
 vector:names.map(name=>({name,source:source[name]??null,installed:installed[name]??null,equal:source[name]===installed[name]}))},null,2));
if(names.some(name=>source[name]!==installed[name]))process.exitCode=1;
