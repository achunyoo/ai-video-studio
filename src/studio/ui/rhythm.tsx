import React, {createContext,useContext} from 'react';

export const BEAT_FRAMES=15;
export const BAR_FRAMES=60;
export type RhythmConfig={fps?:number;bpm?:number;meter?:number;enabled?:boolean};
export function rhythmAt(frame:number,setting:boolean|RhythmConfig=true){
 const config=typeof setting==='boolean'?{fps:30,bpm:120,meter:4,enabled:setting}: {fps:30,bpm:120,meter:4,enabled:true,...setting};
 const {fps,bpm,meter,enabled}=config,framesPerBeat=fps*60/bpm,position=Math.max(0,frame)/framesPerBeat;
 const beat=Math.floor(position), phase=position-beat;
 const pulse=enabled?Math.exp(-phase*6):0;
 const strong=beat%meter===0;
 return {enabled,frame,beat,phase,pulse,strong,speaking:true,bar:Math.floor(beat/meter),bounce:enabled?Math.sin(phase*Math.PI)*10:0,step:beat+1-Math.pow(1-phase,3)};
}
export const RhythmContext=createContext(rhythmAt(0,false));
export const useRhythm=()=>useContext(RhythmContext);
export const RhythmProvider:React.FC<RhythmConfig&{frame:number;children:React.ReactNode}>=({frame,children,...config})=><RhythmContext.Provider value={rhythmAt(frame,config)}>{children}</RhythmContext.Provider>;
export function Ornament({frame}:{frame:number}){
 const r=rhythmAt(frame);
 return <g pointerEvents="none">
  <defs><pattern id="classical-paper" width="137" height="149" patternUnits="userSpaceOnUse">{Array.from({length:19},(_,i)=><circle key={i} cx={(i*37+11)%137} cy={(i*53+9)%149} r={i%3===0?1.4:.7} fill="#fff1cd" opacity=".09"/>)}</pattern></defs>
  <rect width="1080" height="1920" fill="url(#classical-paper)"/>
  {[false,true].map((right)=><g key={String(right)} transform={right?'translate(1080 0) scale(-1 1)':''} fill="none" stroke="#e3c181" strokeWidth="2.3" opacity=".5"><path d="M42 195V150H180M49 190V157H153M42 150Q76 150 76 183Q76 198 65 198Q48 198 55 184M85 157Q110 164 110 177Q109 190 96 185"/><path d="M42 1510V1548H180M50 1515V1540H135"/></g>)}
  {[0,1,2,3].map(i=><g key={i} transform={`translate(${495+i*30} 510) rotate(45)`}><rect x="-4" y="-4" width={8} height={8} fill={i===r.beat%4?'#ffc561':'#a1b7a0'} opacity={i===r.beat%4?.8:.35}/></g>)}
  <path d="M95 550Q540 582 985 550" fill="none" stroke="#e3c181" strokeWidth="1" opacity=".19"/>
 </g>;
}
