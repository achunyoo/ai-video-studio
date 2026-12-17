// 画面侧轨道采样：Track 是 [[at,value,ease]] 关键帧数组，sample 按时间插值出 x/y/scale/rotation/opacity 的值。
// ease 写在目标关键帧上（smooth 用 smoothstep、out 用 ease-out 立方）；与 core/motion.mjs 的拍/帧换算分工不同，
// 这里只做插值，不做 BPM 栅格对齐。
export type Key={at:number;value:number;ease?:'linear'|'smooth'|'out'};
export type Track=Key[];
export function sample(track:Track|undefined,time:number,fallback:number){if(!track?.length)return fallback;if(time<=track[0].at)return track[0].value;for(let i=1;i<track.length;i++){if(time<=track[i].at){const a=track[i-1],b=track[i];let t=(time-a.at)/(b.at-a.at);if(b.ease==='smooth')t=t*t*(3-2*t);if(b.ease==='out')t=1-(1-t)**3;return a.value+(b.value-a.value)*t;}}return track[track.length-1].value;}

