import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Caption} from '../crisis120/Overlays';
import {Subtitle} from '../crisis120/Subtitle';
import type {BeatSpec} from '../crisis120/types';
import {DataCity3D} from './DataCity3D';
import {ThreeStage} from './ThreeStage';

const BARS = [0.4, 0.72, 0.55, 0.9, 0.63, 0.82, 0.48, 0.76, 0.58, 0.95, 0.68, 0.5];
const PALETTE = {
  primary: '#4F9DFF',
  accent: '#F2C14E',
  grid: '#24405F',
};

export const ThreeShot: React.FC<{beat: any; spec: BeatSpec}> = ({beat, spec}) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{backgroundColor: '#07101F'}}>
      <ThreeStage preset="noir">
        <DataCity3D
          bars={BARS}
          palette={PALETTE}
          duration={beat.durationInFrames}
        />
      </ThreeStage>

      {(spec.captions ?? []).map((caption, index) => (
        <Caption
          key={`c${index}`}
          text={caption.text}
          frame={frame}
          delay={caption.delay ?? 10 + index * 10}
          x={caption.x}
          y={caption.y}
          size={caption.size}
          width={caption.width}
          align={caption.align}
          color={caption.color ?? '#F5F7FA'}
          accent={caption.accent}
          mode={caption.mode}
          weight={caption.weight}
          lineHeight={caption.lineHeight}
          letterSpacing={caption.letterSpacing}
        />
      ))}

      {beat.narration ? (
        <Subtitle text={beat.narration} durationInFrames={beat.durationInFrames} />
      ) : null}
    </AbsoluteFill>
  );
};
