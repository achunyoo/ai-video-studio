import React from 'react';
import {interpolate} from 'remotion';
import {tokens} from './theme';
import {pop, ramp, strokeDraw} from './motion';

const INK = '#14181F';
const PAPER = '#F1EDE2';
const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

export const Stairs: React.FC<{frame: number; delay: number; x: number; y: number; accent?: string}> = ({
  frame,
  delay,
  x,
  y,
  accent = tokens.warn,
}) => {
  const steps = [
    {n: 100, h: 60},
    {n: 108, h: 92},
    {n: 118, h: 128},
    {n: 132, h: 170},
    {n: 150, h: 218},
    {n: 172, h: 274},
    {n: 190, h: 338},
  ];
  return (
    <g transform={`translate(${x} ${y})`}>
      {steps.map((st, i) => {
        const p = ramp(frame, delay + i * 8, 16);
        const w = 168;
        const left = i * 150;
        const top = -st.h * p;
        return (
          <g key={i}>
            <path d={`M${left} 0 L${left + w} 0 L${left + w} ${top} L${left} ${top} Z`} fill={i === 6 ? accent : PAPER} stroke={INK} strokeWidth={5} />
            <path d={`M${left} ${top} L${left + 38} ${top - 34} L${left + w + 38} ${top - 34} L${left + w} ${top} Z`} fill={i === 6 ? accent : '#E5DCC7'} stroke={INK} strokeWidth={5} opacity={p} />
            <text x={left + w / 2} y={top - 6} textAnchor="middle" fontSize={24} fontWeight={800} fill={INK} opacity={p}>
              {st.n}
            </text>
          </g>
        );
      })}
      <path d={`M0 -20 L${6 * 150 + 206} ${-338 - 40}`} stroke={accent} strokeWidth={5} strokeDasharray="10 12" opacity={ramp(frame, delay + 50, 18)} />
    </g>
  );
};

export const Tower: React.FC<{frame: number; delay: number; x: number; y: number; accent?: string}> = ({
  frame,
  delay,
  x,
  y,
  accent = tokens.danger,
}) => {
  const slabs = 7;
  const lean = ramp(frame, delay + 60, 60) * 6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={20} rx={330} ry={40} fill="rgba(20,24,31,0.16)" />
      {Array.from({length: slabs}).map((_, i) => {
        const p = pop(frame, delay + i * 9);
        const dy = -i * 62;
        const w = 380 - i * 12;
        const skew = (i / slabs) * lean * 4;
        return (
          <g key={i} transform={`translate(${skew} ${dy}) scale(${p})`} opacity={Math.min(1, p * 1.4)}>
            <path d={`M${-w / 2} 0 L${w / 2} 0 L${w / 2 - 40} -46 L${-w / 2 - 40} -46 Z`} fill={i === slabs - 1 ? accent : '#D9CFB8'} stroke={INK} strokeWidth={5} />
            <path d={`M${-w / 2} 0 L${w / 2} 0`} stroke={INK} strokeWidth={8} />
            <g opacity={0.35} stroke={INK} strokeWidth={3}>
              <path d={`M${-w / 2 + 30} -14 L${w / 2 - 50} -14`} />
              <path d={`M${-w / 2 + 40} -28 L${w / 2 - 70} -28`} />
            </g>
          </g>
        );
      })}
      <path d={`M-30 -${slabs * 62 + 40} l26 40`} stroke={accent} strokeWidth={6} opacity={ramp(frame, delay + 70, 20)} />
      <text x={200} y={-slabs * 62} fontSize={62} fontWeight={900} fill={accent} opacity={ramp(frame, delay + 76, 16)}>
        30×
      </text>
    </g>
  );
};

export const PeelTag: React.FC<{frame: number; delay: number; x: number; y: number}> = ({
  frame,
  delay,
  x,
  y,
}) => {
  const p = ramp(frame, delay + 26, 34);
  const corner = interpolate(p, [0, 1], [0, 260], clamp);
  return (
    <g transform={`translate(${x} ${y}) rotate(-5)`}>
      <rect x={0} y={0} width={520} height={320} fill="#3A332B" stroke={INK} strokeWidth={6} />
      <g stroke="#C0392B" strokeWidth={5} opacity={0.9}>
        <path d={`M60 40 L200 170 L120 300`} fill="none" />
        <path d={`M260 20 L300 140 L420 260`} fill="none" />
        <path d={`M420 30 L360 150`} fill="none" />
      </g>
      <g fill="#6B6252" opacity={0.7}>
        <rect x={180} y={90} width={150} height={80} />
        <rect x={90} y={200} width={120} height={60} />
      </g>
      <defs>
        <clipPath id="peel-clip">
          <path d={`M0 0 H520 V320 H0 Z M0 0 L${corner} 0 Q${corner - 60} ${corner * 0.6} 0 ${corner} Z`} />
        </clipPath>
      </defs>
      <g clipPath="url(#peel-clip)">
        <rect width={520} height={320} fill={PAPER} stroke={INK} strokeWidth={6} />
        <text x={260} y={196} textAnchor="middle" fontSize={132} fontWeight={900} fill={tokens.green} letterSpacing={6}>
          AAA
        </text>
      </g>
      <path
        d={`M0 0 L${corner} 0 Q${corner - 90} ${corner * 0.55} 0 ${corner} Z`}
        fill="#E7DCC4"
        stroke={INK}
        strokeWidth={5}
        opacity={p}
      />
      <text x={36} y={300} fontSize={22} fill={tokens.green} fontWeight={700} opacity={1 - p}>
        评级：安全
      </text>
    </g>
  );
};

