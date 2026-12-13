import React from 'react';
import {useCurrentFrame} from 'remotion';
import {tokens} from './theme';

const cuesOf = (text: string): string[] => {
  const parts = text
    .split(/(?<=[。！？；])/)
    .map((item) => item.trim())
    .filter(Boolean);
  const cues: string[] = [];
  for (const part of parts.length ? parts : [text]) {
    if (part.length <= 18) {
      cues.push(part);
      continue;
    }
    const bits = part.split(/(?<=[，、：])/).map((item) => item.trim()).filter(Boolean);
    let buf = '';
    for (const bit of bits) {
      if (buf && (buf + bit).length > 18) {
        cues.push(buf);
        buf = bit;
      } else {
        buf += bit;
      }
    }
    if (buf) cues.push(buf);
  }
  return cues.length ? cues : [text];
};

export const Subtitle: React.FC<{text: string; durationInFrames: number}> = ({text, durationInFrames}) => {
  const frame = useCurrentFrame();
  const cues = cuesOf(text);
  const weights = cues.map((cue) => Math.max(1, cue.replace(/\s/g, '').length));
  const sum = weights.reduce((total, weight) => total + weight, 0);
  let acc = 0;
  let cue = cues[0];
  let start = 0;
  let length = durationInFrames;
  for (let i = 0; i < cues.length; i++) {
    const frames = i === cues.length - 1 ? Math.max(1, durationInFrames - acc) : Math.max(1, Math.round((durationInFrames * weights[i]) / sum));
    if (frame < acc + frames || i === cues.length - 1) {
      cue = cues[i];
      start = acc;
      length = frames;
      break;
    }
    acc += frames;
  }
  const local = frame - start;
  const fadeIn = Math.min(1, local / 5);
  const fadeOut = local > length - 6 ? Math.max(0, (length - local) / 6) : 1;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 58,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        opacity: fadeIn * fadeOut,
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          padding: '8px 28px 10px',
          backgroundColor: 'rgba(241,237,226,0.94)',
          color: tokens.ink,
          fontFamily: tokens.font,
          fontSize: 34,
          lineHeight: 1.35,
          letterSpacing: 1.2,
          textAlign: 'center',
          boxShadow: '0 10px 28px rgba(20,24,31,0.12)',
        }}
      >
        {cue}
      </div>
    </div>
  );
};
