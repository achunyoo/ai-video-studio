import React from 'react';
import {byId} from './theme';
import {pop, breathe} from './motion';

type Pose = 'stand' | 'sit' | 'type' | 'point' | 'crossed' | 'walk' | 'lean' | 'hold';

const INK = '#14181F';

const Hair: React.FC<{type: string}> = ({type}) => {
  switch (type) {
    case 'bald':
      return <path d="M96 54 Q120 40 144 54" stroke="#F1EDE2" strokeWidth={6} fill="none" opacity={0.22} />;
    case 'bun':
      return (
        <g>
          <path d="M82 66 Q86 30 120 30 Q154 30 158 66 Q138 50 120 50 Q102 50 82 66 Z" fill={INK} />
          <circle cx={158} cy={40} r={15} fill={INK} />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M80 64 Q84 28 120 28 Q156 28 160 64 Z" fill={INK} />
          <rect x={74} y={60} width={94} height={11} rx={5} fill={INK} />
        </g>
      );
    case 'bob':
      return (
        <path
          d="M80 62 Q80 28 120 28 Q160 28 160 62 L168 140 Q152 152 148 120 L148 64 Q120 50 92 64 L92 120 Q88 152 72 140 Z"
          fill={INK}
          fillRule="evenodd"
        />
      );
    case 'long':
      return (
        <path
          d="M78 62 Q78 26 120 26 Q162 26 162 62 L172 196 Q154 208 150 168 L150 64 Q120 50 90 64 L90 168 Q86 208 68 196 Z"
          fill={INK}
          fillRule="evenodd"
        />
      );
    case 'side':
      return (
        <g>
          <path d="M82 66 Q86 28 120 28 Q154 28 158 66 Q150 48 128 44 Q110 48 82 66 Z" fill={INK} />
          <path d="M120 30 Q130 44 140 52 L134 56 Q126 44 118 32 Z" fill="#F1EDE2" opacity={0.18} />
        </g>
      );
    default:
      return (
        <path d="M82 66 Q86 30 120 30 Q154 30 158 66 Q138 50 120 50 Q102 50 82 66 Z" fill={INK} />
      );
  }
};

const Arms: React.FC<{pose: Pose; coat: string}> = ({pose, coat}) => {
  const style = {filter: 'brightness(0.84)', stroke: coat, strokeWidth: 21, strokeLinecap: 'round' as const, fill: 'none'};
  const hand = (x: number, y: number) => (
    <circle cx={x} cy={y} r={11} fill={coat} stroke={INK} strokeWidth={3} style={{filter: 'brightness(0.84)'}} />
  );
  switch (pose) {
    case 'crossed':
      return (
        <g>
          <path d="M86 160 Q82 205 104 228" {...style} />
          <path d="M154 160 Q158 205 136 228" {...style} />
          <path d="M104 228 Q120 244 152 226" {...style} strokeWidth={19} />
          {hand(104, 230)}
        </g>
      );
    case 'point':
      return (
        <g>
          <path d="M86 160 Q78 210 90 258" {...style} />
          <path d="M154 160 Q196 186 216 150" {...style} />
          {hand(218, 148)}
        </g>
      );
    case 'type':
      return (
        <g>
          <path d="M86 160 Q78 204 92 238" {...style} />
          <path d="M154 160 Q176 194 200 216" {...style} />
          {hand(202, 218)}
        </g>
      );
    case 'hold':
      return (
        <g>
          <path d="M86 158 Q76 208 88 254" {...style} />
          <path d="M154 158 Q160 200 146 228 L128 238" {...style} />
          {hand(126, 240)}
        </g>
      );
    case 'lean':
      return (
        <g>
          <path d="M86 158 Q74 206 80 262" {...style} />
          <path d="M154 158 Q188 194 198 224" {...style} />
          {hand(200, 226)}
        </g>
      );
    default:
      return (
        <g>
          <path d="M86 158 Q74 212 80 264" {...style} />
          <path d="M154 158 Q166 212 160 264" {...style} />
          {hand(80, 266)}
          {hand(160, 266)}
        </g>
      );
  }
};

