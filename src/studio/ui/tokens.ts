// 共享设计 token：调色板、字号阶梯与画布尺寸，供 Gallery/CapabilityLab 等展示组件统一视觉风格。
export const palette={ink:'#172f29',forest:'#204c3c',forestDeep:'#102c26',leaf:'#326951',mint:'#b8d4a4',cream:'#fff0cb',gold:'#ffbd45',orange:'#ed6b36',red:'#e65543',paper:'#fff8e6',blue:'#75b7b2'} as const;
export const typeScale={hero:76,title:62,section:48,body:38,caption:34,label:26} as const;
export const canvas={portrait:{width:1080,height:1920},landscape:{width:1920,height:1080},square:{width:1080,height:1080}} as const;
