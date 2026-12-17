// 主画面组件：把 timeline + direction 生成的 FilmProps 渲染成逐帧画面，是 StudioFilm Composition 的本体。
// 每个场景按 startFrame/duration 切成 Sequence；scenario 的 visual.layers 通过 contentRef 引用 screen.objects，
// 不复制内容数据；在 1080 宽设计坐标里布局后整体缩放到目标画幅，相机/转场/节拍强调都在这里实现。
// 本文件只负责表现，不含任何题材口播——文案全部来自项目 JSON。
import React from 'react';
import {AbsoluteFill,Audio,Sequence,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {CaptionCue,SubtitleLayer} from './ui/captions';
import {sample,Track} from './motion';
import {StudioObject,ObjectData} from './objects';

type Layer={
 id:string;contentRef:string;x?:number;y?:number;width?:number;scale?:number;rotation?:number;opacity?:number;
 anchor?:'center'|'top-left';unit?:'seconds'|'beats';
 tracks?:Partial<Record<'x'|'y'|'scale'|'rotation'|'opacity',Track>>;
 beatAccent?:number;enterSeconds?:number;exitSeconds?:number;
};
type Scene={
 id:string;startFrame:number;durationInFrames:number;captions:CaptionCue[];
 screen:{headline?:string;subtitle?:string;objects?:ObjectData[]};
 visual:{background?:string;template?:string;layers?:Layer[];
  camera?:{fromScale?:number;toScale?:number;fromX?:number;toX?:number};
  transition?:{type:string;durationFrames?:number}};
};
export type FilmProps={title:string;id:string;scenes:Scene[];bpm?:number;meter?:number;assetPrefix?:string;audio?:boolean};
const backgrounds:Record<string,string>={
 paper:'radial-gradient(ellipse at 60% 30%,#fff8e9,#e4d0af)',
 studio:'radial-gradient(ellipse at 70% 20%,#264b53,#101c2d)',
 light:'linear-gradient(135deg,#f5faf9,#d5e8ed)',dark:'linear-gradient(135deg,#17252f,#090e18)',
 gradient:'linear-gradient(135deg,#513c82,#122d4e)',
};

const SceneView:React.FC<{scene:Scene;bpm:number}>=({scene,bpm})=>{
 const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig();
 // Lay out once in a 1080-wide design space, then scale the whole canvas.
 // Scaling only each object's contents left its unscaled DOM height in the anchor calculation.
 const designWidth=1080,designHeight=height*designWidth/width;
 const seconds=frame/fps,beat=seconds*bpm/60;
 const phase=((scene.startFrame+frame)/fps*bpm/60)%1;
 const ink=['light','paper'].includes(scene.visual.background??'studio')?'#183333':'#fff2d7';
 const objects=scene.screen?.objects??[],template=scene.visual.template??'layers';
 const explicit=Boolean(scene.visual.layers?.length);
 const layers:Layer[]=explicit?scene.visual.layers!:objects.map((object,i)=>({
  id:object.id!,contentRef:object.id!,x:.5,y:template==='comparison'?.55:.45+i*.18,width:.7,
  // Legacy comparison is sequential focus, not a fixed two-column layout.
  opacity:template==='comparison'?(Math.min(objects.length-1,Math.floor(frame/(scene.durationInFrames/objects.length)))===i?1:0):1,
 }));
 const camera=scene.visual.camera??{};
 const progress=Math.max(0,Math.min(1,frame/Math.max(1,scene.durationInFrames-1)));
 const eased=progress*progress*(3-2*progress);
 const scale=(camera.fromScale??1)+((camera.toScale??1)-(camera.fromScale??1))*eased;
 const cameraX=(camera.fromX??0)+((camera.toX??0)-(camera.fromX??0))*eased;
 const duration=Math.min(scene.visual.transition?.durationFrames??10,Math.max(1,scene.durationInFrames/3));
 const enter=Math.min(1,frame/duration),kind=scene.visual.transition?.type??'fade';
 const transition:React.CSSProperties=kind==='cut'?{}:kind==='wipe'
  ?{clipPath:`inset(0 ${(1-enter)*100}% 0 0)`}:kind==='iris'
  ?{clipPath:`circle(${enter*150}% at 50% 50%)`}:{opacity:enter};
 return <AbsoluteFill style={{...transition,background:backgrounds[scene.visual.background??'studio']??backgrounds.studio,overflow:'hidden'}}>
  <div style={{position:'absolute',width:designWidth,height:designHeight,transform:`scale(${width/designWidth})`,transformOrigin:'top left'}}>
  <AbsoluteFill style={{transform:`translateX(${cameraX*designWidth}px) scale(${scale})`}}>
   <div style={{position:'absolute',left:'7%',top:'9%',width:'86%',textAlign:'center',color:ink,fontWeight:900,fontSize:designWidth*.063,lineHeight:1.2}}>{scene.screen?.headline}</div>
   <div style={{position:'absolute',left:'8%',top:'20%',width:'84%',textAlign:'center',color:ink,opacity:.7,fontSize:designWidth*.029}}>{scene.screen?.subtitle}</div>
   {layers.map(layer=>{
    const data=objects.find(o=>o.id===layer.contentRef);
    if(!data)throw new Error('Layer '+layer.id+' references missing content '+layer.contentRef);
    const time=layer.unit==='beats'?beat:seconds,tracks=layer.tracks??{};
    const x=sample(tracks.x,time,layer.x??.5),y=sample(tracks.y,time,layer.y??.5);
    const size=sample(tracks.scale,time,layer.scale??1)*(1+(layer.beatAccent??0)*Math.exp(-phase*6));
    const rotation=sample(tracks.rotation,time,layer.rotation??0);
    const entry=layer.enterSeconds?Math.min(1,seconds/layer.enterSeconds):1;
    const exit=layer.exitSeconds?Math.min(1,(scene.durationInFrames-frame)/(fps*layer.exitSeconds)):1;
    const opacity=sample(tracks.opacity,time,layer.opacity??1)*entry*exit;
    const target=layers.find(candidate=>candidate.contentRef===data.targetRef);
    const targetTime=target?.unit==='beats'?beat:seconds;
    const targetX=target?sample(target.tracks?.x,targetTime,target.x??.5):undefined;
    const widthFraction=layer.width??.6;
    return <div key={layer.id} style={{position:'absolute',left:x*designWidth,top:y*designHeight,width:widthFraction*designWidth,
     transform:`${layer.anchor==='top-left'?'':'translate(-50%,-50%)'} scale(${size}) rotate(${rotation}deg)`,opacity}}>
      <StudioObject frame={frame} fps={fps} bpm={bpm} beatPhase={phase} data={{color:ink,...data,...(targetX!==undefined?{pointDirection:targetX<x?'left':'right'}:{})}}/>
    </div>;
   })}
  </AbsoluteFill>
  </div>
  <SubtitleLayer cues={scene.captions} offset={-scene.startFrame}/>
 </AbsoluteFill>;
};

export const StudioFilm:React.FC<FilmProps>=props=><AbsoluteFill style={{background:'#101c2d',fontFamily:'Microsoft YaHei,Arial,sans-serif'}}>
 {props.scenes.map(scene=><Sequence key={scene.id} from={scene.startFrame} durationInFrames={scene.durationInFrames}>
  <SceneView scene={scene} bpm={props.bpm??120}/>
 </Sequence>)}
 {props.audio!==false&&<Audio src={staticFile((props.assetPrefix??'studio/'+props.id+'/final')+'/mix.wav')}/>}
</AbsoluteFill>;
