import React from 'react';
import {interpolate} from 'remotion';
import {tokens} from './theme';
import {clipReveal, pop, ramp, shake, slide, stamp, strokeDraw} from './motion';

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

export const Caption: React.FC<{
  text: string;
  frame: number;
  delay?: number;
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
  opacity?: number;
}> = ({
  text,
  frame,
  delay = 0,
  x = 120,
  y = 720,
  size = 104,
  width = 900,
  align = 'left',
  color = tokens.ink,
  accent = tokens.accent,
  mode = 'reveal',
  weight = 800,
  lineHeight = 1.12,
  letterSpacing = 1,
  opacity = 1,
}) => {
  const p = ramp(frame, delay, 22);
  const style: React.CSSProperties = {
    position: 'absolute',
    left: x,
    top: y,
    width,
    fontSize: size,
    fontWeight: weight,
    lineHeight,
    letterSpacing,
    color,
    textAlign: align,
    opacity,
    textShadow: `${Math.round(size * 0.055)}px ${Math.round(size * 0.055)}px 0 ${accent}44`,
  };

  if (mode === 'stamp') return <div style={{...style, ...stamp(frame, delay)}}>{text}</div>;
  if (mode === 'rise') return <div style={{...style, ...slide(frame, delay, 90, 'up')}}>{text}</div>;
  if (mode === 'type') {
    const shown = text.slice(0, Math.max(0, Math.floor((frame - delay) / 1.6)));
    return (
      <div style={style}>
        {shown}
        <span style={{opacity: 0.5}}>{shown.length < text.length ? '▍' : ''}</span>
      </div>
    );
  }
  return <div style={{...style, ...clipReveal(p, 'left')}}>{text}</div>;
};

export const Kicker: React.FC<{
  text: string;
  frame: number;
  delay?: number;
  x?: number;
  y?: number;
  color?: string;
  size?: number;
}> = ({text, frame, delay = 0, x = 120, y = 640, color = tokens.muted, size = 28}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      fontSize: size,
      letterSpacing: 6,
      color,
      ...slide(frame, delay, 30, 'up'),
    }}
  >
    {text}
  </div>
);

export const Rule: React.FC<{frame: number; delay: number; x: number; y: number; w: number; color?: string}> = ({
  frame,
  delay,
  x,
  y,
  w,
  color = tokens.ink,
}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      height: 6,
      width: w * ramp(frame, delay, 24),
      backgroundColor: color,
    }}
  />
);

export const Chip: React.FC<{
  text: string;
  frame: number;
  delay: number;
  x: number;
  y: number;
  accent?: string;
  filled?: boolean;
  size?: number;
  rotate?: number;
}> = ({text, frame, delay, x, y, accent = tokens.accent, filled = false, size = 26, rotate = 0}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      padding: `${size * 0.4}px ${size * 0.8}px`,
      border: `4px solid ${accent}`,
      backgroundColor: filled ? accent : 'rgba(250,247,239,0.9)',
      color: filled ? tokens.panel : accent,
      fontSize: size,
      fontWeight: 700,
      letterSpacing: 2,
      transform: `rotate(${rotate}deg)`,
      opacity: Math.min(1, pop(frame, delay) * 1.2),
    }}
  >
    {text}
  </div>
);

export const BigNum: React.FC<{
  value: string;
  frame: number;
  delay: number;
  x: number;
  y: number;
  size?: number;
  color?: string;
  suffix?: string;
}> = ({value, frame, delay, x, y, size = 320, color = tokens.ink, suffix}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      display: 'flex',
      alignItems: 'baseline',
      gap: 12,
      color,
      fontSize: size,
      fontWeight: 900,
      lineHeight: 0.9,
      fontVariantNumeric: 'tabular-nums',
      ...stamp(frame, delay),
    }}
  >
    {value}
    {suffix ? <span style={{fontSize: size * 0.28, fontWeight: 800}}>{suffix}</span> : null}
  </div>
);

