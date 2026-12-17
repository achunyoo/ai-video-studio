// 节拍与帧的换算原语：beatFrame 把全局零基拍号换成帧号；quantizeFrame 把任意帧
// 吸附到 BPM 栅格的 ceil/floor/nearest 边界。时间线对齐与画面 beat 相位都基于这里。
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
