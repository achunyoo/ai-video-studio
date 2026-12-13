import React from 'react';
import {interpolate,spring} from 'remotion';
import {useRhythm} from './rhythm';

const C={ink:'#172f29',dark:'#102c26',green:'#326951',mint:'#b8d4a4',cream:'#fff0cb',gold:'#ffbd45',orange:'#ed6b36',red:'#e65543',paper:'#fff8e6',blue:'#75b7b2'};
const clamp={extrapolateLeft:'clamp' as const,extrapolateRight:'clamp' as const};
const ramp=(f:number,a:number,b:number)=>interpolate(f,[a,b],[0,1],clamp);
const ease=(f:number,d=0)=>spring({fps:30,frame:Math.max(0,f-d),config:{damping:17,stiffness:145,mass:0.8}});
const txt=(x:number,y:number,text:string,size=46,fill=C.cream,anchor='middle',weight=900)=> <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor as any} fontWeight={weight} letterSpacing={-1}>{text}</text>;

function Tree({x,y,s=1,color=C.green}:{x:number;y:number;s?:number;color?:string}){
  return <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-8 0H8L15-180H-15Z" fill="#254c3e"/><path d="M0-510 105-320H64L141-172H92L170-12H-170L-92-172H-141L-64-320H-105Z" fill={color}/><path d="M0-490V-20L-112-20-60-165-95-165-38-313-74-313Z" fill="white" opacity=".055"/></g>;
}
function Forest({f,night=false}:{f:number;night?:boolean}){
  return <g><rect width="1080" height="1920" fill={night?'#15362f':'#204c3c'}/><circle cx={770+Math.sin(f/160)*15} cy="480" r="420" fill={night?'#af8956':'#b9ca8d'} opacity=".12"/><circle cx="770" cy="480" r="280" fill="#f5d897" opacity=".06"/>
    <path d="M0 1140Q260 950 510 1130T1080 1060V1920H0Z" fill="#2e624b"/><path d="M0 1320Q300 1080 620 1250T1080 1190V1920H0Z" fill="#397257"/>
    {[[-30,1370,1.5],[150,1320,.95],[350,1230,.65],[950,1250,1.05],[1110,1460,1.75]].map(([x,y,s],i)=><Tree key={i} x={x+Math.sin(f/210+i)*6} y={y} s={s} color={i%2?'#285f49':'#1c493b'}/>)}
    <path d="M0 1450Q260 1300 540 1410T1080 1390V1920H0Z" fill={night?'#244c39':'#537b4a'}/><ellipse cx="530" cy="1480" rx="630" ry="160" fill="#d1b572" opacity=".15"/>
    {Array.from({length:14},(_,i)=><circle key={i} cx={(i*173+f*(i%2?.35:-.2)+1200)%1200-60} cy={440+(i*131)%900+Math.sin(f/35+i)*20} r={i%3+2} fill="#f9db92" opacity={.15+.12*Math.sin(f/28+i)}/>)}
  </g>;
}
function Jar({x=0,y=0,s=1,level=.6,label='养老蜜',empty=false,tilt=0}:{x?:number;y?:number;s?:number;level?:number;label?:string;empty?:boolean;tilt?:number}){
  const r=useRhythm();
  const h=190*Math.max(.04,level);
  return <g transform={`translate(${x} ${y-r.bounce*.5}) scale(${s}) rotate(${tilt+(r.enabled?Math.sin(r.phase*Math.PI)*1.2*(r.beat%2?1:-1):0)} 110 250)`}><ellipse cx="110" cy="268" rx="105" ry="17" fill="#0a211b" opacity=".2"/><path d="M35 42Q25 62 20 98L10 204Q8 251 55 258H165Q212 251 210 204L200 98Q195 62 185 42Z" fill={C.paper} stroke={C.ink} strokeWidth="7"/>
    <path d={`M19 ${250-h}Q75 ${240-h} 110 ${250-h}T201 ${250-h}L205 210Q207 246 165 250H55Q13 246 15 210Z`} fill={empty?'#ded5ba':C.gold}/>
    <path d="M40 78Q27 150 28 199" stroke="white" strokeWidth="12" opacity=".7" fill="none" strokeLinecap="round"/><rect x="30" y="16" width="160" height="43" rx="12" fill="#e79a35" stroke={C.ink} strokeWidth="7"/><path d="M46 22V50M67 22V50M88 22V50M109 22V50M130 22V50M151 22V50M172 22V50" stroke="#aa6724" strokeWidth="5"/><rect x="34" y="120" width="152" height="70" rx="13" fill={C.paper} stroke="#b0853d" strokeWidth="3"/>{txt(110,165,label,30,C.ink)}{empty&&<g stroke={C.red} strokeWidth="13" strokeLinecap="round"><path d="M76 86 145 109M145 86 76 109"/></g>}</g>;
}
function Book({x,y,s=1,label='个人账户',f=0}:{x:number;y:number;s?:number;label?:string;f?:number}){
  const r=useRhythm();
  return <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="0" y="0" width="260" height="300" rx="20" fill="#f6dfac" stroke={C.ink} strokeWidth="7"/><rect x="0" y="0" width="25" height="300" rx="10" fill={C.orange}/>{txt(145,65,label,34,C.ink)}<path d="M56 95H225M56 145H225M56 195H225M56 245H225" stroke="#b5a480" strokeWidth="3"/>{[0,1,2].map(i=>{const a=r.enabled?15+i*15:8+i*10;return <g key={i} opacity={ramp(f,a,a+5)} transform={`translate(0 ${r.enabled?4*(1-ease(f,a)):0})`}><path d={`M70 ${116+i*50}l12 12 25-28`} stroke={C.green} strokeWidth="7" strokeLinecap="round" fill="none"/>{txt(175,130+i*50,'记入',26,C.green)}</g>;})}</g>;
}
function Coin({x,y,s=1}:{x:number;y:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`}><circle r="26" fill={C.gold} stroke="#b97c24" strokeWidth="5"/><path d="M-9-9 0 0 9-9M0 0V14M-10 4H10" stroke="#9b6120" strokeWidth="4" fill="none"/></g>;}
function Flow({d,f,color=C.gold,width=22}:{d:string;f:number;color?:string;width?:number}){const r=useRhythm();return <g><path d={d} fill="none" stroke={C.ink} strokeWidth={width+12} strokeLinecap="round"/><path d={d} fill="none" stroke={color} strokeWidth={width+2*r.pulse} strokeLinecap="round"/><path d={d} fill="none" stroke={C.paper} strokeWidth="5" strokeDasharray="5 39" strokeDashoffset={r.enabled?-r.step*44:-f*4} opacity=".65"/></g>;}
function Bubble({x,y,text,f,color=C.paper}:{x:number;y:number;text:string;f:number;color?:string}){const p=ease(f),length=Math.max(1,Array.from(text).length),width=Math.min(720,Math.max(300,length*43+68)),fontSize=Math.min(38,width/length*.82);return <g transform={`translate(${x} ${y}) scale(${p})`}><rect x={-width/2} y="-48" width={width} height="96" rx="36" fill={color} stroke={C.ink} strokeWidth="5"/><path d={`M${width*.15} 44 ${width*.2} 80 ${width*.25} 44`} fill={color} stroke={C.ink} strokeWidth="5"/>{txt(0,16,text,fontSize,C.ink)}</g>;}
function Factory({x,y,s=1}:{x:number;y:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 90 80 35V90L160 35V90H235V240H0Z" fill="#e2a459" stroke={C.ink} strokeWidth="7"/><rect x="195" y="-12" width="30" height="110" fill={C.orange} stroke={C.ink} strokeWidth="6"/>{[30,95,160].map(v=><rect key={v} x={v} y="120" width="40" height="48" rx="4" fill={C.cream} stroke={C.ink} strokeWidth="4"/>)}<rect x="80" y="190" width="80" height="50" fill={C.ink}/>{txt(120,212,'蜂蜜厂',26,C.cream)}</g>;}
function Star({x,y,s=1,f=0}:{x:number;y:number;s?:number;f?:number}){return <g transform={`translate(${x} ${y}) scale(${s}) rotate(${f*.5})`}><path d="M0-75 18-23 67-43 35 0 74 30 21 28 0 80-18 28-70 41-36 0-68-38-20-22Z" fill={C.gold} stroke={C.ink} strokeWidth="5"/></g>;}

export {C as colors,txt as svgText,ramp,ease,Tree,Forest,Jar,Book,Coin,Flow,Bubble,Factory,Star};
