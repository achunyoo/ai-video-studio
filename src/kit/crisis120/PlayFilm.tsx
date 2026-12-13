import React from 'react';
import {Series} from 'remotion';
import {ThreeShot} from '../three/ThreeShot';
import {Shot} from './Shot';
import type {BeatSpec} from './types';

type Beat = {
  id: string;
  durationInFrames: number;
  narration?: string;
  act?: number;
  visual?: string;
};

type Storyboard = {
  beats: Beat[];
};

const fallback = (narration: string): BeatSpec => ({
  plate: 'paper',
  captions: narration
    ? [{text: narration, x: 180, y: 420, size: 54, width: 1200, mode: 'reveal'}]
    : [],
});

export const PlayFilm: React.FC<{
  storyboard: Storyboard;
  specs?: Record<string, BeatSpec>;
}> = ({storyboard, specs = {}}) => {
  const beats = storyboard.beats.map((beat, index) => ({
    ...beat,
    index,
    total: storyboard.beats.length,
  }));

  return (
    <Series>
      {beats.map((beat) => {
        const spec = specs[beat.id] ?? fallback(beat.visual === 'three' ? '' : beat.narration ?? '');
        return (
          <Series.Sequence key={beat.id} durationInFrames={beat.durationInFrames}>
            {beat.visual === 'three' ? (
              <ThreeShot beat={beat} spec={spec} />
            ) : (
              <Shot beat={beat} spec={spec} />
            )}
          </Series.Sequence>
        );
      })}
    </Series>
  );
};
