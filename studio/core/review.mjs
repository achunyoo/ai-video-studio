// 人工关口的实现：生成审稿确认单，并校验 approve-script / approve-mvp 是否仍然有效。
// 批准记录是「防误操作」而非鉴权：approve-script 绑定内容摘要，approve-mvp 再绑定 TTS 配置、
// 导入音频、时间表/混音、配方与视频摘要。任一被绑定项变化即需重新审稿/重做 MVP，
// 不能靠一份旧批准跳过关口；测试夹具的模拟批准与真实项目严格隔离。
import fs from 'node:fs';
import path from 'node:path';
import {hash,writeJson,readJson,recipeHash,renderHash,fileHash} from './project.mjs';
import {ttsCacheConfig,voicePrompt,normalizeRate} from '../audio/tts.mjs';
import {qualityReport} from './quality.mjs';
import {renderEnvironment} from './settings.mjs';

export function mvpSource(ctx){
 const p=ctx.data;
 return {projectHash:ctx.projectHash,scriptDigest:scriptDigest(p),
  ttsConfig:p.scenes.some(s=>!s.speechFile)?ttsCacheConfig():null,
  imports:p.scenes.filter(s=>s.speechFile).map(s=>({id:s.id,hash:fileHash(path.resolve(ctx.projectDir,s.speechFile))}))};
}
export function mvpProvenance(ctx){
 const dir=path.join(ctx.assetDir,'mvp'),prepared=readJson(path.join(dir,'prepared.json'));
 for(const [name,digest]of Object.entries(prepared.assets))if(fileHash(path.join(dir,name))!==digest)throw new Error('MVP prepared asset changed: '+name);
 if(fileHash(path.join(dir,'timing.json'))!==prepared.timingFileHash)throw new Error('MVP timing changed');
 return {preparedHash:hash(prepared),timelineHash:prepared.timelineHash,mixHash:prepared.assets['mix.wav']};
}

