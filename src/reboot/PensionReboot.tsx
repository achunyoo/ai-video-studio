import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame} from 'remotion';
import timing from '../../public/pension-reboot/timing.json';
import classicalTiming from '../../public/pension-classical/timing.json';
import {Bear, Worker} from './Characters';
import {Ornament,RhythmContext,rhythmAt,useRhythm} from './Rhythm';

import {colors as C,svgText as txt,ramp,ease,Tree,Forest,Jar,Book,Coin,Flow,Bubble,Factory,Star} from '../studio/ui/primitives';

const PosBear=({x,y,s=1,f,kind='cub',talk=false,mood='neutral',pose='hold',rotate=0}:any)=>{const r=useRhythm();const stretch=1+(r.strong?.02:.012)*r.pulse;return <g transform={`translate(${x} ${y+(r.enabled?-r.bounce+480*s*(1-stretch):Math.sin(f/12)*3)}) rotate(${rotate+(r.enabled?Math.sin(r.phase*Math.PI)*(r.beat%2?1:-1)*.7:0)} ${150*s} ${480*s}) scale(${s/(r.enabled?stretch:1)} ${s*stretch})`}><Bear kind={kind} frame={f} talk={talk&&r.speaking} mood={mood} pose={pose}/></g>;};
const PosWorker=({x,y,s=1,f,talk=true,pose='point'}:any)=>{const r=useRhythm();return <g transform={`translate(${x} ${y+(r.enabled?-r.bounce*.75:Math.sin(f/11)*3)}) rotate(${r.enabled?Math.sin(r.phase*Math.PI)*(r.beat%2?1:-1)*.65:0} ${150*s} ${480*s}) scale(${s})`}><Worker frame={f} talk={talk&&r.speaking} pose={pose}/></g>;};

const headlines:Record<string,[string,string,string]>={
 hook:['俺的养老蜜','谁喝了？！','一场发生在狗熊岭的养老误会'],
 accuse:['月月都在交','咋没给俺剩？','熊二发现了一个「大问题」'],
 reveal:['养老保险','有两笔账','企业职工基本养老保险 · 简化示意'],
 two:['同一份保障','两路缴费','单位与个人，分别走向哪里？'],
 flow:['今天的缴费','帮今天的老人','统筹基金 → 统筹养老金'],
 account:['你自己的那份','也在记账','个人账户养老金 + 统筹养老金'],
 aging:['采蜜的少了','领蜜的多了','老龄化，怎样改变这笔账？'],
 fiscal:['账更紧了','财政来补位','基本养老金支付不足时，政府给予补贴'],
 machine:['保障的底气','还在生产里','就业更多 · 工资更高 · 产出更足'],
 understand:['今天帮老人','自己攒权益','社会共济，和个人账户一起发挥作用'],
 end:['道理俺懂了','蜂蜜能喝了吧？','狗熊岭经济课 · 养老保障从哪来'],
};

