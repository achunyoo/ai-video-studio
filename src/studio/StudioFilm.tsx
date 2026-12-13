import React from 'react';
import {AbsoluteFill,Audio,Sequence,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {SubtitleLayer} from './ui/captions';
import {sample,Track} from './motion';
import {StudioObject,ObjectData} from './objects';

type Layer={id:string;contentRef:string;x?:number;y?:number;width?:number;scale?:number;rotation?:number;opacity?:number;anchor?:'center'|'top-left';unit?:'seconds'|'beats';tracks?:Partial<Record<'x'|'y'|'scale'|'rotation'|'opacity',Track>>;beatAccent?:number};
type Scene={id:string;startFrame:number;durationInFrames:number;captions:any[];screen:{headline?:string;subtitle?:string;objects?:ObjectData[]};visual:{background?:string;template?:string;layers?:Layer[];camera?:{fromScale?:number;toScale?:number;fromX?:number;toX?:number};transition?:{type:string;durationFrames?:number}}};
export type FilmProps={title:string;id:string;scenes:Scene[];bpm?:number;meter?:number;assetPrefix?:string;audio?:boolean};
const backgrounds:Record<string,string>={paper:'radial-gradient(ellipse at 60% 30%,#fff8e9,#e4d0af)',studio:'radial-gradient(ellipse at 70% 20%,#264b53,#101c2d)',light:'linear-gradient(135deg,#f5faf9,#d5e8ed)',dark:'linear-gradient(135deg,#17252f,#090e18)',gradient:'linear-gradient(135deg,#513c82,#122d4e)'};
const SceneView:React.FC<{scene:Scene;bpm:number}>=({scene:s,bpm})=>{
 const f=useCurrentFrame(),{fps,width,height}=useVideoConfig(),t=f/fps,beat=t*bpm/60,phase=beat%1,light=['light','paper'].includes(s.visual.background??'studio'),ink=light?'#183333':'#fff2d7';
 const objects=s.screen?.objects??[],layout=s.visual.template??'layers';
 const layers=s.visual.layers?.length?s.visual.layers:objects.map((o,i)=>({id:o.id,contentRef:o.id,x:layout==='comparison'?.28+(i%2)*.44:.5,y:layout==='comparison'?.55:.45+i*.18,width:layout==='comparison'?.35:.7} as Layer));
 const camera=s.visual.camera??{},p=Math.max(0,Math.min(1,f/Math.max(1,s.durationInFrames-1))),ease=p*p*(3-2*p),scale=(camera.fromScale??1)+((camera.toScale??1)-(camera.fromScale??1))*ease,x=(camera.fromX??0)+((camera.toX??0)-(camera.fromX??0))*ease;
 const d=Math.min(s.visual.transition?.durationFrames??10,Math.max(1,s.durationInFrames/3)),enter=Math.min(1,f/d),kind=s.visual.transition?.type??'fade';
 const style:React.CSSProperties=kind==='cut'?{}:kind==='wipe'?{clipPath:`inset(0 ${(1-enter)*100}% 0 0)`}:kind==='iris'?{clipPath:`circle(${enter*150}% at 50% 50%)`}:{opacity:enter};
 return <AbsoluteFill style={{...style,background:backgrounds[s.visual.background??'studio']??backgrounds.studio,overflow:'hidden'}}>
 <AbsoluteFill style={{transform:`translateX(${x*width}px) scale(${scale})`}}>
  <div style={{position:'absolute',left:'7%',top:'9%',width:'86%',textAlign:'center',color:ink,fontWeight:900,fontSize:width*.063,lineHeight:1.2}}>{s.screen?.headline}</div>
  <div style={{position:'absolute',left:'8%',top:'20%',width:'84%',textAlign:'center',color:ink,opacity:.7,fontSize:width*.029}}>{s.screen?.subtitle}</div>
  {layers.map(l=>{const data=objects.find(o=>o.id===l.contentRef);if(!data)throw new Error('Layer '+l.id+' references missing content '+l.contentRef);const time=l.unit==='beats'?beat:t,tracks=l.tracks??{},lx=sample(tracks.x,time,l.x??.5),ly=sample(tracks.y,time,l.y??.5),ls=sample(tracks.scale,time,l.scale??1)*(1+(l.beatAccent??0)*Math.exp(-phase*6)),rot=sample(tracks.rotation,time,l.rotation??0),opacity=sample(tracks.opacity,time,l.opacity??1);return <div key={l.id} style={{position:'absolute',left:lx*width,top:ly*height,width:(l.width??.6)*width,transform:`${l.anchor==='top-left'?'':'translate(-50%,-50%)'} scale(${ls}) rotate(${rot}deg)`,opacity}}><div style={{width:1080*(l.width??.6),transform:`scale(${width/1080})`,transformOrigin:'top left'}}><StudioObject data={{color:ink,...data}}/></div></div>;})}
 </AbsoluteFill><SubtitleLayer cues={s.captions} offset={-s.startFrame}/></AbsoluteFill>;
};
export const StudioFilm:React.FC<FilmProps>=p=><AbsoluteFill style={{background:'#101c2d',fontFamily:'Microsoft YaHei,Arial,sans-serif'}}>{p.scenes.map(s=><Sequence key={s.id} from={s.startFrame} durationInFrames={s.durationInFrames}><SceneView scene={s} bpm={p.bpm??120}/></Sequence>)}{p.audio!==false&&<Audio src={staticFile((p.assetPrefix??'studio/'+p.id)+'/mix.wav')}/>}</AbsoluteFill>;