export function scriptDigest(p){return hash({id:p.id,title:p.title,creative:p.creative??{},voices:p.voices,scenes:p.scenes.map(({visual,...content})=>content)});}
export function writeScriptReview(ctx){
 const p=ctx.data,c=p.creative??{},lines=['# 剧本与口播确认单','',`项目：${p.title}（${p.id}）`,'',`目标观众：${c.audience??'待填写'}`,`核心问题：${c.coreQuestion??'待填写'}`,`希望观众记住：${c.takeaway??'待填写'}`,`叙事角度：${c.angle??'待填写'}`,`语气：${c.tone??'待填写'}`,`开场钩子：${c.hook??'待填写'}`,'',`目标时长：${p.video.durationSeconds??'根据实测口播和节拍自动计算'} 秒`,`画幅/帧率：${p.video.width}×${p.video.height} / ${p.video.fps} fps`,'','## 逐场口播（先审故事和文字；此阶段不要求精修画面）',''];
 for(const [i,s]of p.scenes.entries()){const voice=p.voices[s.voice];lines.push(`### ${i+1}. ${s.id}`,`配音角色：${s.voice}（${voicePrompt(voice)}，语速 ${normalizeRate(voice.rate)} 倍）`,'',s.narration,'',`字幕分句：${(s.subtitles??[s.narration]).join(' / ')}`,'','屏幕内容：','```json',JSON.stringify(s.screen??{},null,2),'```','');}
 const quality=qualityReport(p);lines.push('## 结构检查（提示，不代替审片）','',...quality.warnings.map(w=>'- '+w.scene+' / '+w.rule+': '+w.message),'','字幕为短语估时；实测时长、运动覆盖和画面边界待样片核验。','');
 lines.push('## 人工决策','','- [ ] 接受核心表达与叙事顺序','- [ ] 接受逐句口播文本','- [ ] 接受配音角色与语气','- [ ] 列出需修改的具体句子/方向：','',`剧本摘要 SHA-256：${scriptDigest(p)}`,'','确认以上内容后，显式运行 `node studio/cli.mjs approve-script --project projects/<id>/project.json`。修改创意简报、口播或配音参数会自动使确认失效。');
 const file=path.join(ctx.outputDir,'script-review.md');fs.mkdirSync(ctx.outputDir,{recursive:true});fs.writeFileSync(file,lines.join('\n'),'utf8');writeJson(path.join(ctx.outputDir,'script-review.json'),{digest:scriptDigest(p),reviewHash:hash(fs.readFileSync(file))});return file;
}
export function approveScript(ctx){const review=path.join(ctx.outputDir,'script-review.md'),record=path.join(ctx.outputDir,'script-review.json');if(!fs.existsSync(review)||!fs.existsSync(record))throw new Error('Create and review the script first: run review-script');const r=readJson(record);if(r.digest!==scriptDigest(ctx.data)||r.reviewHash!==hash(fs.readFileSync(review)))throw new Error('Review is stale: regenerate review-script and review again');const approval={schemaVersion:1,kind:'script',digest:scriptDigest(ctx.data),approvedAt:new Date().toISOString(),source:'explicit approve-script command'};writeJson(path.join(ctx.outputDir,'script-approval.json'),approval);return approval;}
export function requireScriptApproval(ctx){const file=path.join(ctx.outputDir,'script-approval.json'),reviewFile=path.join(ctx.outputDir,'script-review.json'),reviewText=path.join(ctx.outputDir,'script-review.md');if(!fs.existsSync(file))throw new Error('Script/voice approval is required. Review output/studio/'+ctx.data.id+'/script-review.md, edit the project if needed, then run approve-script.');if(!fs.existsSync(reviewFile)||!fs.existsSync(reviewText))throw new Error('Script review is missing. Regenerate review-script and approve again.');const approval=readJson(file),record=readJson(reviewFile);if(approval.digest!==scriptDigest(ctx.data)||record.digest!==approval.digest)throw new Error('Script, voice, or creative brief changed after approval. Regenerate review and approve-script again.');if(record.reviewHash!==hash(fs.readFileSync(reviewText)))throw new Error('Script review document changed after approval. Regenerate review-script and approve again.');return approval;}
function validateMvp(ctx,m){
 const recipe=recipeHash();
 if(m.schemaVersion!==2||m.renderHash!==renderHash(ctx.data)||m.recipeHash!==recipe||m.audioRecipeHash!==recipeHash('audio')||hash(m.source)!==hash(mvpSource(ctx)))throw new Error('MVP approval is stale: project, script, audio configuration or visual revision changed. Render and review a new MVP.');
 if(m.fileHash!==fileHash(m.file))throw new Error('MVP approval is stale: video changed after verification');
 if(m.environment&&hash(m.environment)!==hash(renderEnvironment()))throw new Error('MVP approval is stale: browser/font environment changed');
 if(hash(m.provenance)!==hash(mvpProvenance(ctx)))throw new Error('MVP approval is stale: prepared audio/timing changed');
}
export function approveMvp(ctx){
 requireScriptApproval(ctx);const file=path.join(ctx.outputDir,'mvp-manifest.json');
 if(!fs.existsSync(file))throw new Error('Render an MVP before approving it: node studio/cli.mjs mvp');
 const m=readJson(file);validateMvp(ctx,m);
 const approval={schemaVersion:2,kind:'mvp',manifestHash:hash(m),videoHash:fileHash(m.file),approvedAt:new Date().toISOString(),source:'explicit approve-mvp command'};
 writeJson(path.join(ctx.outputDir,'mvp-approval.json'),approval);return approval;
}
export function requireMvpApproval(ctx){
 requireScriptApproval(ctx);const file=path.join(ctx.outputDir,'mvp-approval.json');
 if(!fs.existsSync(file))throw new Error('Human MVP approval is required before final production. Review the draft video, then run approve-mvp.');
 const a=readJson(file),m=readJson(path.join(ctx.outputDir,'mvp-manifest.json'));validateMvp(ctx,m);
 if(a.schemaVersion!==2||a.manifestHash!==hash(m)||a.videoHash!==fileHash(m.file))throw new Error('MVP approval is stale; render and review a new MVP before final production.');return a;
}
