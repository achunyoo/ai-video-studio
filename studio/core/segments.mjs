// 增量渲染的区间规划与失效判断：把 timeline 的场景切成 scene 或全局零基 beat 区间。
// segmentPlan 产出每段 {key, startFrame, endFrame, hash}，由 render.mjs 决定哪些段要重渲。
// intervalHash 是单段缓存键：纳入画面轨道（按 seconds/beats 换算到该区间）、字幕相交部分、
// BPM 相位与配方 hash；局部关键帧只影响依赖区间，全场相机/对象数据变化会保守失效整场。
// 约定：beat 编号全局零基，区间与场景边界取交集，字幕按相交纳入。
import {hash} from './project.mjs';
import {beatRanges} from './motion.mjs';

function clippedTrack(track,start,end) {
  const inside=track.filter(k=>k.at>=start&&k.at<=end);
  const before=track.filter(k=>k.at<start).at(-1),after=track.find(k=>k.at>end);
  return [...(before?[before]:[]),...inside,...(after?[after]:[])];
}
export function intervalHash(p,scene,range,recipe) {
  const localStart=range.startFrame-scene.startFrame,localEnd=range.endFrame-scene.startFrame;
  const visual={...scene.visual,layers:scene.visual.layers?.map(layer=>{
    const factor=layer.unit==='beats'?p.music.bpm/(p.video.fps*60):1/p.video.fps;
    return {...layer,tracks:layer.tracks?Object.fromEntries(Object.entries(layer.tracks).map(([name,track])=>[name,clippedTrack(track,localStart*factor,localEnd*factor)])):undefined};
  })};
  return hash({version:2,recipe,video:p.video,bpm:p.music.bpm,meter:p.music.meter,screen:scene.screen,visual,
    sceneDuration:scene.durationInFrames,localStart,localEnd,
    // Beat accents use the global grid, even when scene starts are rounded to frames.
    phase:scene.startFrame*p.music.bpm/(p.video.fps*60)%1,
    captions:scene.captions.filter(c=>c.startFrame<range.endFrame&&c.endFrame>range.startFrame).map(c=>({...c,startFrame:c.startFrame-scene.startFrame,endFrame:c.endFrame-scene.startFrame}))});
}
export function segmentPlan(p,timeline,{ids=[],beats,granularity='scene',recipe}={}) {
  const selected=ids.length?new Set(ids):new Set(timeline.scenes.map(s=>s.id));
  for(const id of selected)if(!timeline.scenes.some(s=>s.id===id))throw new Error('Unknown scene '+id);
  if(beats!==undefined)granularity='beat';
  if(!['scene','beat'].includes(granularity))throw new Error('Granularity must be scene or beat');
  const filters=beats===undefined?null:new Set(beats);
  if(filters&&(!filters.size||[...filters].some(b=>!Number.isInteger(b)||b<0)))throw new Error('Beats must be non-negative global beat indexes');
  const plan=[];
  for(const scene of timeline.scenes.filter(s=>selected.has(s.id))) {
    const ranges=granularity==='beat'?beatRanges(scene,p.video.fps,p.music.bpm):[{startFrame:scene.startFrame,endFrame:scene.startFrame+scene.durationInFrames}];
    for(const range of ranges)if(!filters||filters.has(range.beatIndex)) {
      const key=scene.id+(granularity==='beat'?':'+range.beatIndex:'');
      plan.push({key,sceneId:scene.id,...range,hash:intervalHash(p,scene,range,recipe),granularity});
    }
  }
  if(filters)for(const beat of filters)if(!plan.some(s=>s.beatIndex===beat))throw new Error('Beat '+beat+' does not intersect the selected scenes');
  if(!plan.length)throw new Error('No selected segments');
  return plan;
}
export function assertCoverage(plan,totalFrames) {
  let cursor=0;
  for(const range of plan) {
    if(range.startFrame!==cursor||range.endFrame<=range.startFrame)throw new Error('Segments contain a gap or overlap at frame '+cursor);
    cursor=range.endFrame;
  }
  if(cursor!==totalFrames)throw new Error('Incomplete segment coverage: '+cursor+'/'+totalFrames);
}