function Scene({id,f,duration}:{id:string;f:number;duration:number}){
 const r=useRhythm();
 const p=f/duration, pop=ease(f,3), shake=f<12?Math.sin(f*2)*7*(1-f/12):0;
 if(id==='hook')return <g><g transform={`translate(${shake} 0)`}><Star x={850} y={650} s={1.6} f={0}/><PosBear x={220} y={760} s={2.12} f={f} talk mood="shock" pose="hold"/><g transform={`translate(530 770) scale(${1.1+pop*.3}) rotate(${-150+Math.sin(f/9)*8})`}><Jar x={-110} y={-130} empty label="养老蜜"/></g></g>{txt(540,710,'空 的 ？',74,C.gold)}<path d="M160 760 115 710M145 840 70 820M890 850 970 815M905 765 950 710" stroke={C.gold} strokeWidth="10" strokeLinecap="round"/><Bubble x={235} y={1160} text="案发现场！" f={f-22}/></g>;
 if(id==='accuse')return <g><circle cx="510" cy="1000" r="390" fill={C.cream} opacity=".08"/><PosBear x={120} y={660} s={2.2} f={f} talk mood="shock" pose="point"/><Jar x={710} y={1080} s={1.15} empty tilt={14}/><Bubble x={760} y={770} text="钱呢？" f={f-5} color={C.gold}/><g transform={`rotate(-8 250 1420)`}><rect x="60" y="1370" width="445" height="80" rx="9" fill={C.red}/>{txt(283,1425,'熊二：怀疑熊生',39,C.paper)}</g></g>;
 if(id==='reveal')return <g><circle cx="750" cy="920" r="300" fill={C.gold}/><g transform={`translate(640 ${680+60*(1-pop)}) rotate(7)`}>{txt(80,300,'2',380,C.ink)}</g><Book x={640} y={1100} s={1.05} f={f}/><PosWorker x={90} y={670} s={1.88} f={f}/><Bubble x={745} y={630} text="是保险！" f={f-12}/></g>;
 if(id==='two')return <g><path d="M540 620V1370" stroke={C.cream} opacity=".25" strokeWidth="3" strokeDasharray="12 16"/>{txt(270,680,'单位缴费',49,C.gold)}{txt(810,680,'个人缴费',49,C.mint)}<Factory x={135} y={730} s={1.05}/><PosBear x={700} y={700} s={.7} f={f} pose="wave"/><Flow d="M270 1030V1095" f={f}/><Flow d="M810 1030V1095" f={f} color={C.mint}/><Jar x={160} y={1120} s={1.05} label="统筹基金" level={.65}/><Book x={680} y={1110} s={.92} f={f-18}/>{[0,1,2].map(i=><Coin key={i} x={270} y={990+((f*3+i*65)%110)} s={.55}/>)}{txt(540,1510,'缴费分两路，养老一起保',40,C.cream)}</g>;
 if(id==='flow')return <g><Jar x={80} y={830} s={1.65} label="统筹基金" level={.8-p*.25}/><Flow d="M450 1100C550 1100 530 1280 680 1280" f={f} width={29}/><path d="m650 1250 40 30-40 30" stroke={C.gold} strokeWidth="14" fill="none" strokeLinecap="round"/><PosBear x={650} y={790} s={1.18} f={f} kind="elder" mood="happy" pose="hold"/><Bubble x={790} y={740} text="退休的熊大" f={f-6}/>{txt(300,1390,'正在缴费',37,C.mint)}{txt(800,1440,'按月领取',37,C.gold)}<g opacity={ramp(f,25,38)}>{txt(540,680,'把现在的保障，送到老人手里',37,C.cream)}</g></g>;
 if(id==='account')return <g><Jar x={170} y={740} s={1.05} label="统筹"/><Book x={630} y={750} s={.94} f={f}/><Flow d="M285 1050Q285 1170 540 1170" f={f} width={17}/><Flow d="M750 1050Q750 1170 540 1170" f={f} width={17} color={C.mint}/><circle cx="540" cy="1170" r="43" fill={C.paper}/>{txt(540,1190,'+',66,C.ink)}<g transform={`translate(540 1300) scale(${ease(f,17)})`}><rect x="-360" y="-55" width="720" height="130" rx="30" fill={C.gold} stroke={C.ink} strokeWidth="6"/>{txt(0,27,'退休后，按规定一起领',50,C.ink)}</g>{txt(540,1480,'个人账户 ≠ 另一项「个人养老金」制度',28,C.cream)}</g>;
 if(id==='aging'){
 const less=r.enabled?r.frame>=Math.ceil((r.frame-f+duration*.48)/15)*15:f>duration*.43;
 return <g><rect x="70" y="650" width="940" height="340" rx="44" fill={C.cream}/>{txt(540,716,'缴费的一边',38,C.ink)}{[0,1,2,3].map((i)=><g key={i} opacity={less&&i>1?.13:1} transform={`translate(${200+i*190} 750) scale(.43)`}><Worker frame={f+i*5} talk={false}/></g>)}<rect x="70" y="1060" width="940" height="380" rx="44" fill="#e9bb74"/>{txt(540,1126,'领取的一边',38,C.ink)}{[0,1,2,3].slice(0,less?4:2).map(i=><g key={i} transform={`translate(${200+i*190} 1180) scale(.43)`}><Bear kind="elder" frame={f+i*5} mood="neutral"/></g>)}<g transform={`translate(920 1005) scale(${ease(f,Math.floor(duration*.43))})`}><circle r="70" fill={C.red} stroke={C.ink} strokeWidth="6"/>{txt(0,23,'!',80,C.paper)}</g>{txt(540,1515,'人数变化仅为示意，不对应实际人口数据',27,C.cream)}</g>;
 }
 if(id==='fiscal')return <g><Jar x={405} y={930} s={1.5} level={.23+Math.max(0,p-.3)*.8} label="统筹基金"/><g transform={`translate(180 ${770+50*(1-pop)})`}><path d="M-80 0H80V115H-80ZM-95 0 0-60 95 0Z" fill={C.gold} stroke={C.ink} strokeWidth="6"/>{txt(0,65,'财政',37,C.ink)}</g><Flow d="M200 915C200 1080 330 1090 410 1090" f={f} width={26}/><PosWorker x={780} y={1010} s={.65} f={f}/><Bubble x={765} y={745} text="财政补助" f={f-9} color={C.gold}/>{txt(540,1455,'公共财政，托住基本保障',44,C.cream)}<Coin x={220+Math.min(1,(f%45)/45)*160} y={1030} s={.75}/></g>;
 if(id==='machine')return <g><circle cx="550" cy="1020" r="380" fill={C.mint} opacity=".13"/><Factory x={80} y={810} s={1.0}/><g transform="translate(510 855)"><rect x="0" y="0" width="420" height="325" rx="33" fill={C.cream} stroke={C.ink} strokeWidth="8"/><rect x="24" y="32" width="372" height="85" rx="18" fill={C.green}/>{txt(210,88,'自动采蜜机',43,C.cream)}{[0,1].map(i=><g key={i} transform={`translate(${110+i*190} 205) rotate(${f*4*(i?1:-1)})`}><path d="M-18-60H18L24-43 43-24 60-18V18L43 24 24 43 18 60H-18L-24 43-43 24-60 18V-18L-43-24-24-43Z" fill={i?C.gold:C.orange} stroke={C.ink} strokeWidth="5"/><circle r="24" fill={C.paper} stroke={C.ink} strokeWidth="5"/></g>)}</g><rect x="100" y="1240" width="880" height="66" rx="33" fill={C.ink}/>{[0,1,2,3,4].map(i=><g key={i} transform={`translate(${100+((i*190+f*5)%800)} 1140) scale(.4)`}><Jar label="蜜"/></g>)}<PosWorker x={60} y={975} s={.62} f={f} pose="point"/>{['就业更多','工资更高','产出更足'].map((t,i)=><g key={t} transform={`translate(${220+i*320} 1450) scale(${ease(f,8+i*13)})`}><rect x="-142" y="-43" width="284" height="86" rx="43" fill={i===1?C.gold:C.cream}/>{txt(0,14,t,36,C.ink)}</g>)}</g>;
 if(id==='understand')return <g><circle cx="540" cy="1000" r="420" fill={C.gold} opacity=".12"/><PosBear x={70} y={795} s={1.25} f={f} kind="elder" mood="happy" pose="hold"/><PosBear x={590} y={770} s={1.35} f={f} mood="happy" talk pose="wave"/><Flow d="M390 1160Q520 1220 655 1160" f={f} width={15}/><Book x={420} y={1150} s={.65} f={f}/><Bubble x={260} y={710} text="今天有保障" f={f-4}/><Bubble x={795} y={650} text="未来有权益" f={f-20} color={C.gold}/></g>;
 return <g><circle cx="550" cy="1020" r="450" fill={C.gold} opacity=".13"/><Star x={860} y={800} s={.8} f={f}/><PosBear x={80} y={800} s={1.25} f={f} kind="elder" mood="happy" pose="wave"/><PosBear x={560} y={780} s={1.4} f={f} mood="happy" talk pose="hold"/><Jar x={375} y={1070} s={1.2} label="真蜂蜜" level={.8} tilt={Math.sin(f/20)*3}/><Bubble x={700} y={695} text="这罐是真的！" f={f-13} color={C.gold}/>{txt(540,1510,'养老的账，听懂了吗？',45,C.cream)}</g>;
}

