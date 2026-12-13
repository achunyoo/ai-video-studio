import type {CSSProperties} from 'react';
import {Easing, interpolate, spring} from 'remotion';
import {FPS, s, tokens} from './theme';

const clamp = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

export const ramp = (frame: number, start: number, duration: number): number =>
  interpolate(frame, [start, start + duration], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });

export const linear = (frame: number, start: number, end: number): number =>
  interpolate(frame, [start, end], [0, 1], clamp);

export const pop = (frame: number, delay = 0, overshoot = 1.16): number => {
  const base = spring({frame: frame - delay, fps: FPS, config: tokens.spring});
  return base + Math.sin(Math.min(1, base) * Math.PI) * (overshoot - 1) * (1 - base);
};

export const slide = (
  frame: number,
  delay: number,
  distance = 80,
  direction: 'left' | 'right' | 'up' | 'down' = 'up'
): CSSProperties => {
  const p = pop(frame, delay);
  const x =
    direction === 'left' ? -(1 - p) * distance : direction === 'right' ? (1 - p) * distance : 0;
  const y =
    direction === 'up' ? (1 - p) * distance : direction === 'down' ? -(1 - p) * distance : 0;
  return {opacity: Math.min(1, p * 1.25), transform: `translate(${x}px, ${y}px)`};
};

export const clipReveal = (p: number, direction: 'left' | 'right' | 'top' = 'left'): CSSProperties => {
  const value = 100 - p * 100;
  if (direction === 'top') return {clipPath: `inset(${value}% 0 0 0)`};
  return {
    clipPath: direction === 'left' ? `inset(0 ${value}% 0 0)` : `inset(0 0 0 ${value}%)`,
  };
};

export const camera = (
  frame: number,
  total: number,
  from = 1,
  to = 1.05,
  origin = '50% 48%'
): CSSProperties => ({
  transform: `scale(${interpolate(frame, [0, total], [from, to], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  })})`,
  transformOrigin: origin,
});

export const pan = (frame: number, total: number, from: number, to: number): CSSProperties => ({
  transform: `translateX(${interpolate(frame, [0, total], [from, to], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  })}px)`,
});

export const shake = (frame: number, amp = 6, start = 0, end = 30): CSSProperties => {
  const p = ramp(frame, start, 8) * (1 - ramp(frame, end - 8, 8));
  const dx = Math.sin(frame * 2.7) * amp * p;
  const dy = Math.cos(frame * 3.1) * amp * 0.6 * p;
  return {transform: `translate(${dx}px, ${dy}px)`};
};

export const breathe = (frame: number, period = s(2.6), amp = 1.4): CSSProperties => ({
  transform: `translateY(${Math.sin((frame / period) * Math.PI * 2) * amp}px)`,
});

export const strokeDraw = (frame: number, start: number, duration: number, length: number): CSSProperties => {
  const drawn = interpolate(frame, [start, start + duration], [0, length], clamp);
  return {strokeDasharray: length, strokeDashoffset: length - drawn};
};

export const stamp = (frame: number, delay = 0): CSSProperties => {
  const p = pop(frame, delay, 1.34);
  const rotate = interpolate(frame, [delay, delay + s(0.28)], [-11, 0], clamp);
  return {opacity: Math.min(1, p * 1.35), transform: `scale(${p}) rotate(${rotate}deg)`};
};

export const dim = (active: boolean): CSSProperties =>
  active ? {filter: 'none'} : {filter: 'brightness(0.62) saturate(0.7)'};
