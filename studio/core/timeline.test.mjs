import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTimeline,srt} from './timeline.mjs';
import {beatFrame,quantizeFrame} from './motion.mjs';

const project=(overrides={})=>({video:{fps:30},music:{bpm:112,meter:4},scenes:[{id:'one',narration:'第一句。第二句。',voice:'n',visual:{template:'dialogue'},pauseAfterSeconds:.2},{id:'two',narration:'第三句。',voice:'n',visual:{template:'closing'}}],...overrides});

test('tempo grid derives frames without cumulative rounding drift',()=>{
 const fps=30,bpm=113;for(let beat=0;beat<80;beat++){const f=beatFrame(beat,fps,bpm);assert.equal(quantizeFrame(f,{fps,bpm}),f);}
});
test('ceil and floor preserve rounded beat boundaries',()=>{
 for(const fps of [24,30,60])for(const bpm of [97,112,113,137])for(let b=0;b<1000;b++){
  const f=beatFrame(b,fps,bpm);
  assert.equal(quantizeFrame(f,{fps,bpm,direction:'ceil'}),f);
  assert.equal(quantizeFrame(f,{fps,bpm,direction:'floor'}),f);
  assert.ok(quantizeFrame(f+1,{fps,bpm,direction:'ceil'})>=f+1);
  assert.ok(quantizeFrame(f-1,{fps,bpm,direction:'floor'})<=f-1);
 }
});
test('uneven phrases always receive positive contiguous cue durations',()=>{
 const p=project();p.scenes=[{...p.scenes[0],subtitles:['a','b'.repeat(100)]}];
 const t=buildTimeline(p,[{id:'one',seconds:.1,assetFile:'x.wav'}]),c=t.scenes[0].captions;
 assert.equal(c[0].startFrame,0);assert.ok(c.every(cue=>cue.endFrame>cue.startFrame));assert.equal(c[0].endFrame,c[1].startFrame);assert.equal(c[1].endFrame,3);
});

test('measured speech builds beat-aligned, ordered scenes and valid SRT',()=>{
 const t=buildTimeline(project(),[{id:'one',seconds:2.1,assetFile:'studio/x/one.mp3'},{id:'two',seconds:1.3,assetFile:'studio/x/two.mp3'}]);
 assert.equal(t.scenes[0].startFrame,0);assert.equal(quantizeFrame(t.scenes[1].startFrame,{fps:30,bpm:112}),t.scenes[1].startFrame);
 for(const scene of t.scenes)for(const cue of scene.captions){assert.ok(cue.endFrame>cue.startFrame);assert.ok(cue.startFrame>=scene.startFrame);assert.ok(cue.endFrame<=scene.startFrame+Math.ceil(scene.speechSeconds*30));}
 const text=srt(t);assert.match(text,/^1\r?\n?00:00:00,000/m);assert.match(text,/ --> /);assert.doesNotMatch(text,/\\n/);
});

test('locked duration refuses to crop measured speech',()=>{
 const p=project({video:{fps:30,durationSeconds:1}});assert.throws(()=>buildTimeline(p,[{id:'one',seconds:4,assetFile:'x'},{id:'two',seconds:3,assetFile:'y'}]),/Shorten narration or increase duration/);
});
