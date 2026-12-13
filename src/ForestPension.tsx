import React from 'react';
import {Series} from 'remotion';
import storyboard from '../storyboards/forest-pension.json';
import {ForestShot} from './kit/forest/ForestShot';

export const ForestPension: React.FC = () => {
  const beats = storyboard.beats.map((beat, index) => ({
    ...beat,
    index,
    total: storyboard.beats.length,
  }));

  return (
    <Series>
      {beats.map((beat) => (
        <Series.Sequence key={beat.id} durationInFrames={beat.durationInFrames}>
          <ForestShot beat={beat} />
        </Series.Sequence>
      ))}
    </Series>
  );
};
