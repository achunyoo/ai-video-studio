// 能力实验室（capabilities 命令用）：集中演示 Three.js 程序化 3D 与运动能力，独立于业务项目 JSON。
// 导出 CapabilityLab（长演示）与 CapabilityBench3D（短基准片）；这里验证过的能力不等于导演 JSON 已支持任意 3D。
import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Vector2} from 'three';

const P={ink:'#102f29',forest:'#21583f',green:'#467653',mint:'#c9d6ae',paper:'#fff0ce',gold:'#ffbf4d',rust:'#df7445'};
const bound={extrapolateLeft:'clamp' as const,extrapolateRight:'clamp' as const};
const progress=(f:number,a:number,b:number)=>interpolate(f,[a,b],[0,1],bound);
const text=(x:number,y:number,value:string,size=35,color=P.paper,anchor:'start'|'middle'|'end'='middle')=><text x={x} y={y} fill={color} fontSize={size} fontWeight="800" textAnchor={anchor}>{value}</text>;

function Header({number,title,detail}:{number:string;title:string;detail:string}){
 return <g>{text(95,89,'FOREST MOTION STUDIO',22,P.mint,'start')}{text(1825,89,number+' / 05',22,P.mint,'end')}<path d="M95 115H1825" stroke={P.mint} strokeWidth="1" opacity=".25"/>{text(95,210,title,68,P.paper,'start')}{text(98,270,detail,28,P.mint,'start')}</g>;
}
function Jar({x=0,y=0,s=1,label='养老蜜',fill=P.gold}:{x?:number;y?:number;s?:number;label?:string;fill?:string}){
 return <g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cx="100" cy="250" rx="100" ry="14" fill="#071e16" opacity=".22"/><path d="M30 39 16 96 9 204Q8 242 46 245H154Q192 242 191 204L184 96 170 39Z" fill={fill} stroke={P.ink} strokeWidth="6"/><rect x="25" y="13" width="150" height="40" rx="10" fill={P.rust} stroke={P.ink} strokeWidth="6"/>{[45,70,95,120,145].map(x=><path key={x} d={`M${x} 20V45`} stroke="#9b562c" strokeWidth="4"/>)}<rect x="28" y="112" width="144" height="70" rx="13" fill={P.paper} stroke={P.ink} strokeWidth="3"/>{text(100,158,label,27,P.ink)}</g>;
}
function Trees({x=0,y=0,s=1,color=P.forest}:{x?:number;y?:number;s?:number;color?:string}){
 return <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>{[0,1,2,3,4].map(i=><g key={i} transform={`translate(${i*160} ${Math.sin(i*2)*30})`}><path d="M0 0 72-130H43L90-230H55L110-340 165-230H130L177-130H148L220 0Z"/><rect x="100" y="-20" width="20" height="70"/></g>)}</g>;
}
const PaperScene=()=> <g><rect width="390" height="420" fill={P.mint}/><circle cx="300" cy="85" r="80" fill={P.paper}/><Trees x={-80} y={370} s={.7}/></g>;
const JarScene=()=> <g><rect width="390" height="420" fill={P.rust}/><circle cx="195" cy="205" r="145" fill={P.gold}/><Jar x={95} y={88} s={1}/></g>;