export const PhoneUI: React.FC<{frame: number; delay: number; x: number; y: number; scale?: number}> = ({
  frame,
  delay,
  x,
  y,
  scale = 1,
}) => {
  const p = pop(frame, delay);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale * p})`}>
      <rect x={-215} y={-430} width={430} height={860} rx={54} fill="#14181F" stroke="#0A0D10" strokeWidth={10} />
      <rect x={-190} y={-404} width={380} height={808} rx={34} fill="#1E242B" />
      <rect x={-190} y={-404} width={380} height={808} rx={34} fill="#FFFFFF" opacity={0.03} />
      <rect x={-90} y={-392} width={180} height={22} rx={11} fill="#0A0D10" />
      <text x={-166} y={-300} fontSize={26} fill="#8FA0AC">
        银行
      </text>
      <text x={-166} y={-232} fontSize={22} fill="#6B7A85">
        活期余额
      </text>
      <text x={-166} y={-160} fontSize={72} fontWeight={900} fill="#F1EDE2">
        ¥ 1,204
      </text>
      <rect x={-166} y={-110} width={332} height={4} fill="#33404A" />
      <g opacity={0.5}>
        <rect x={-166} y={-60} width={210} height={18} fill="#5A6A76" />
        <rect x={-166} y={-24} width={160} height={18} fill="#5A6A76" />
      </g>
      <g opacity={ramp(frame, delay + 34, 16)}>
        <rect x={-176} y={150} width={352} height={220} rx={18} fill="#8E2F28" />
        <text x={0} y={228} textAnchor="middle" fontSize={44} fontWeight={900} fill={PAPER}>
          余额不足
        </text>
        <text x={0} y={292} textAnchor="middle" fontSize={26} fill={PAPER} opacity={0.75}>
          请补足保证金
        </text>
      </g>
      <rect x={-176} y={306} width={352} height={86} rx={43} fill="#2F6F9F" opacity={0.9} />
      <text x={0} y={360} textAnchor="middle" fontSize={30} fontWeight={700} fill={PAPER}>
        立即转入
      </text>
    </g>
  );
};

export const CashStack: React.FC<{frame: number; delay: number; x: number; y: number; accent?: string}> = ({
  frame,
  delay,
  x,
  y,
  accent = tokens.green,
}) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 1, 2].map((s) => {
      const p = pop(frame, delay + s * 8);
      return (
        <g key={s} transform={`translate(${s * 150} 0) scale(${p})`} opacity={Math.min(1, p * 1.3)}>
          <rect x={-56} y={-24} width={112} height={26} rx={4} fill="#D8CFB6" stroke={INK} strokeWidth={4} />
          <rect x={-56} y={-52} width={112} height={26} rx={4} fill="#E7DDC4" stroke={INK} strokeWidth={4} />
          <rect x={-56} y={-80} width={112} height={26} rx={4} fill="#D8CFB6" stroke={INK} strokeWidth={4} />
          <rect x={-14} y={-82} width={28} height={80} fill={accent} opacity={0.9} />
        </g>
      );
    })}
  </g>
);

export const GhostDigits: React.FC<{frame: number; delay: number; color?: string}> = ({
  frame,
  delay,
  color = '#9FB0B8',
}) => {
  const items = Array.from({length: 26}).map((_, i) => {
    const x = 120 + ((i * 277) % 1680);
    const y = 140 + ((i * 173) % 760);
    const seed = (i * 37) % 100;
    return (
      <text
        key={i}
        x={x + Math.sin((frame + seed) / 70 + i) * 16}
        y={y + Math.cos((frame + seed) / 90 + i) * 12}
        fontSize={22 + (i % 5) * 10}
        fontFamily="Consolas, monospace"
        fill={color}
        opacity={0.12 + ((i * 7) % 20) / 100 * ramp(frame, delay, 20)}
      >
        {String((i * 931) % 9999).padStart(4, '0')}
      </text>
    );
  });
  return <g>{items}</g>;
};

export const SignalCards: React.FC<{frame: number; delay: number; x: number; y: number; accent?: string}> = ({
  frame,
  delay,
  x,
  y,
  accent = tokens.accent,
}) => {
  const items = [
    {head: '杠杆', q: '钱是借来的吗？'},
    {head: '现金流', q: '断了会怎样？'},
    {head: '流动性', q: '急用能变现吗？'},
  ];
  return (
    <g transform={`translate(${x} ${y})`}>
      {items.map((it, i) => {
        const p = pop(frame, delay + 10 + i * 18);
        return (
          <g key={it.head} transform={`translate(${i * 380} 0) scale(${p}) translate(0 ${(1 - p) * 40})`} opacity={Math.min(1, p * 1.2)}>
            <rect x={0} y={0} width={330} height={260} fill={PAPER} stroke={INK} strokeWidth={6} style={{}} />
            <rect x={0} y={0} width={330} height={16} fill={i === 1 ? tokens.danger : accent} />
            <text x={30} y={86} fontSize={54} fontWeight={900} fill={INK}>
              {it.head}
            </text>
            <text x={30} y={140} fontSize={26} fill={tokens.muted}>
              {it.q}
            </text>
            <g transform={`translate(30 180)`}>
              <rect x={0} y={0} width={54} height={54} fill="none" stroke={INK} strokeWidth={5} />
              <path
                d="M12 28 L24 40 L44 16"
                fill="none"
                stroke={i === 1 ? tokens.danger : accent}
                strokeWidth={7}
                strokeLinecap="round"
                style={strokeDraw(frame, delay + 40 + i * 14, 12, 60)}
              />
            </g>
            <text x={104} y={216} fontSize={22} fill={tokens.muted}>
              第 {i + 1} 个信号
            </text>
          </g>
        );
      })}
    </g>
  );
};

export const WriteLines: React.FC<{frame: number; delay: number; x: number; y: number; accent?: string}> = ({
  frame,
  delay,
  x,
  y,
  accent = tokens.ink,
}) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 1, 2].map((i) => {
      const p = ramp(frame, delay + i * 14, 22);
      const w = 420 * p;
      const paths = [
        'M0 0 L60 -10 L120 6 L180 -6 L240 4 L300 -8 L360 2 L420 0',
        'M0 0 L54 8 L110 -6 L166 4 L220 -2 L278 8 L334 -4 L420 0',
        'M0 0 L48 -8 L100 6 L150 -4 L206 2 L260 -6 L320 4 L420 0',
      ];
      return (
        <path
          key={i}
          d={paths[i]}
          transform={`translate(0 ${i * 74}) scale(${p} 1)`}
          fill="none"
          stroke={accent}
          strokeWidth={5}
          strokeLinecap="round"
          opacity={p}
        />
      );
    })}
    <g opacity={ramp(frame, delay + 60, 20)}>
      <path d={`M${430} ${-10} L${560} 120`} stroke={INK} strokeWidth={5} />
      <path d={`M${560} 120 l-8 -34 l34 8 Z`} fill={INK} />
    </g>
  </g>
);

export const LoopArrows: React.FC<{frame: number; delay: number; cx: number; cy: number; r: number; labels: string[]; color?: string}> = ({
  frame,
  delay,
  cx,
  cy,
  r,
  labels,
  color = tokens.danger,
}) => {
  const p = ramp(frame, delay, 30);
  const rot = (frame - delay) * 0.6;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {[0, 1, 2].map((i) => {
        const a = (i * 120 + rot) * (Math.PI / 180);
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        return (
          <g key={i} opacity={p}>
            <circle cx={x} cy={y} r={64} fill={PAPER} stroke={color} strokeWidth={5} />
            <text x={x} y={y + 10} textAnchor="middle" fontSize={30} fontWeight={800} fill={INK}>
              {labels[i]}
            </text>
            <path
              d={`M${Math.cos(a - 0.32) * r} ${Math.sin(a - 0.32) * r} A ${r} ${r} 0 0 1 ${Math.cos(a - 0.08) * r} ${Math.sin(a - 0.08) * r}`}
              fill="none"
              stroke={color}
              strokeWidth={6}
            />
          </g>
        );
      })}
      <circle r={54} fill={color} opacity={p} />
      <text y={14} textAnchor="middle" fontSize={38} fontWeight={900} fill={PAPER}>
        循环
      </text>
    </g>
  );
};