export const LineChart: React.FC<{
  frame: number;
  delay: number;
  points: number[];
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  fill?: boolean;
  marker?: string;
  showDots?: boolean;
  yTicks?: number[];
  xTicks?: string[];
}> = ({frame, delay, points, x, y, w, h, color = tokens.accent, fill = true, marker, showDots = true, yTicks, xTicks}) => {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);
  const xy = points.map((v, i) => [
    x + (w * i) / (points.length - 1),
    y + h - ((v - min) / span) * h * 0.86 - h * 0.07,
  ]);
  const path = xy.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
  const progress = ramp(frame, delay, 44);
  const len = 2600;

  return (
    <g>
      {fill ? (
        <path
          d={`${path} L${x + w} ${y + h} L${x} ${y + h} Z`}
          fill={color}
          opacity={0.12 * progress}
        />
      ) : null}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{...strokeDraw(frame, delay, 44, len)}}
      />
      {showDots
        ? xy.map(([px, py], i) => (
            <circle
              key={i}
              cx={px}
              cy={py}
              r={9}
              fill={tokens.panel}
              stroke={color}
              strokeWidth={5}
              opacity={ramp(frame, delay + 8 + i * 2, 10)}
            />
          ))
        : null}
      {marker ? (
        <g opacity={ramp(frame, delay + 46, 12)}>
          <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r={16} fill={color} />
          <line
            x1={xy[xy.length - 1][0]}
            y1={xy[xy.length - 1][1] + 14}
            x2={xy[xy.length - 1][0]}
            y2={y + h + 34}
            stroke={color}
            strokeWidth={4}
            strokeDasharray="8 10"
          />
        </g>
      ) : null}
      {(yTicks ?? []).map((t) => {
        const ty = y + h - ((t - min) / span) * h * 0.86 - h * 0.07;
        return (
          <g key={t} opacity={ramp(frame, delay + 6, 12)}>
            <line x1={x - 12} y1={ty} x2={x} y2={ty} stroke={tokens.ink} strokeWidth={3} opacity={0.4} />
            <text x={x - 20} y={ty + 9} textAnchor="end" fontSize={24} fill={tokens.ink} opacity={0.6}>
              {t}
            </text>
          </g>
        );
      })}
      {(xTicks ?? []).map((t, i) => {
        const tx = x + (w * i) / Math.max(1, (xTicks?.length ?? 1) - 1);
        return (
          <text key={t} x={tx} y={y + h + 78} textAnchor="middle" fontSize={24} fill={tokens.ink} opacity={0.55 * ramp(frame, delay + 10, 12)}>
            {t}
          </text>
        );
      })}
    </g>
  );
};

export const Bars: React.FC<{
  frame: number;
  delay: number;
  values: number[];
  labels: string[];
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  highlight?: number;
}> = ({frame, delay, values, labels, x, y, w, h, color = tokens.accent, highlight = -1}) => {
  const max = Math.max(...values);
  const slot = w / values.length;
  return (
    <g>
      {values.map((v, i) => {
        const p = ramp(frame, delay + i * 6, 18);
        const bh = (v / max) * h * p;
        const active = i === highlight;
        return (
          <g key={i}>
            <rect
              x={x + i * slot + slot * 0.16}
              y={y + h - bh}
              width={slot * 0.68}
              height={bh}
              fill={active ? tokens.danger : color}
              opacity={active ? 1 : 0.86}
            />
            <text
              x={x + i * slot + slot * 0.5}
              y={y + h + 32}
              textAnchor="middle"
              fontSize={22}
              fill={tokens.ink}
              opacity={0.62}
            >
              {labels[i]}
            </text>
          </g>
        );
      })}
    </g>
  );
};

export const Spiral: React.FC<{frame: number; delay: number; cx: number; cy: number; r: number; color?: string}> = ({
  frame,
  delay,
  cx,
  cy,
  r,
  color = tokens.danger,
}) => {
  const p = ramp(frame, delay, 40);
  const spin = (frame - delay) * 0.9;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r} fill="none" stroke={color} strokeWidth={4} opacity={0.16} />
      <circle r={r * 0.7} fill="none" stroke={color} strokeWidth={3} opacity={0.16} />
      <g transform={`rotate(${spin})`} opacity={p}>
        <path
          d={`M0 ${-r} A ${r} ${r} 0 1 1 ${-r * 0.02} ${r}`}
          fill="none"
          stroke={color}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray="22 20"
        />
        <path d={`M0 ${-r} l-20 -26 l34 14 Z`} fill={color} />
      </g>
      <circle r={26} fill={color} opacity={p} />
      <path d="M-9 -2 L9 -2 L0 12 Z" fill={tokens.panel} opacity={p} />
    </g>
  );
};

