// 组件库展示片（gallery 命令用）：陈列 card/person/bars/icon 等可复用对象，属于能力预览，非业务成片。
import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {StudioObject} from '../objects';
export const StudioGallery:React.FC=()=>{const f=useCurrentFrame(),{width,height}=useVideoConfig();const items=[{type:'card',text:'可复用信息卡',value:'CONTENT'},{type:'person'},{type:'bars',values:[28,55,82],labels:['起点','过程','结果']},{type:'icon',symbol:'✦'}];return <AbsoluteFill style={{background:'#152b37',color:'#fff2d7',fontFamily:'Microsoft YaHei,sans-serif'}}><div style={{fontSize:width*.048,textAlign:'center',marginTop:height*.07,fontWeight:900}}>YOUR VIDEO COMPONENT LIBRARY</div>{items.map((d,i)=><div key={i} style={{position:'absolute',left:width*(i%2?.57:.08),top:height*(i<2?.28:.58),width:width*.35,transform:`translateY(${-Math.exp(-(f%15)/15*6)*7}px)`}}><StudioObject data={d}/></div>)}</AbsoluteFill>;};