function CutGallery(){
 const f=useCurrentFrame();const p=progress(f,12,100);
 const kinds=['擦除 / WIPE','叠化 / DISSOLVE','圆形揭示 / IRIS','分屏开合 / SPLIT'];
 return <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{background:P.ink}}><Header number="01" title="剪辑，也能是一种节奏" detail="同一组矢量图层，四种衔接方式；持续时间与曲线均可配置。"/>
  {kinds.map((label,i)=><g key={label} transform={`translate(${105+i*440} 365)`}><defs><clipPath id={'cut-card-'+i}><rect width="390" height="420" rx="25"/></clipPath><clipPath id={'cut-mask-'+i}>{i===0?<rect width={390*p} height="420"/>:i===2?<circle cx="195" cy="210" r={290*p}/>:<rect width="390" height="420"/>}</clipPath></defs><g clipPath={`url(#cut-card-${i})`}><PaperScene/>{i===0||i===2?<g clipPath={`url(#cut-mask-${i})`}><JarScene/></g>:i===1?<g opacity={p}><JarScene/></g>:<><defs><clipPath id="left-half"><rect width="195" height="420"/></clipPath><clipPath id="right-half"><rect x="195" width="195" height="420"/></clipPath></defs><JarScene/><g transform={`translate(${-p*205} 0)`} clipPath="url(#left-half)"><PaperScene/></g><g transform={`translate(${p*205} 0)`} clipPath="url(#right-half)"><PaperScene/></g></>}</g>{text(195,482,label,27,P.paper)}<rect y="515" width="390" height="5" rx="2" fill="#41614b"/><rect y="515" width={390*p} height="5" rx="2" fill={P.gold}/></g>)}
  {text(960,985,'CUT  ·  DISSOLVE  ·  MASK  ·  SPLIT',22,P.mint)}
 </svg>;
}

function CameraStudy(){
 const f=useCurrentFrame();const p=interpolate(f,[0,120],[0,1],{...bound,easing:Easing.inOut(Easing.cubic)});
 const scale=1+p*.38;
 return <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{background:P.ink}}><Header number="02" title="渐进、推拉与视差" detail="镜头沿曲线推进，远景、角色与近景分别移动；它们不是整张画面一起放大。"/>
  <defs><clipPath id="camera-window"><rect x="110" y="330" width="1700" height="590" rx="34"/></clipPath></defs>
  <g clipPath="url(#camera-window)"><rect x="110" y="330" width="1700" height="590" fill={P.mint}/><circle cx={1510-p*35} cy="460" r="170" fill={P.paper}/><Trees x={60-p*45} y={760} s={.9} color="#85a279"/><path d="M100 875Q520 670 1050 830T1900 800V1000H100Z" fill={P.green}/><g transform={`translate(${960-p*120} 860) scale(${scale})`}><Jar x={-100} y={-300} s={1.15}/></g><Trees x={-100-p*210} y={1050} s={1.6} color={P.forest}/><Trees x={1450-p*300} y={1110} s={1.8} color={P.ink}/></g>
  <g transform="translate(165 870)"><rect x="0" y="-43" width="310" height="60" rx="30" fill={P.paper}/>{text(155,-3,'慢入  →  推近  →  慢出',23,P.ink)}</g>{text(960,992,`推近 ${(scale*100).toFixed(0)}%  /  远景 1×  ·  主体 3×  ·  近景 6×`,28,P.mint)}
 </svg>;
}

function RevealStudy(){
 const f=useCurrentFrame();const p=progress(f,5,112);
 const curve='M160 775C370 775 310 445 550 485S850 890 1080 680 1370 425 1680 600';
 return <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{background:P.ink}}><Header number="03" title="渐进揭示，让视线有路可走" detail="路径描边、遮罩裁切与液面填充；用同一时间轴组织信息出现的顺序。"/>
  <defs><clipPath id="word-reveal"><rect x="550" y="805" width={1100*p} height="100"/></clipPath><clipPath id="honey-fill"><path d="M30 39 16 96 9 204Q8 242 46 245H154Q192 242 191 204L184 96 170 39Z"/></clipPath></defs>
  <path d={curve} fill="none" stroke="#345b48" strokeWidth="22" strokeLinecap="round"/><path d={curve} fill="none" stroke={P.gold} strokeWidth="22" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1-p}/>
  {[0,1,2,3].map(i=><g key={i} transform={`translate(${250+i*420} ${i%2?550:720})`} opacity={progress(f,10+i*20,20+i*20)}><circle r="35" fill={P.paper}/>{text(0,12,String(i+1),31,P.ink)}</g>)}
  <g transform="translate(1400 390) scale(1.3)"><Jar fill="#54725e"/><g clipPath="url(#honey-fill)"><rect x="0" y={245-220*p} width="200" height={220*p} fill={P.gold}/></g><rect x="28" y="112" width="144" height="70" rx="13" fill={P.paper}/>{text(100,158,Math.round(p*100)+'%',32,P.ink)}</g>
  <g clipPath="url(#word-reveal)">{text(550,883,'把复杂过程，一步一步讲清楚。',60,P.paper,'start')}</g>{text(960,996,'PATH REVEAL  ·  CLIP PATH  ·  FILL',23,P.mint)}
 </svg>;
}

