// 字幕叠层：按当前帧找出命中的 CaptionCue 显示在画面底部安全区，按 cue 长度做首尾淡化，
// 所有尺寸按 width/1080 缩放以适配不同画幅。cue 来自 timeline 的句级估时，不是逐字时间戳。
import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {palette,typeScale} from './tokens';
export type CaptionCue={text:string;startFrame:number;endFrame:number};
export const SubtitleLayer:React.FC<{cues:CaptionCue[];offset?:number}>=({cues,offset=0})=>{const f=useCurrentFrame()-offset,{width}=useVideoConfig(),scale=width/1080;const cue=cues.find(c=>f>=c.startFrame&&f<c.endFrame);if(!cue)return null;const length=cue.endFrame-cue.startFrame,fade=Math.min(4,Math.floor((length-1)/2));const opacity=fade<1?1:Math.min(1,(f-cue.startFrame+1)/fade,(cue.endFrame-f)/fade);return <AbsoluteFill style={{justifyContent:'flex-end',alignItems:'center',padding:`0 ${72*scale}px ${190*scale}px`,pointerEvents:'none'}}><div style={{opacity,fontSize:typeScale.caption*scale,fontWeight:900,color:palette.cream,textShadow:`0 ${3*scale}px ${5*scale}px #102c26,0 0 ${16*scale}px #102c26`,background:'rgba(16,44,38,.52)',padding:`${14*scale}px ${28*scale}px`,borderRadius:18*scale,textAlign:'center',lineHeight:1.3}}>{cue.text}</div></AbsoluteFill>};