export const Figure: React.FC<{
  id: string;
  pose?: Pose;
  height?: number;
  frame: number;
  delay?: number;
  active?: boolean;
  flip?: boolean;
  label?: boolean;
  shadow?: boolean;
}> = ({id, pose = 'stand', height = 420, frame, delay = 0, active = true, flip = false, label = false, shadow = true}) => {
  const member = byId(id);
  const coat = (member as any).coat ?? '#3A414B';
  const hairType = (member as any).hair ?? 'short';
  const p = pop(frame, delay);
  const idle = breathe(frame - delay, 170, 1.1);
  const standing = pose !== 'sit' && pose !== 'type';
  const width = height * 0.5;

  return (
    <div
      style={{
        width,
        opacity: Math.min(1, p * 1.3) * (active ? 1 : 0.82),
        transform: `translateY(${(1 - p) * 40}px) scale(${flip ? -1 : 1}, 1)`,
        filter: active ? 'none' : 'brightness(0.7) saturate(0.75)',
      }}
    >
      <div style={{...idle, position: 'relative'}}>
        <svg viewBox="0 0 240 500" width={width} height={height} style={{overflow: 'visible'}}>
          {shadow ? <ellipse cx={120} cy={484} rx={70} ry={12} fill="rgba(20,24,31,0.18)" /> : null}

          {standing ? (
            <g>
              <path d="M92 330 L84 466 Q84 472 94 472 L110 472 L112 330 Z" fill={coat} stroke={INK} strokeWidth={3} style={{filter: 'brightness(0.75)'}} />
              <path d="M128 330 L126 472 L142 472 Q152 472 152 466 L144 330 Z" fill={coat} stroke={INK} strokeWidth={3} style={{filter: 'brightness(0.75)'}} />
              <path d="M82 466 L112 466 L112 478 L78 478 Z" fill={INK} opacity={0.9} />
              <path d="M126 466 L158 466 L158 478 L126 478 Z" fill={INK} opacity={0.9} />
            </g>
          ) : null}

          <path
            d={
              standing
                ? 'M74 146 Q74 118 104 114 L136 114 Q166 118 166 146 L170 300 Q170 330 158 334 L82 334 Q70 330 70 300 Z'
                : 'M74 146 Q74 118 104 114 L136 114 Q166 118 166 146 L170 290 L70 290 Z'
            }
            fill={coat}
            stroke={INK}
            strokeWidth={3}
          />
          <path d="M104 114 Q120 148 136 114" stroke={INK} strokeWidth={3} fill="none" opacity={0.55} />
          <path d="M120 118 V290" stroke="rgba(0,0,0,0.16)" strokeWidth={2} />
          <path d="M148 140 Q163 198 160 290" stroke="#F1EDE2" strokeWidth={3} opacity={0.22} fill="none" />

          <Arms pose={pose} coat={coat} />

          <rect x={110} y={90} width={20} height={28} fill={coat} stroke={INK} strokeWidth={3} />
          <circle cx={120} cy={76} r={36} fill={coat} stroke={INK} strokeWidth={3} />
          <Hair type={hairType} />

          {id === 'lin' ? (
            <g>
              <rect x={36} y={280} width={36} height={48} rx={3} fill="#F3EEE0" stroke={INK} strokeWidth={3} transform="rotate(-8 54 304)" />
              <path d="M40 292 h28 M40 304 h24 M40 316 h26" stroke="#8A8272" strokeWidth={2.5} transform="rotate(-8 54 304)" />
            </g>
          ) : null}
          {id === 'wang' ? (
            <rect x={126} y={212} width={24} height={40} rx={4} fill="#1B2230" stroke={INK} strokeWidth={3} />
          ) : null}
          {id === 'chen' ? (
            <g>
              <path d="M132 148 L150 168 L132 194 L114 168 Z" fill="#F3EEE0" />
              <path d="M132 158 L141 168 L132 178 L123 168 Z" fill="#C0392B" />
            </g>
          ) : null}
          {id === 'may' ? (
            <rect x={136} y={230} width={30} height={40} rx={3} fill="#1B2230" stroke="#F1EDE2" strokeWidth={2} opacity={0.9} />
          ) : null}
          {id === 'guard' ? (
            <rect x={34} y={250} width={38} height={54} rx={4} fill="#E8DEC4" stroke={INK} strokeWidth={3} transform="rotate(6 53 277)" />
          ) : null}
          {id === 'qin' ? (
            <path d="M96 116 Q120 146 144 116 L144 132 Q120 158 96 132 Z" fill="#8E6B3C" opacity={0.85} />
          ) : null}
          {id === 'zhou' ? (
            <path d="M96 116 Q120 150 144 116" stroke="#F1EDE2" strokeWidth={4} opacity={0.3} fill="none" />
          ) : null}
        </svg>
      </div>

      {label ? (
        <div style={{marginTop: 4, textAlign: 'center', fontSize: 20, letterSpacing: 2, color: 'rgba(20,24,31,0.6)'}}>
          {member.name}
        </div>
      ) : null}
    </div>
  );
};
