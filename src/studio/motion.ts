export type Key={at:number;value:number;ease?:'linear'|'smooth'|'out'};
export type Track=Key[];
export function sample(track:Track|undefined,time:number,fallback:number){if(!track?.length)return fallback;if(time<=track[0].at)return track[0].value;for(let i=1;i<track.length;i++){if(time<=track[i].at){const a=track[i-1],b=track[i];let t=(time-a.at)/(b.at-a.at);if(b.ease==='smooth')t=t*t*(3-2*t);if(b.ease==='out')t=1-(1-t)**3;return a.value+(b.value-a.value)*t;}}return track[track.length-1].value;}

