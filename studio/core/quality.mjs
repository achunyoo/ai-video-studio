// Structural diagnostics are advisory; they do not replace decoded-frame or human review.
export function qualityReport(project,timeline){
 const warnings=[];
 const unknown=(value,allowed,scene,prefix)=>{for(const key of Object.keys(value??{}))if(!allowed.includes(key))warnings.push({scene,rule:'unknown-field',message:'Renderer does not consume '+prefix+'.'+key});};
 for(const scene of project.scenes){
  const visual=scene.visual,objects=scene.screen?.objects??[];
  unknown(visual,['background','template','layers','camera','transition'],scene.id,'visual');
  for(const layer of visual.layers??[])unknown(layer,['id','contentRef','x','y','width','scale','rotation','opacity','anchor','unit','tracks','beatAccent','enterSeconds','exitSeconds'],scene.id,'layer.'+layer.id);
  for(const object of objects)unknown(object,['id','type','text','value','color','fill','values','labels','symbol','fontSize','align','action','targetRef','durationSeconds'],scene.id,'object.'+object.id);
  if(visual.template==='comparison')warnings.push({scene:scene.id,rule:'legacy-template',message:'Prefer sequential focus with explicit layers; comparison is compatibility-only.'});
  const phrases=scene.subtitles??scene.narration.match(/[^，。！？；、：,.!?;:\n]+[，。！？；、：,.!?;:]*/gu)??[scene.narration];
  for(const text of phrases)if(Array.from(text).length>20)warnings.push({scene:scene.id,rule:'caption-length',message:'Caption exceeds 20 characters',text});
  const timed=timeline?.scenes.find(s=>s.id===scene.id);if(!timed)continue;
  const fps=timeline.fps,seconds=timed.durationInFrames/fps;
  if(seconds<2||seconds>6)warnings.push({scene:scene.id,rule:'shot-duration',seconds,message:'Scene lies outside 2–6 seconds; consider internal shots rather than cropping speech.'});
  const firstBeat=Math.round(timed.startFrame*timeline.bpm/(fps*60));
  if(firstBeat%timeline.meter!==0)warnings.push({scene:scene.id,rule:'strong-beat',message:'Scene start is not a musical downbeat.'});
  for(const cue of timed.captions){const duration=(cue.endFrame-cue.startFrame)/fps;if(duration<2.5||duration>4)warnings.push({scene:scene.id,rule:'caption-dwell',seconds:duration,text:cue.text,message:'Estimated cue lies outside 2.5–4 seconds; adjust narration/phrasing, do not stretch audio.'});}
  const intervals=[],camera=visual.camera??{};
  if(Math.abs((camera.toScale??1)-(camera.fromScale??1))>.001||Math.abs((camera.toX??0)-(camera.fromX??0))>.001)intervals.push([0,seconds]);
  for(const object of objects){if(object.type==='bars')intervals.push([0,object.durationSeconds??1]);if(object.type==='person')intervals.push([0,seconds]);}
  for(const layer of visual.layers??[]){
   if(layer.beatAccent>0)intervals.push([0,seconds]);
   if(layer.enterSeconds>0)intervals.push([0,layer.enterSeconds]);if(layer.exitSeconds>0)intervals.push([seconds-layer.exitSeconds,seconds]);
   for(const track of Object.values(layer.tracks??{}))for(let i=1;i<track.length;i++)if(Math.abs(track[i].value-track[i-1].value)>.001){const unit=layer.unit==='beats'?60/timeline.bpm:1;intervals.push([track[i-1].at*unit,track[i].at*unit]);}
  }
  let cursor=0,longest=0;
  for(const [start,end]of intervals.sort((a,b)=>a[0]-b[0])){longest=Math.max(longest,Math.min(seconds,start)-cursor);cursor=Math.max(cursor,Math.min(seconds,end));}
  longest=Math.max(longest,seconds-cursor);
  if(longest>2)warnings.push({scene:scene.id,rule:'static-gap',seconds:longest,message:'Potential static interval exceeds 2 seconds; verify visibility and actual motion in preview.'});
 }
 return {schemaVersion:1,alignment:'estimated-phrases',mode:'structural-advisory',warnings,pending:timeline?['decoded-frame text bounds','transition frames','human visual review']:['measured timing','motion coverage','decoded-frame review']};
}