function BeatStudy(){
 const f=useCurrentFrame(),beat=Math.floor(f/15),phase=(f%15)/15,bounce=Math.sin(phase*Math.PI)*28,pulse=Math.exp(-phase*6);
 const words=['统筹基金','个人账户','财政补助','就业与产出'];
 return <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{background:P.ink}}><Header number="04" title="同一拍点，带动画面与重点" detail="120 BPM × 30 fps = 每拍 15 帧；卡拍、形变与镜头脉冲都可复现。"/>
  {words.map((word,i)=>{const active=beat%4===i;const s=active?1+.045*pulse:1;return <g key={word} transform={`translate(${300+i*440} ${620-(active?bounce:0)}) scale(${s})`}><circle r="155" fill={active?P.gold:P.forest}/><Jar x={-70} y={-117} s={.7} label={['统筹','账户','财政','产出'][i]} fill={active?P.rust:P.mint}/>{text(0,240,word,37,active?P.gold:P.paper)}<path d="M-125 290H125" stroke={active?P.gold:'#315844'} strokeWidth={active?7:3} strokeLinecap="round"/></g>;})}
  {text(960,1000,'重点随重拍突出，字幕与说明保持稳定。',29,P.mint)}
 </svg>;
}

export function HoneyJarModel({frame,wireframe=false}:{frame:number;wireframe?:boolean}){
 const profile=useMemo(()=>[
  [0,.06],[.68,.06],[.88,.10],[1.02,.25],[1.07,.55],[1.06,1.6],[1.0,1.9],[.88,2.1],[.76,2.16],[.76,2.35],[.82,2.4]
 ].map(([x,y])=>new Vector2(x,y)),[]);
 return <group rotation={[0,frame*.008,0]} position={[0,.06,0]}>
  <mesh castShadow><latheGeometry args={[profile,64]}/><meshStandardMaterial color="#d99927" roughness={.24} metalness={.16} wireframe={wireframe}/></mesh>
  <mesh position={[0,2.45,0]} castShadow><cylinderGeometry args={[.91,.91,.20,64]}/><meshStandardMaterial color="#513a22" roughness={.5} wireframe={wireframe}/></mesh>
  <mesh position={[0,2.58,0]} castShadow><cylinderGeometry args={[.79,.86,.08,64]}/><meshStandardMaterial color="#f4cc77" metalness={.32} roughness={.25} wireframe={wireframe}/></mesh>
  {Array.from({length:24},(_,i)=>{const a=i/24*Math.PI*2;return <mesh key={i} position={[Math.sin(a)*.91,2.45,Math.cos(a)*.91]} rotation={[0,a,0]}><boxGeometry args={[.035,.17,.035]}/><meshStandardMaterial color="#a27a3a" wireframe={wireframe}/></mesh>;})}
  <mesh position={[0,1.16,1.045]} castShadow><boxGeometry args={[1.27,.85,.04]}/><meshStandardMaterial color="#fff0ce" roughness={.8} wireframe={wireframe}/></mesh>
  <mesh position={[0,1.15,1.08]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.24,.035,8,48]}/><meshStandardMaterial color="#376344" roughness={.65} wireframe={wireframe}/></mesh>
  <mesh position={[0,1.15,1.09]} rotation={[0,0,Math.PI/4]}><boxGeometry args={[.13,.13,.035]}/><meshStandardMaterial color="#d99927" wireframe={wireframe}/></mesh>
 </group>;
}