export const Network: React.FC<{
  frame: number;
  delay: number;
  cx: number;
  cy: number;
  color?: string;
}> = ({frame, delay, cx, cy, color = tokens.accent}) => {
  const nodes = [
    {x: cx, y: cy, r: 54},
    {x: cx + 520, y: cy - 210, r: 44},
    {x: cx + 560, y: cy + 150, r: 44},
    {x: cx - 470, y: cy + 40, r: 40},
  ];
  return (
    <g>
      {nodes.slice(1).map((n, i) => {
        const p = ramp(frame, delay + i * 14, 22);
        return (
          <g key={i}>
            <line
              x1={nodes[0].x}
              y1={nodes[0].y}
              x2={nodes[0].x + (n.x - nodes[0].x) * p}
              y2={nodes[0].y + (n.y - nodes[0].y) * p}
              stroke={color}
              strokeWidth={5}
              strokeDasharray="10 10"
              opacity={0.8}
            />
            <circle cx={n.x} cy={n.y} r={n.r} fill={tokens.panel} stroke={color} strokeWidth={6} opacity={Math.min(1, p * 1.4)} />
            <rect x={n.x - 26} y={n.y - 10} width={52} height={20} fill={color} opacity={0.35 * p} />
          </g>
        );
      })}
      <circle cx={nodes[0].x} cy={nodes[0].y} r={nodes[0].r} fill={color} />
      <rect x={nodes[0].x - 30} y={nodes[0].y - 8} width={60} height={16} fill={tokens.panel} opacity={0.7} />
    </g>
  );
};

export const Section: React.FC<{
  frame: number;
  delay: number;
  x: number;
  y: number;
  color?: string;
}> = ({frame, delay, x, y, color = tokens.accent}) => {
  const layers = [
    {w: 600, label: '房贷', mult: '1×', fill: '#EFE7D3'},
    {w: 540, label: '证券', mult: '10×', fill: '#DDD2B8'},
    {w: 470, label: '再抵押', mult: '30×', fill: color},
  ];
  const depth = 118;
  const skew = 150;
  const gap = 196;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g opacity={ramp(frame, delay, 20)}>
        <path d={`M-118 20 V${gap * 2 + 90}`} stroke={tokens.ink} strokeWidth={4} opacity={0.4} />
        <path d={`M-118 ${gap * 2 + 90} l-10 -18 M-118 ${gap * 2 + 90} l10 -18`} stroke={tokens.ink} strokeWidth={4} opacity={0.4} />
        <text transform={`translate(-140 ${(gap * 2) / 2 + 40}) rotate(-90)`} fontSize={24} fill={tokens.muted} letterSpacing={4}>
          层层抵押
        </text>
      </g>

      {layers.map((l, i) => {
        const p = ramp(frame, delay + i * 18, 20);
        const top = i * gap;
        const dy = (1 - p) * 40;
        return (
          <g key={i} opacity={p} transform={`translate(0 ${dy})`}>
            <path
              d={`M0 ${top} L${l.w} ${top} L${l.w - skew} ${top + depth} L${-skew} ${top + depth} Z`}
              fill={l.fill}
              stroke={tokens.ink}
              strokeWidth={5}
            />
            <path
              d={`M${-skew} ${top + depth} L${l.w - skew} ${top + depth} L${l.w - skew} ${top + depth + 44} L${-skew} ${top + depth + 44} Z`}
              fill={i === 2 ? color : '#C9BCA0'}
              stroke={tokens.ink}
              strokeWidth={5}
            />
            <path
              d={`M${l.w - skew} ${top + depth} L${l.w - skew} ${top + depth + 44} L${l.w} ${top + 44} L${l.w} ${top} Z`}
              fill={i === 2 ? color : '#B8AA8E'}
              stroke={tokens.ink}
              strokeWidth={5}
              opacity={0.85}
            />
            <text x={26} y={top + depth * 0.66} fontSize={40} fontWeight={800} fill={tokens.ink}>
              {l.label}
            </text>
            <text x={l.w - skew + 34} y={top + depth * 0.66} fontSize={34} fontWeight={800} fill={tokens.ink} opacity={0.55}>
              {l.mult}
            </text>
            {i < layers.length - 1 ? (
              <g opacity={ramp(frame, delay + 12 + i * 18, 14)}>
                <path d={`M${l.w / 2 - 40} ${top + depth + 44} V${top + gap - 12}`} stroke={color} strokeWidth={5} strokeDasharray="10 10" />
                <path d={`M${l.w / 2 - 40} ${top + gap - 12} l-10 -16 M${l.w / 2 - 40} ${top + gap - 12} l10 -16`} stroke={color} strokeWidth={5} fill="none" />
              </g>
            ) : null}
          </g>
        );
      })}
    </g>
  );
};

