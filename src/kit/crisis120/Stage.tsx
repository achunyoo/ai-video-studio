import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {actAccent, tokens} from './theme';
import {camera, ramp} from './motion';
import {Subtitle} from './Subtitle';

const grainSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.86' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='260' height='260' filter='url(%23n)' opacity='0.42'/></svg>`;
const grainUrl = `url("data:image/svg+xml;utf8,${grainSvg.replace(/#/g, '%23')}")`;

export type StageSpec = {
  accent?: string;
  origin?: string;
  from?: number;
  to?: number;
  panX?: [number, number];
  panY?: [number, number];
  progress?: boolean;
  fade?: boolean;
};

export const Stage: React.FC<{
  beat: {index: number; total: number; act: number; durationInFrames: number; narration?: string};
  spec?: StageSpec;
  children: React.ReactNode;
}> = ({beat, spec = {}, children}) => {
  const frame = useCurrentFrame();
  const accent = spec.accent ?? actAccent[beat.act] ?? tokens.accent;
  const total = beat.durationInFrames;

  const panPx = spec.panX
    ? `${spec.panX[0] + (spec.panX[1] - spec.panX[0]) * (frame / total)}px`
    : '0px';
  const panPy = spec.panY
    ? `${spec.panY[0] + (spec.panY[1] - spec.panY[0]) * (frame / total)}px`
    : '0px';
  const fade = spec.fade ? Math.min(1, frame / 10, (total - frame) / 10) : 1;

  return (
      <AbsoluteFill
        style={{
          backgroundColor: tokens.bg,
          color: tokens.ink,
          fontFamily: tokens.font,
          overflow: 'hidden',
          opacity: fade,
        }}
      >
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 90% at 50% 0%, ${tokens.panel} 0%, ${tokens.bg} 58%, #E4DECD 100%)`,
        }}
      />

      <AbsoluteFill style={{transform: `translate(${panPx}, ${panPy})`}}>
        <div style={{position: 'absolute', inset: 0, ...camera(frame, total, spec.from ?? 1, spec.to ?? 1, spec.origin ?? '50% 48%')}}>
          {children}
        </div>
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background: 'radial-gradient(130% 100% at 50% 46%, transparent 52%, rgba(20,24,31,0.16) 100%)',
          pointerEvents: 'none',
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: grainUrl,
          opacity: 0.13,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 62,
          right: 62,
          top: 44,
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 20,
          letterSpacing: 3,
          color: tokens.ink,
          opacity: 0.5 * ramp(frame, 0, 12),
          borderTop: `2px solid ${tokens.ink}`,
          paddingTop: 12,
        }}
      >
        <span style={{marginLeft: 'auto', fontVariantNumeric: 'tabular-nums'}}>
          {String(beat.index + 1).padStart(2, '0')} / {String(beat.total).padStart(2, '0')}
        </span>
      </div>

      {beat.narration ? <Subtitle text={beat.narration} durationInFrames={total} /> : null}

      <div
        style={{
          position: 'absolute',
          left: 62,
          right: 62,
          bottom: 34,
          height: 5,
          backgroundColor: 'rgba(20,24,31,0.14)',
        }}
      >
        <div
          style={{
            width: `${Math.min(100, (frame / total) * 100)}%`,
            height: '100%',
            backgroundColor: accent,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