function CameraOrbit({frame}:{frame:number}){
 const camera=useThree(s=>s.camera);const angle=.48+frame*.0026;
 const x=Math.sin(angle)*6.7,y=3.3+Math.sin(frame*.005)*.35,z=Math.cos(angle)*6.7;
 useLayoutEffect(()=>{camera.position.set(x,y,z);camera.lookAt(0,1.2,0);camera.updateProjectionMatrix();},[camera,x,y,z]);
 return null;
}
export function JarWorld({frame,wireframe=false}:{frame:number;wireframe?:boolean}){
 return <><color attach="background" args={[P.ink]}/><fog attach="fog" args={[P.ink,12,28]}/><CameraOrbit frame={frame}/><ambientLight intensity={.65}/><directionalLight position={[4,7,5]} intensity={2.4} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}/><pointLight position={[-4,3,-2]} intensity={32} color="#f3bd59"/><pointLight position={[3,2,4]} intensity={12} color="#c4ead7"/>
  <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[200,200]}/><meshStandardMaterial color="#184332" roughness={.91}/></mesh>
  <mesh position={[0,.04,0]} receiveShadow><cylinderGeometry args={[1.7,1.8,.1,64]}/><meshStandardMaterial color="#315943" roughness={.65} metalness={.15}/></mesh>
  <HoneyJarModel frame={frame} wireframe={wireframe}/>
  <group position={[0,.11,0]} rotation={[-Math.PI/2,0,0]}><mesh><torusGeometry args={[2.05,.016,8,120]}/><meshBasicMaterial color={P.gold} transparent opacity={.55}/></mesh><mesh><torusGeometry args={[2.35,.008,8,120]}/><meshBasicMaterial color={P.mint} transparent opacity={.25}/></mesh></group>
 </>;
}
function ThreeStudy({bench=false}:{bench?:boolean}){
 const f=useCurrentFrame(),{width,height}=useVideoConfig();const wireframe=!bench&&f>=90&&f<170;
 return <AbsoluteFill style={{backgroundColor:P.ink}}><ThreeCanvas width={width} height={height} camera={{fov:39,near:.1,far:100}} shadows gl={{antialias:true,alpha:false}}><JarWorld frame={f} wireframe={wireframe}/></ThreeCanvas>
  {!bench&&<svg width={width} height={height} viewBox="0 0 1920 1080" style={{position:'absolute',pointerEvents:'none',fontFamily:'Microsoft YaHei, sans-serif'}}><Header number="05" title="真正的三维，不是平面贴图" detail="旋转体建模 × 实时材质 × 三点布光 × 帧驱动镜头绕行"/>
   <g transform="translate(120 830)"><rect x="-25" y="-55" width="600" height="122" rx="22" fill={P.ink} opacity=".88"/>{text(0,-8,wireframe?'线框检查 / WIREFRAME':'旋转体 / LATHE GEOMETRY',31,P.gold,'start')}{text(0,38,wireframe?'同一几何体，查看网格与结构':'参数化轮廓，生成可编辑的立体蜂蜜罐',25,P.paper,'start')}</g>{text(960,1020,'程序模型与镜头已实现；真实毛发、复杂绑定与离线光追属于另一制作层。',24,P.mint)}</svg>}
 </AbsoluteFill>;
}

export const CapabilityBench3D:React.FC=()=> <ThreeStudy bench/>;
export const CapabilityLab:React.FC=()=> <AbsoluteFill style={{backgroundColor:P.ink,fontFamily:'Microsoft YaHei, sans-serif'}}>
 <Sequence from={0} durationInFrames={120}><CutGallery/></Sequence>
 <Sequence from={120} durationInFrames={120}><CameraStudy/></Sequence>
 <Sequence from={240} durationInFrames={120}><RevealStudy/></Sequence>
 <Sequence from={360} durationInFrames={120}><BeatStudy/></Sequence>
 <Sequence from={480} durationInFrames={240}><ThreeStudy/></Sequence>
</AbsoluteFill>;
