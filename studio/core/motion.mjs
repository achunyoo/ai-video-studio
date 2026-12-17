export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export function beatFrame(index,fps=30,bpm=120){
 if(!Number.isFinite(fps)||!Number.isFinite(bpm)||fps<=0||bpm<=0)throw new Error('fps and bpm must be positive');
 return Math.round(index*fps*60/bpm);
}
export function quantizeFrame(frame,{fps=30,bpm=120,direction='nearest'}={}){
 if(!Number.isFinite(frame)||!['ceil','floor','nearest'].includes(direction))throw new Error('Invalid frame or quantization direction');
 beatFrame(0,fps,bpm);
 let index=Math.floor(frame/(fps*60/bpm));
 while(beatFrame(index,fps,bpm)>frame)index--;
 while(beatFrame(index+1,fps,bpm)<=frame)index++;
 const lower=beatFrame(index,fps,bpm),upper=beatFrame(index+1,fps,bpm);
 if(lower===frame||direction==='floor')return lower;
 if(direction==='ceil')return upper;
 return frame-lower<upper-frame?lower:upper;
}
export function beatRanges(scene,fps,bpm){
 const end=scene.startFrame+scene.durationInFrames,ranges=[];
 let index=Math.max(0,Math.floor(scene.startFrame*bpm/(fps*60))-1);
 while(beatFrame(index,fps,bpm)<end){
  const startFrame=Math.max(scene.startFrame,beatFrame(index,fps,bpm));
  const endFrame=Math.min(end,beatFrame(index+1,fps,bpm));
  if(endFrame>startFrame)ranges.push({beatIndex:index,startFrame,endFrame});
  index++;
 }
 return ranges;
}
export function beatState(frame,{fps=30,bpm=120,meter=4,enabled=true}={}){
 if(fps<=0||bpm<=0||!Number.isInteger(meter)||meter<1)throw new Error('Invalid beat grid');
 const position=Math.max(0,frame)*bpm/(fps*60),beat=Math.floor(position),phase=position-beat;
 return {enabled,frame,beat,phase,pulse:enabled?Math.exp(-phase*6):0,strong:beat%meter===0,bar:Math.floor(beat/meter),bounce:enabled?Math.sin(phase*Math.PI)*10:0,step:beat+1-(1-phase)**3,speaking:true};
}
export function easeProgress(frame,duration,curve='smooth'){
 const t=clamp(frame/Math.max(1,duration));
 if(curve==='linear')return t;
 if(curve==='out')return 1-(1-t)**3;
 if(curve==='in')return t*t*t;
 return t*t*(3-2*t);
}
export function cameraState(frame,duration,{fromScale=1,toScale=1.05,fromX=0,toX=0,fromY=0,toY=0,curve='smooth'}={}){
 const t=easeProgress(frame,duration,curve);
 return {scale:fromScale+(toScale-fromScale)*t,x:fromX+(toX-fromX)*t,y:fromY+(toY-fromY)*t};
}
