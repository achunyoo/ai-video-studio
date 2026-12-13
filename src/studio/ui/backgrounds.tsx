import React from 'react';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {Forest} from './primitives';
export const Background:React.FC<{kind:string;frame?:number}>=({kind,frame})=>{
 const current=useCurrentFrame();const f=frame??current;
 if(kind==='forest-day'||kind==='forest-night')return <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={{position:'absolute',inset:0,width:'100%',height:'100%'}}><Forest f={f} night={kind==='forest-night'}/></svg>;
 const style:React.CSSProperties=kind==='paper'?{background:'radial-gradient(ellipse at 50% 44%, #fff7dd 0%, #ddc99e 100%)'}:kind==='studio'?{background:'linear-gradient(145deg,#213b39,#101e26)'}:{background:'#204c3c'};
 return <AbsoluteFill style={style}/>;
};
