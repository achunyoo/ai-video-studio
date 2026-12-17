// Composition 注册表：StudioFilm 是正式出片入口（1080×1920/30fps，实际帧数由项目数据决定）；
// StudioGallery/CapabilityLab/CapabilityBench3D 是 catalog/gallery/capabilities/benchmark 用的展示与基准。
// 这里的 durationInFrames 是默认值，渲染时由 CLI 传入的项目时间线覆盖。
import React from 'react';
import {Composition} from 'remotion';
import {StudioFilm} from './studio/StudioFilm';
import {StudioGallery} from './studio/ui/StudioGallery';
import {CapabilityLab,CapabilityBench3D} from './studio/capabilities/CapabilityLab';
export const RemotionRoot:React.FC=()=> <>
 <Composition id="StudioFilm" component={StudioFilm} durationInFrames={450} fps={30} width={1080} height={1920} defaultProps={{id:'studio-starter',title:'Video Studio',scenes:[],audio:false}}/>
 <Composition id="StudioGallery" component={StudioGallery} durationInFrames={180} fps={30} width={1080} height={1920}/>
 <Composition id="CapabilityLab" component={CapabilityLab} durationInFrames={720} fps={30} width={1920} height={1080}/>
 <Composition id="CapabilityBench3D" component={CapabilityBench3D} durationInFrames={60} fps={30} width={1920} height={1080}/>
</>;

