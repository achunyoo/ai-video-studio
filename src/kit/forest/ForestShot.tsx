import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Caption} from '../crisis120/Overlays';
import {Stage} from '../crisis120/Stage';
import {AdScene} from './AdScenes';
import {forestSpecs} from './specs';

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

export type CastKey = 'elder' | 'cub' | 'worker' | 'boss' | 'leave-a' | 'leave-b' | 'child';

export type CastSpec = {
  id: CastKey;
  x: number;
  y: number;
  h: number;
  enter?: 'left' | 'right' | 'up';
  exit?: 'left' | 'right';
};

export type ForestSpec = {
  bg: string;
  cast?: CastSpec[];
  caption: {text: string; x: number; y: number; size: number; width: number};
  stage?: {from?: number; to?: number; panX?: [number, number]; panY?: [number, number]; fade?: boolean};
};

const Character: React.FC<{person: CastSpec; frame: number; total: number; variant: number}> = ({person, frame, total, variant}) => {
  const appear = interpolate(frame, [0, Math.max(1, total * 0.12)], [0, 1], clamp);
  const enterX = person.enter === 'left' ? -220 : person.enter === 'right' ? 220 : 0;
  const enterY = person.enter === 'up' ? 130 : 0;
  const leave = person.exit
    ? interpolate(frame, [total * 0.5, total * 0.88], [0, person.exit === 'right' ? 420 : -420], clamp)
    : 0;
  const bob = Math.sin((frame / Math.max(1, total)) * Math.PI * (2 + (variant % 3)) + variant) * (4 + variant % 3);
  const scale = 1 + Math.sin((frame / Math.max(1, total)) * Math.PI * 2 + variant) * 0.008;
  return (
    <Img
      src={staticFile(`forest-pension/cast/${person.id}.png`)}
      style={{
        position: 'absolute',
        left: person.x,
        top: person.y,
        height: person.h,
        width: 'auto',
        transform: `translate(${enterX * (1 - appear) + leave}px, ${enterY * (1 - appear) + bob}px) scale(${scale})`,
        transformOrigin: '50% 90%',
        opacity: appear,
        filter: 'drop-shadow(0 18px 16px rgba(24,32,22,0.32))',
      }}
    />
  );
};

export const ForestShot: React.FC<{beat: any}> = ({beat}) => {
  const frame = useCurrentFrame();
  const total = beat.durationInFrames;
  const spec: ForestSpec = forestSpecs[beat.id] ?? forestSpecs.hook;
  const variant = Math.max(0, beat.index ?? 0);

  return (
    <Stage beat={beat} spec={spec.stage}>
      <AbsoluteFill style={{backgroundColor: '#F1EDE2'}}>
        <AdScene id={beat.id} act={beat.act ?? 1} frame={frame} total={total} />

        {(spec.cast ?? []).map((person) => (
          <Character key={person.id} person={person} frame={frame} total={total} variant={variant} />
        ))}

        <Caption
          text={spec.caption.text}
          frame={frame}
          delay={4}
          x={spec.caption.x}
          y={spec.caption.y}
          size={spec.caption.size}
          width={spec.caption.width}
          color="#20241F"
          accent="#F6C45E"
          mode="rise"
        />
      </AbsoluteFill>
    </Stage>
  );
};
