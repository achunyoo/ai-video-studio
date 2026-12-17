// 可复用对象注册表：每个 entry 把 ObjectData（type/text/values/action…）渲染成 SVG/React 图形。
// objectRegistry 注册了 text/card/shape/icon/person/bars/arrow，未注册的 type 会直接报错——
// 新增对象类型只在此扩展并同步 studio/catalog.json；person 的 walk/point/react 动作是 SVG 程序化动画。
import React from 'react';
import {interpolate} from 'remotion';
export type ObjectData={id?:string;type:string;text?:string;value?:string;color?:string;fill?:string;values?:number[];labels?:string[];symbol?:string;fontSize?:number;align?:'left'|'center'|'right';action?:'idle'|'walk'|'point'|'react';targetRef?:string;pointDirection?:'left'|'right';durationSeconds?:number;};
type ObjectProps={data:ObjectData;frame?:number;fps?:number;bpm?:number;beatPhase?:number};
const Person:React.FC<ObjectProps>=({data:d,frame=0,fps=30,bpm=120,beatPhase})=>{
 const action=d.action??'idle',t=frame/fps,phase=beatPhase??t*bpm/60%1;
 const breathing=Math.sin(t*2*Math.PI*.6)*2,step=action==='walk'?Math.sin(t*2*Math.PI*1.6)*18:0;
 const point=action==='point'?interpolate(frame,[0,Math.max(1,.45*fps)],[0,d.pointDirection==='left'?65:-65],{extrapolateRight:'clamp'}):0;
 const react=action==='react'?Math.sin(phase*Math.PI)*-12:0;
 return <svg viewBox="0 0 300 480"><ellipse cx="150" cy="460" rx="110" ry="15" fill="#0002"/><g transform={`translate(0 ${breathing+react})`}><path d={`M100 280 ${85+step} 450M200 280 ${215-step} 450`} stroke="#233b50" strokeWidth="40" strokeLinecap="round"/><path d={`M85 175 ${40-step} 290`} stroke={d.fill??'#efb65e'} strokeWidth="38" strokeLinecap="round"/><path d="M215 175 260 270" transform={`rotate(${point} 215 175)`} stroke={d.fill??'#efb65e'} strokeWidth="38" strokeLinecap="round"/><rect x="70" y="145" width="160" height="175" rx="55" fill={d.fill??'#efb65e'}/><circle cx="150" cy="83" r="64" fill="#ecc6a2"/><path d="M89 77Q90 5 151 12Q220 10 215 80L183 52 111 55Z" fill="#233b50"/><circle cx="129" cy="88" r="5" fill="#233b50"/><circle cx="172" cy="88" r="5" fill="#233b50"/><path d="M133 116Q150 129 170 113" fill="none" stroke="#233b50" strokeWidth="5" strokeLinecap="round"/></g></svg>;
};
const Bars:React.FC<ObjectProps>=({data:d,frame,fps=30})=>{
 const values=d.values??[32,58,84],maximum=Math.max(1,...values),duration=(d.durationSeconds??1)*fps;
 const progress=frame===undefined?1:interpolate(frame,[0,Math.max(1,duration)],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 const eased=1-(1-progress)**3;
 return <svg viewBox="0 0 600 430"><path d="M30 25V365H580" fill="none" stroke={d.color??'#d6e6de'} strokeWidth="3"/>{values.map((value,i)=>{
  const height=value/maximum*280*eased,x=55+i*500/values.length,width=Math.min(96,350/values.length);
  return <g key={i}><rect x={x} y={350-height} width={width} height={height} rx="12" fill={d.fill??'#efb65e'}/><text x={x+width/2} y={330-height} textAnchor="middle" fontSize="28" fill={d.color??'#fff2d7'}>{Math.round(value*eased)}</text><text x={x+width/2} y="407" textAnchor="middle" fontSize="26" fill={d.color??'#fff2d7'}>{d.labels?.[i]??i+1}</text></g>;
 })}</svg>;
};
export const objectRegistry:Record<string,React.FC<ObjectProps>>={
 text:({data:d})=><div style={{fontSize:d.fontSize??64,fontWeight:850,lineHeight:1.2,color:d.color??'#fff2d7',whiteSpace:'pre-wrap',textAlign:d.align??'center',overflowWrap:'anywhere'}}>{d.text}</div>,
 card:({data:d})=><div style={{background:d.fill??'#fff4df',color:d.color??'#183333',padding:36,borderRadius:28,boxShadow:'0 14px 40px #0003',border:'2px solid #ffffff30'}}><div style={{fontSize:30,opacity:.7}}>{d.text}</div><div style={{fontSize:80,fontWeight:900,marginTop:16}}>{d.value}</div></div>,
 shape:({data:d})=><svg viewBox="0 0 300 300"><rect x="5" y="5" width="290" height="290" rx="65" fill={d.fill??'#efb65e'}/><circle cx="150" cy="150" r="68" fill={d.color??'#fff1cf'} opacity=".45"/></svg>,
 icon:({data:d})=><svg viewBox="0 0 300 300"><circle cx="150" cy="150" r="135" fill={d.fill??'#efb65e'}/><text x="150" y="192" textAnchor="middle" fontSize="120" fontWeight="900" fill={d.color??'#183333'}>{d.symbol??'✦'}</text></svg>,
 person:Person,
 bars:Bars,
 arrow:({data:d})=><svg viewBox="0 0 600 180"><path d="M30 90H540M470 25 545 90 470 155" stroke={d.fill??'#efb65e'} strokeWidth="24" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
};
export const StudioObject:React.FC<ObjectProps>=props=>{const Component=objectRegistry[props.data.type];if(!Component)throw new Error('Unregistered object '+props.data.type);return <Component {...props}/>;};