function Subtitle({beat,frame}:{beat:any;frame:number}){
 const r=useRhythm();
 const cue=beat.captions?.find((c:any)=>frame>=c.startFrame&&frame<c.endFrame);
 if(!cue)return null;
 const phrase=cue.text.replace(/[，。？！!?,]$/u,'');
 const chunks=phrase.length>17?[phrase.slice(0,Math.ceil(phrase.length/2)),phrase.slice(Math.ceil(phrase.length/2))]:[phrase];
 const f=frame-cue.startFrame;
 const highlights=/(统筹基金|个人账户|两份一起领|采蜜的少了|领蜜的多了|财政|就业|工资|效率|养老权益)/g;
 return <g transform={`translate(540 ${chunks.length>1?1660:1690})`} opacity={ramp(f,0,3)}><rect x="-475" y={chunks.length>1?-62:-60} width="950" height={chunks.length>1?164:110} rx="28" fill="#0d211c" opacity=".94"/>{r.enabled&&<rect x="-450" y="-32" width="5" height="64" rx="2" fill={C.gold}/>} {chunks.map((s,i)=> <text key={i} x="0" y={chunks.length>1?-2+i*70:17} fill={C.paper} fontSize={s.length>15?49:56} fontWeight="900" textAnchor="middle">{r.enabled?s.split(highlights).map((part,k)=><tspan key={k} fill={k%2?C.gold:C.paper}>{part}</tspan>):s}</text>)}</g>;
}
function Shot({beat,musical=false,totalFrames=1800}:{beat:any;musical?:boolean;totalFrames?:number}){
 const actualFrame=useCurrentFrame();
 const f=musical?Math.min(actualFrame,1785-beat.startFrame):actualFrame;
 const global=beat.startFrame+f;
 const r={...rhythmAt(global,musical),speaking:f<Math.ceil(beat.speechSeconds*30)};
 const [a,b,note]=headlines[beat.id];
 const titleScale=1+.025*(1-ease(f))+(musical&&r.strong?.008*r.pulse:0);
 const zoom=1+Math.min(musical?.052:.035,f/beat.durationInFrames*(musical?.052:.035))+(musical?(r.strong?.014:.007)*r.pulse:0);
 const speaker=beat.id==='flow'||beat.id==='fiscal'?'旁白':['hook','accuse','aging','understand','end'].includes(beat.id)?'熊二':'光头强';
 const accent=['hook','accuse','aging'].includes(beat.id)?C.gold:C.mint;
 return <RhythmContext.Provider value={r}><AbsoluteFill style={{backgroundColor:C.dark,fontFamily:'Microsoft YaHei, sans-serif'}}><svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{position:'absolute'}}>
   <Forest f={global} night={beat.id==='end'||beat.id==='understand'}/>
   <rect x="0" y="0" width="1080" height="600" fill={C.dark} opacity=".8"/>
   <g opacity=".65">{txt(58,100,musical?'狗熊岭 · 森林小剧场':'狗熊岭经济课',27,C.cream,'start',600)}{txt(1020,100,'养老保障 / 01',24,C.cream,'end',500)}</g>
   <g transform={`translate(540 300) scale(${titleScale}) translate(-540 -300)`}><g style={musical?{fontFamily:'KaiTi, Microsoft YaHei, serif'}:{}}>{txt(540,265,a,musical?98:a.length>7?74:86,C.cream)}</g><g transform={`translate(0 ${musical?18*(1-ease(f,5)):0})`} opacity={musical?ramp(f,3,7):1}>{txt(540,380,b,b.length>7?78:96,accent)}</g></g>
   <g opacity={ramp(f,5,15)}>{txt(540,460,note,note.length>24?25:29,C.cream,'middle',500)}</g>
   <g transform={`translate(540 ${1070+(musical?14*(1-ease(f)):0)}) scale(${zoom}) translate(-540 -1070)`}><Scene id={beat.id} f={f} duration={beat.durationInFrames}/></g>
   {musical&&<Ornament frame={global}/>}
   <path d="M0 1580Q210 1530 380 1580T740 1580T1080 1560V1920H0Z" fill={C.dark} opacity=".9"/>
   <g transform="translate(70 1580)"><rect width={speaker==='光头强'?150:112} height="51" rx="25" fill={speaker==='熊二'?C.gold:C.mint}/>{txt(speaker==='光头强'?75:56,35,speaker,29,C.ink)}</g>
   <Subtitle beat={beat} frame={global}/>
   {txt(540,1840,'故事演绎 · 企业职工基本养老保险简化示意',22,C.cream,'middle',400)}
   <rect x="60" y="1880" width="960" height="5" rx="2" fill="#527361"/><rect x="60" y="1880" width={960*(beat.startFrame+actualFrame+1)/totalFrames} height="5" rx="2" fill={C.gold}/>
   {f<5&&<rect width="1080" height="1920" fill={C.paper} opacity={(1-f/5)*(musical?.08:.17)}/>}
 </svg></AbsoluteFill></RhythmContext.Provider>;
}
export const PensionReboot:React.FC=()=> <AbsoluteFill>{timing.beats.map(beat=><Sequence key={beat.id} from={beat.startFrame} durationInFrames={beat.durationInFrames}><Shot beat={beat}/></Sequence>)}</AbsoluteFill>;
export const PensionClassical:React.FC=()=> <AbsoluteFill>{classicalTiming.beats.map(beat=><Sequence key={beat.id} from={beat.startFrame} durationInFrames={beat.durationInFrames}><Shot beat={beat} musical totalFrames={classicalTiming.durationInFrames}/></Sequence>)}</AbsoluteFill>;
