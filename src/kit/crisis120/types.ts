export type PlateKey =
  | 'city'
  | 'bank'
  | 'desk'
  | 'window'
  | 'street'
  | 'paper'
  | 'graphite'
  | 'room'
  | 'trading'
  | 'machine'
  | 'archive'
  | 'night'
  | 'door'
  | 'queue'
  | 'shutter'
  | 'factory'
  | 'notebook';

export type CaptionSpec = {
  text: string;
  x?: number;
  y?: number;
  size?: number;
  width?: number;
  align?: 'left' | 'center' | 'right';
  color?: string;
  accent?: string;
  mode?: 'reveal' | 'stamp' | 'rise' | 'type';
  weight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  delay?: number;
};

export type FigureSpec = {
  id: string;
  pose?: 'stand' | 'sit' | 'type' | 'point' | 'crossed' | 'walk' | 'lean' | 'hold';
  x: number;
  y: number;
  height?: number;
  flip?: boolean;
  label?: boolean;
  active?: boolean;
  delay?: number;
  shadow?: boolean;
};

export type OverlaySpec =
  | {k: 'chart'; points: number[]; x: number; y: number; w: number; h: number; color?: string; marker?: boolean; fill?: boolean; showDots?: boolean; yTicks?: number[]; xTicks?: string[]}
  | {k: 'bars'; values: number[]; labels: string[]; x: number; y: number; w: number; h: number; highlight?: number}
  | {k: 'network'; cx: number; cy: number; color?: string}
  | {k: 'section'; x: number; y: number; color?: string}
  | {k: 'spiral'; cx: number; cy: number; r: number; color?: string}
  | {k: 'ledger'; x: number; y: number; w: number; h: number; rows: {left: string; right: string; strike?: boolean}[]}
  | {k: 'chain'; y: number; color?: string}
  | {k: 'stairs'; x: number; y: number}
  | {k: 'tower'; x: number; y: number}
  | {k: 'peel'; x: number; y: number}
  | {k: 'phone'; x: number; y: number; scale?: number}
  | {k: 'cash'; x: number; y: number}
  | {k: 'ghost'}
  | {k: 'signals'; x: number; y: number}
  | {k: 'write'; x: number; y: number}
  | {k: 'loop'; cx: number; cy: number; r: number; labels: string[]}
  | {k: 'bigNum'; value: string; x: number; y: number; size?: number; color?: string; suffix?: string}
  | {k: 'chip'; text: string; x: number; y: number; accent?: string; filled?: boolean; size?: number; rotate?: number}
  | {k: 'sticker'; text: string; x: number; y: number; size?: number; accent?: string; rotate?: number}
  | {k: 'rule'; x: number; y: number; w: number; color?: string}
  | {k: 'pen'; x: number; y: number};

export type SceneSpec = {
  plate: PlateKey;
  plateProps?: {dim?: boolean; danger?: boolean; grid?: 'chart' | 'none'; tint?: string; night?: boolean};
  scale?: number;
  origin?: string;
  front?: 'counter' | 'table';
  frontProps?: {night?: boolean; showProps?: boolean; accent?: string; chairs?: number[]};
  figures?: FigureSpec[];
  overlays?: (OverlaySpec & {delay?: number})[];
  captions?: CaptionSpec[];
  darken?: number;
  stage?: {accent?: string; origin?: string; from?: number; to?: number};
};

export type BeatSpec = SceneSpec & {
  cuts?: {frames: number; spec: SceneSpec}[];
};