export const Ledger: React.FC<{
  frame: number;
  delay: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rows: {left: string; right: string; strike?: boolean}[];
  color?: string;
}> = ({frame, delay, x, y, w, h, rows, color = tokens.danger}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill="#F7F1E0" stroke={tokens.ink} strokeWidth={6} />
    <line x1={x + w * 0.52} y1={y} x2={x + w * 0.52} y2={y + h} stroke={tokens.ink} strokeWidth={4} opacity={0.5} />
    {rows.map((row, i) => {
      const p = ramp(frame, delay + i * 10, 14);
      const ry = y + 40 + i * ((h - 60) / rows.length);
      return (
        <g key={i} opacity={p}>
          <line x1={x + 20} y1={ry + 44} x2={x + w - 20} y2={ry + 44} stroke={tokens.ink} strokeWidth={2} opacity={0.16} />
          <text x={x + 34} y={ry + 30} fontSize={30} fontWeight={700} fill={tokens.ink}>
            {row.left}
          </text>
          <text x={x + w * 0.56} y={ry + 30} fontSize={30} fontWeight={700} fill={row.strike ? color : tokens.ink}>
            {row.right}
          </text>
          {row.strike ? (
            <g>
              <line
                x1={x + 34}
                y1={ry + 18}
                x2={x + 34 + (30 * row.left.length + 12) * p}
                y2={ry + 18}
                stroke={color}
                strokeWidth={6}
              />
              <line
                x1={x + w * 0.56}
                y1={ry + 18}
                x2={x + w * 0.56 + (30 * row.right.length + 12) * p}
                y2={ry + 18}
                stroke={color}
                strokeWidth={6}
              />
            </g>
          ) : null}
        </g>
      );
    })}
  </g>
);

export const Chain: React.FC<{frame: number; delay: number; y: number; color?: string}> = ({
  frame,
  delay,
  y,
  color = tokens.danger,
}) => {
  const links = 6;
  const gap = 250;
  const start = 960 - (links * gap) / 2;
  const breakAt = 3;
  const pull = ramp(frame, delay + 40, 40);
  return (
    <g>
      {Array.from({length: links}).map((_, i) => {
        const broken = i >= breakAt;
        const dx = broken ? 120 * pull * (i - breakAt + 1) : 0;
        const dy = broken ? 40 * pull * (i - breakAt + 1) : 0;
        const rot = broken ? 18 * pull : 0;
        const dimmed = i === breakAt;
        return (
          <g key={i} transform={`translate(${start + i * gap + dx} ${y + dy}) rotate(${rot})`}>
            <rect
              x={-88}
              y={-56}
              width={176}
              height={112}
              rx={52}
              fill="none"
              stroke={dimmed ? color : tokens.ink}
              strokeWidth={dimmed ? 16 : 14}
              opacity={dimmed ? 0.4 + 0.6 * (1 - pull) : 1}
            />
            <rect x={-58} y={-30} width={116} height={60} rx={26} fill="none" stroke={tokens.ink} strokeWidth={7} opacity={0.35} />
            {dimmed ? (
              <path
                d="M-86 -54 L86 54 M-86 54 L86 -54"
                stroke={color}
                strokeWidth={10}
                opacity={ramp(frame, delay + 44, 20)}
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
};

export const Sticker: React.FC<{
  text: string;
  frame: number;
  delay: number;
  x: number;
  y: number;
  size?: number;
  accent?: string;
  rotate?: number;
  shatter?: boolean;
}> = ({text, frame, delay, x, y, size = 64, accent = tokens.danger, rotate = -6, shatter = false}) => {
  const p = pop(frame, delay, 1.3);
  const sh = shatter ? shake(frame, 3, delay + 60, delay + 200) : {};
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        padding: `${size * 0.24}px ${size * 0.42}px`,
        backgroundColor: accent,
        color: tokens.panel,
        fontSize: size,
        fontWeight: 900,
        letterSpacing: 3,
        transform: `rotate(${rotate * (1 - p)}deg) scale(${p})`,
        boxShadow: '10px 10px 0 rgba(20,24,31,0.18)',
        ...sh,
      }}
    >
      {text}
    </div>
  );
};
