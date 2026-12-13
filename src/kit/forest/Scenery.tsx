import React from 'react';
import {interpolate} from 'remotion';

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const ease = (p: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
const frac = (x: number) => x - Math.floor(x);
const noise = (i: number, seed = 0) => frac(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453);

const INK = '#20241F';

type Palette = {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sun: string;
  glow: string;
  ray: string;
  mountFar: string;
  mountNear: string;
  pineFar: string;
  pineMid: string;
  pineNear: string;
  groundTop: string;
  groundBottom: string;
  fog: string;
  tint: string;
};

const PALETTES: Record<number, Palette> = {
  1: {
    skyTop: '#F8E9C6',
    skyMid: '#F2D6A4',
    skyBottom: '#D3E2D4',
    sun: '#FFF4CC',
    glow: '#FFD98A',
    ray: 'rgba(255,238,182,0.11)',
    mountFar: '#C6D6CB',
    mountNear: '#A6BEAF',
    pineFar: '#B3C9B2',
    pineMid: '#6F9C7C',
    pineNear: '#3E6A52',
    groundTop: '#CDBF88',
    groundBottom: '#9D925F',
    fog: '#F7EBD4',
    tint: 'rgba(255,208,140,0.055)',
  },
  2: {
    skyTop: '#DDEDF1',
    skyMid: '#E9F1E6',
    skyBottom: '#C8E1D2',
    sun: '#FFFFFF',
    glow: '#FFEAAE',
    ray: 'rgba(255,248,214,0.10)',
    mountFar: '#C2D4D2',
    mountNear: '#9CB8AE',
    pineFar: '#B6CDBA',
    pineMid: '#6F9E7E',
    pineNear: '#3C6A52',
    groundTop: '#C8C48D',
    groundBottom: '#979761',
    fog: '#E6F0E8',
    tint: 'rgba(190,225,220,0.05)',
  },
  3: {
    skyTop: '#BFCBD7',
    skyMid: '#D3DAD7',
    skyBottom: '#A8BDB6',
    sun: '#E9F0F0',
    glow: '#D9E2DE',
    ray: 'rgba(220,236,240,0.08)',
    mountFar: '#AAB9BA',
    mountNear: '#8CA29E',
    pineFar: '#9CB3AB',
    pineMid: '#5E8570',
    pineNear: '#345648',
    groundTop: '#A9AA86',
    groundBottom: '#7E8365',
    fog: '#DCE5DF',
    tint: 'rgba(130,165,195,0.075)',
  },
  4: {
    skyTop: '#E3B58D',
    skyMid: '#EAC79B',
    skyBottom: '#C9AA8C',
    sun: '#FFDCA4',
    glow: '#FF9F60',
    ray: 'rgba(255,196,128,0.13)',
    mountFar: '#BCA694',
    mountNear: '#9B9382',
    pineFar: '#B8A28D',
    pineMid: '#838768',
    pineNear: '#4B5A49',
    groundTop: '#B8A178',
    groundBottom: '#8B7958',
    fog: '#EBD6B8',
    tint: 'rgba(232,142,78,0.075)',
  },
  5: {
    skyTop: '#7F8CAF',
    skyMid: '#B19BB2',
    skyBottom: '#D3AA8E',
    sun: '#FFD0A2',
    glow: '#E88B68',
    ray: 'rgba(255,186,146,0.10)',
    mountFar: '#8E97AE',
    mountNear: '#738593',
    pineFar: '#8C98AC',
    pineMid: '#5C717C',
    pineNear: '#324950',
    groundTop: '#7F8B7A',
    groundBottom: '#56665D',
    fog: '#C6B5BD',
    tint: 'rgba(92,112,166,0.10)',
  },
};

const trees = (count: number, seed: number) =>
  Array.from({length: count}, (_, i) => ({
    x: ((i * 151 + seed * 79) % 2160) - 120,
    y: 702 + ((i * 37 + seed * 11) % 54),
    s: 0.58 + (((i * 17 + seed * 7) % 9) / 10),
  }));

const Pine: React.FC<{x: number; y: number; s: number; color: string; opacity?: number}> = ({x, y, s, color, opacity = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
    <rect x={-8} y={-36} width={16} height={52} fill="#5A4230" />
    <path d="M0 -192 L64 -64 L30 -64 L86 18 L-86 18 L-30 -64 L-64 -64 Z" fill={color} />
    <path d="M0 -192 L0 18 L-86 18 L-30 -64 L-64 -64 Z" fill="#0B1A12" opacity={0.12} />
    <path d="M0 -192 L64 -64 L30 -64 L86 18 L0 18 Z" fill="#FFFFFF" opacity={0.055} />
  </g>
);

const Smoke: React.FC<{x: number; y: number; frame: number; total: number}> = ({x, y, frame, total}) => (
  <g>
    {Array.from({length: 5}).map((_, i) => {
      const t = (frame / Math.max(1, total) * 2.4 + i * 0.2) % 1;
      return (
        <g key={i} transform={`translate(${x + t * 60 + Math.sin(t * 6 + i) * 16} ${y - t * 190})`}>
          <circle r={9 + t * 26} fill="#FFFFFF" opacity={0.26 * (1 - t)} />
          <circle cx={10} cy={-8} r={7 + t * 20} fill="#FFFFFF" opacity={0.16 * (1 - t)} />
        </g>
      );
    })}
  </g>
);

const Cabin: React.FC<{x: number; y: number; s: number; frame: number; total: number}> = ({x, y, s, frame, total}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={28} rx={252} ry={26} fill="#33462F" opacity={0.3} />
    <rect x={-214} y={-192} width={428} height={218} fill="#A97646" />
    {Array.from({length: 7}).map((_, i) => (
      <g key={i}>
        <rect x={-214} y={-176 + i * 30} width={428} height={4} fill="#7A5131" opacity={0.5} />
        <rect x={-214} y={-172 + i * 30} width={428} height={2} fill="#D6A374" opacity={0.22} />
      </g>
    ))}
    <path d="M-252 -184 L0 -324 L252 -184 Z" fill="#6C4A34" />
    <path d="M-252 -184 L0 -324 L0 -184 Z" fill="#000" opacity={0.14} />
    {Array.from({length: 9}).map((_, i) => (
      <path key={i} d={`M${-238 + i * 27} ${-190 + i * 3} L${-210 + i * 27} ${-304 + i * 5}`} stroke="#8B6040" strokeWidth={3} opacity={0.55} />
    ))}
    <rect x={-198} y={-320} width={46} height={96} fill="#7D5B41" />
    <Smoke x={-175} y={-322} frame={frame} total={total} />
    <rect x={-76} y={-72} width={134} height={98} fill="#7A5334" />
    <rect x={-66} y={-62} width={114} height={88} fill="#966947" />
    {Array.from({length: 5}).map((_, i) => (
      <rect key={i} x={-66} y={-58 + i * 18} width={114} height={2} fill="#6E4A30" opacity={0.5} />
    ))}
    <circle cx={43} cy={-18} r={6} fill="#F2D08C" />
    <circle cx={-145} cy={-105} r={62} fill="url(#fb-window)" />
    <rect x={98} y={-152} width={80} height={78} fill="#FFE0A0" />
    <circle cx={138} cy={-113} r={70} fill="url(#fb-window)" />
    <path d="M138 -152 V-74 M98 -113 H178" stroke="#8A6040" strokeWidth={8} />
    <rect x={106} y={-160} width={64} height={9} fill="#6C4A34" />
    <rect x={-224} y={-30} width={24} height={56} fill="#6E4C32" />
    <rect x={200} y={-30} width={24} height={56} fill="#6E4C32" />
  </g>
);

const Stall: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={22} rx={322} ry={24} fill="#33462F" opacity={0.26} />
    <rect x={-302} y={-252} width={604} height={252} fill="#8C633D" />
    {Array.from({length: 8}).map((_, i) => (
      <rect key={i} x={-302} y={-240 + i * 30} width={604} height={3} fill="#6B4A2F" opacity={0.45} />
    ))}
    <path d="M-334 -252 L0 -344 L334 -252 Z" fill="#6C4A34" />
    <path d="M-334 -252 L0 -344 L0 -252 Z" fill="#000" opacity={0.12} />
    <rect x={-282} y={-112} width={564} height={18} fill="#6B4A2F" />
    <rect x={-252} y={-94} width={504} height={94} fill="#A5774A" />
    <rect x={-262} y={-96} width={524} height={24} fill="#7A5334" />
    <circle cx={-20} cy={-142} r={58} fill="url(#fb-window)" />
    <rect x={-42} y={-142} width={124} height={46} rx={5} fill="#F6EBD2" stroke="#7A5334" strokeWidth={7} />
    <path d="M20 -142 V-96 M-42 -118 H82" stroke="#C9B58D" strokeWidth={4} opacity={0.75} />
    <rect x={-272} y={-230} width={84} height={82} fill="#7D5B3A" opacity={0.7} />
    <rect x={188} y={-230} width={84} height={82} fill="#7D5B3A" opacity={0.7} />
  </g>
);

const Branch: React.FC<{flip?: boolean; color: string}> = ({flip = false, color}) => (
  <g transform={`translate(${flip ? 1920 : 0} -12) scale(${flip ? -1 : 1} 1)`}>
    <path d="M0 0 Q130 46 268 26 Q420 4 560 72" stroke={color} strokeWidth={24} fill="none" strokeLinecap="round" />
    {Array.from({length: 16}).map((_, i) => {
      const x = 40 + i * 34;
      const y = 12 + Math.sin(i * 0.7) * 18 + (i > 9 ? i * 2.4 : 0);
      return (
        <g key={i} transform={`translate(${x} ${y}) rotate(${i % 2 ? 28 : -30})`}>
          <path d="M0 0 L16 -44 L-16 -44 Z" fill={color} />
          <path d="M0 -8 L24 -62 L-24 -62 Z" fill={color} opacity={0.9} />
        </g>
      );
    })}
  </g>
);

export type SceneKind = 'porch' | 'open' | 'path' | 'shop' | 'scale' | 'dusk';

export const ForestBackdrop: React.FC<{kind: SceneKind; act: number; frame: number; total: number}> = ({kind, act, frame, total}) => {
  const dusk = kind === 'dusk';
  const pal = PALETTES[dusk ? 5 : act] ?? PALETTES[1];
  const p = frame / Math.max(1, total);
  const drift = interpolate(p, [0, 1], [0, 30]);
  const sunX = act === 4 ? 1510 : act === 5 || dusk ? 1430 : 380;
  const sunY = act === 4 ? 610 : act === 5 || dusk ? 690 : 205;
  const breathe = Math.sin(p * Math.PI * 2);

  return (
    <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
      <defs>
        <linearGradient id="fb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.skyTop} />
          <stop offset="52%" stopColor={pal.skyMid} />
          <stop offset="100%" stopColor={pal.skyBottom} />
        </linearGradient>
        <radialGradient id="fb-sun">
          <stop offset="0%" stopColor={pal.glow} stopOpacity={0.95} />
          <stop offset="45%" stopColor={pal.glow} stopOpacity={0.32} />
          <stop offset="100%" stopColor={pal.glow} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="fb-window">
          <stop offset="0%" stopColor="#FFE6A8" stopOpacity={0.85} />
          <stop offset="100%" stopColor="#FFE6A8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="fb-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.groundTop} />
          <stop offset="100%" stopColor={pal.groundBottom} />
        </linearGradient>
        <linearGradient id="fb-fog" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.fog} stopOpacity={0} />
          <stop offset="50%" stopColor={pal.fog} stopOpacity={0.62} />
          <stop offset="100%" stopColor={pal.fog} stopOpacity={0} />
        </linearGradient>
        <radialGradient id="fb-cloud">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.7} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="fb-bokeh">
          <stop offset="0%" stopColor={pal.glow} stopOpacity={0.75} />
          <stop offset="100%" stopColor={pal.glow} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="fb-vig">
          <stop offset="52%" stopColor="#0C1410" stopOpacity={0} />
          <stop offset="100%" stopColor="#0C1410" stopOpacity={0.38} />
        </radialGradient>
        <linearGradient id="fb-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.fog} stopOpacity={0.38} />
          <stop offset="100%" stopColor={pal.fog} stopOpacity={0} />
        </linearGradient>
      </defs>

      <rect width={1920} height={1080} fill="url(#fb-sky)" />

      <circle cx={sunX} cy={sunY} r={dusk || act === 4 ? 520 : 380} fill="url(#fb-sun)" opacity={0.85 + breathe * 0.06} />
      <circle cx={sunX} cy={sunY} r={dusk || act === 4 ? 84 : 62} fill={pal.sun} opacity={0.92} />
      <circle cx={sunX} cy={sunY} r={dusk || act === 4 ? 118 : 92} fill={pal.sun} opacity={0.22} />

      {Array.from({length: 6}).map((_, i) => {
        const angle = (52 + i * 16) * Math.PI / 180;
        const len = 1360;
        const dx = Math.cos(angle) * len;
        const dy = Math.sin(angle) * len;
        const w = 54 + i * 8;
        const nx = -Math.sin(angle) * w;
        const ny = Math.cos(angle) * w;
        return (
          <polygon
            key={i}
            points={`${sunX},${sunY} ${sunX + dx + nx},${sunY + dy + ny} ${sunX + dx - nx},${sunY + dy - ny}`}
            fill={pal.ray}
            opacity={0.7 + Math.sin(p * Math.PI * 2 + i) * 0.22}
          />
        );
      })}

      {Array.from({length: 9}).map((_, i) => {
        const cx = (noise(i, 1) * 2200 - 140) + drift * (0.3 + noise(i, 4) * 0.4);
        const cy = 90 + noise(i, 2) * 300;
        const sc = 0.7 + noise(i, 3) * 0.9;
        return (
          <g key={i} transform={`translate(${cx} ${cy}) scale(${sc})`} opacity={0.55}>
            <ellipse rx={170} ry={40} fill="url(#fb-cloud)" />
            <ellipse cx={90} cy={-14} rx={120} ry={44} fill="url(#fb-cloud)" />
            <ellipse cx={-100} cy={10} rx={110} ry={34} fill="url(#fb-cloud)" />
          </g>
        );
      })}

      <path d="M0 726 L246 566 L436 694 L688 522 L940 704 L1212 542 L1482 694 L1744 562 L1920 702 V1080 H0 Z" fill={pal.mountFar} opacity={0.78} />
      <path d="M0 774 L300 640 L560 748 L860 616 L1160 760 L1460 636 L1740 756 L1920 690 V1080 H0 Z" fill={pal.mountNear} opacity={0.72} />

      <g transform={`translate(${-drift * 0.3} 0)`}>
        {trees(18, 3).map((t, i) => <Pine key={i} {...t} color={pal.pineFar} opacity={0.78} />)}
      </g>
      <rect x={0} y={560} width={1920} height={230} fill="url(#fb-haze)" />

      <g transform={`translate(${-drift * 0.7} 0)`}>
        {trees(14, 7).map((t, i) => <Pine key={i} {...t} x={t.x - 40} y={t.y + 38} s={t.s * 1.14} color={pal.pineMid} />)}
      </g>

      <path d="M0 812 Q480 784 960 806 T1920 798 V1080 H0 Z" fill="url(#fb-ground)" />
      <path d="M0 812 Q480 784 960 806 T1920 798" stroke="#6F8558" strokeWidth={5} fill="none" opacity={0.6} />
      {Array.from({length: 46}).map((_, i) => {
        const gx = noise(i, 9) * 1920;
        const gy = 828 + noise(i, 10) * 210;
        const gh = 12 + noise(i, 11) * 26;
        return <path key={i} d={`M${gx} ${gy} q4 ${-gh * 0.6} 9 ${-gh} M${gx} ${gy} q-4 ${-gh * 0.5} -8 ${-gh * 0.8}`} stroke="#6E8757" strokeWidth={2.4} fill="none" opacity={0.4} />;
      })}

      <rect x={0} y={668} width={1920} height={172} fill="url(#fb-fog)" opacity={0.72} />

      {kind === 'path' ? (
        <g>
          <path d="M770 1080 Q900 906 962 812 Q1032 884 1232 1080 Z" fill="#DCCB9E" opacity={0.95} />
          <path d="M770 1080 Q900 906 962 812 Q1032 884 1232 1080" stroke="#BCA97C" strokeWidth={5} fill="none" />
          {Array.from({length: 16}).map((_, i) => {
            const t = i / 16;
            const px = 962 + Math.sin(t * 3.1) * (40 + t * 150);
            const py = 830 + t * 250;
            return <ellipse key={i} cx={px} cy={py} rx={4 + t * 8} ry={2 + t * 3} fill="#9E8B66" opacity={0.5} />;
          })}
        </g>
      ) : null}

      {kind === 'porch' || kind === 'open' || kind === 'scale' || kind === 'dusk' ? (
        <Cabin x={kind === 'scale' ? 1350 : 1120} y={kind === 'dusk' ? 692 : 662} s={kind === 'scale' ? 0.86 : 1} frame={frame} total={total} />
      ) : null}
      {kind === 'shop' ? <Stall x={1200} y={802} s={1.02} /> : null}

      {kind === 'scale' ? (
        <g>
          <rect x={236} y={702} width={668} height={18} fill="#7E5F3E" opacity={0.3} />
          {[330, 470, 610, 750].map((x, i) => (
            <g key={i}>
              <ellipse cx={x} cy={744 + i * 4} rx={54} ry={14} fill="#6D8D62" opacity={0.6} />
              <ellipse cx={x + 16} cy={738 + i * 4} rx={30} ry={9} fill="#8FA97C" opacity={0.4} />
            </g>
          ))}
        </g>
      ) : null}

      <g transform={`translate(${-drift} 0)`}>
        {trees(10, 11).map((t, i) => <Pine key={i} {...t} x={t.x + 50} y={t.y + 98} s={t.s * 1.55} color={pal.pineNear} />)}
      </g>

      <Branch color={pal.pineNear} />
      <Branch flip color={pal.pineNear} />

      <g opacity={0.72}>
        {Array.from({length: 8}).map((_, i) => {
          const bx = 40 + noise(i, 21) * 250;
          const fx = 1830 - noise(i, 22) * 250;
          const h = 70 + noise(i, 23) * 110;
          const x = i % 2 ? fx : bx;
          return (
            <g key={i}>
              <path d={`M${x} 1080 Q${x + 18} ${1080 - h * 0.6} ${x + 34} ${1080 - h}`} stroke={pal.pineNear} strokeWidth={10} fill="none" />
              <path d={`M${x + 12} 1080 Q${x + 4} ${1080 - h * 0.5} ${x - 16} ${1080 - h * 0.8}`} stroke={pal.pineNear} strokeWidth={8} fill="none" />
              <path d={`M${x + 26} 1080 Q${x + 40} ${1080 - h * 0.5} ${x + 62} ${1080 - h * 0.72}`} stroke={pal.pineNear} strokeWidth={7} fill="none" />
            </g>
          );
        })}
      </g>

      {Array.from({length: 18}).map((_, i) => {
        const bx = noise(i, 31) * 1920;
        const by = 220 + noise(i, 32) * 760;
        const r = 16 + noise(i, 33) * 34;
        return <circle key={i} cx={bx + Math.sin(p * 3 + i) * 20} cy={by + Math.cos(p * 2 + i) * 12} r={r} fill="url(#fb-bokeh)" opacity={0.16 + noise(i, 34) * 0.18} />;
      })}

      {Array.from({length: 26}).map((_, i) => {
        const fx = noise(i, 41) * 1920;
        const fy = 260 + noise(i, 42) * 700 - p * (60 + noise(i, 43) * 80);
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(p * Math.PI * 4 + i));
        return <circle key={i} cx={fx + Math.sin(p * 5 + i) * 16} cy={fy} r={2.5 + noise(i, 44) * 3} fill={pal.glow} opacity={0.45 * pulse} />;
      })}

      <rect width={1920} height={1080} fill={pal.tint} />
      <rect width={1920} height={1080} fill="url(#fb-vig)" />
    </svg>
  );
};

export const Jar: React.FC<{
  x: number;
  y: number;
  size?: number;
  fill?: number;
  open?: number;
  frame: number;
  total: number;
  id?: string;
}> = ({x, y, size = 1, fill = 0.6, open = 0, frame, total, id = 'jar'}) => {
  const p = ease(interpolate(frame, [0, Math.max(1, total * 0.2)], [0, 1], clamp));
  const level = Math.max(0.05, Math.min(1, fill)) * p;
  const top = 96 - level * 88;
  const lidLift = ease(open) * 122 * p;
  const sway = Math.sin((frame / Math.max(1, total)) * Math.PI * 2) * 2;

  return (
    <g transform={`translate(${x} ${y}) scale(${size}) rotate(${sway * 0.1})`}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d="M-94 -12 Q-110 86 -52 106 L52 106 Q110 86 94 -12 Z" />
        </clipPath>
        <linearGradient id={`${id}-clay`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8E5637" />
          <stop offset="28%" stopColor="#C98C5F" />
          <stop offset="62%" stopColor="#B8784F" />
          <stop offset="100%" stopColor="#825037" />
        </linearGradient>
        <linearGradient id={`${id}-honey`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F8CC66" />
          <stop offset="55%" stopColor="#E9A93C" />
          <stop offset="100%" stopColor="#C97C1E" />
        </linearGradient>
        <radialGradient id={`${id}-shine`}>
          <stop offset="0%" stopColor="#FFE9B0" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#FFE9B0" stopOpacity={0} />
        </radialGradient>
      </defs>

      <ellipse cx={0} cy={114} rx={128} ry={24} fill="#33462F" opacity={0.3} />
      <ellipse cx={-38} cy={44} rx={62} ry={96} fill={`url(#${id}-shine)`} />

      <path d="M-94 -12 Q-110 86 -52 106 L52 106 Q110 86 94 -12 Z" fill={`url(#${id}-clay)`} stroke="#7A452C" strokeWidth={7} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={-112} y={top} width={224} height={132} fill={`url(#${id}-honey)`} />
        <ellipse cx={0} cy={top} rx={94} ry={13} fill="#FBD47A" opacity={0.95} />
        <ellipse cx={-26} cy={top + 5} rx={34} ry={5} fill="#FFF0BE" opacity={0.5} />
        {Array.from({length: 7}).map((_, i) => {
          const bx = -60 + noise(i, 61) * 120;
          const by = top + 14 + noise(i, 62) * Math.max(6, 92 - (top + 12));
          return <circle key={i} cx={bx} cy={by} r={2 + noise(i, 63) * 4} fill="#FFE7A0" opacity={0.45} />;
        })}
      </g>
      <path d="M-94 -12 Q-110 86 -52 106 L52 106 Q110 86 94 -12" fill="none" stroke="#E0AA7A" strokeWidth={6} opacity={0.42} />
      <path d="M-72 8 Q-80 60 -52 88" stroke="#FFD9A8" strokeWidth={6} opacity={0.28} fill="none" strokeLinecap="round" />

      <ellipse cx={0} cy={-12} rx={98} ry={23} fill="#8A5133" />
      <ellipse cx={0} cy={-14} rx={82} ry={16} fill={open > 0.2 ? '#5E3A25' : '#DCA874'} />
      <ellipse cx={0} cy={-14} rx={70} ry={10} fill={open > 0.2 ? '#3F2719' : '#EFC08A'} opacity={0.7} />

      <g transform={`translate(${lidLift * 0.5} ${-lidLift}) rotate(${ease(open) * -20})`} opacity={open > 0.02 ? 1 : 0}>
        <ellipse cx={0} cy={4} rx={104} ry={26} fill="#6E4128" opacity={0.5} />
        <ellipse cx={0} cy={0} rx={104} ry={24} fill={`url(#${id}-clay)`} stroke="#7A452C" strokeWidth={7} />
        <rect x={-26} y={-42} width={52} height={26} rx={8} fill="#8A5133" />
        <ellipse cx={0} cy={-8} rx={70} ry={10} fill="#E9B184" opacity={0.35} />
      </g>

      {open > 0.2 && frame > total * 0.14 ? (
        <g>
          {[0, 1, 2, 3, 4].map((i) => {
            const t = ((frame / Math.max(1, total)) * 5 + i * 0.2) % 1;
            return (
              <g key={i}>
                <ellipse cx={Math.sin(t * 5 + i) * 12} cy={4 + t * 86} rx={6 + i % 2 * 2} ry={10 + i % 2 * 3} fill="#E9A93C" opacity={0.9 * (1 - t)} />
                <ellipse cx={Math.sin(t * 5 + i) * 12 - 2} cy={2 + t * 86} rx={2} ry={4} fill="#FFE6A0" opacity={0.7 * (1 - t)} />
              </g>
            );
          })}
        </g>
      ) : null}
    </g>
  );
};

const quad = (a: [number, number], b: [number, number], c: [number, number], t: number): [number, number] => {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
};

export const HoneyFlow: React.FC<{from: [number, number]; to: [number, number]; frame: number; total: number; count?: number}> = ({from, to, frame, total, count = 11}) => {
  const mid: [number, number] = [(from[0] + to[0]) / 2 + 110, Math.min(from[1], to[1]) - 150];
  const active = interpolate(frame, [total * 0.12, total * 0.24], [0, 1], clamp);
  const path = `M${from[0]} ${from[1]} Q${mid[0]} ${mid[1]} ${to[0]} ${to[1]}`;
  return (
    <g opacity={active}>
      <path d={path} stroke="#F0B44E" strokeWidth={16} fill="none" opacity={0.14} strokeLinecap="round" />
      <path d={path} stroke="#FFD97A" strokeWidth={7} strokeDasharray="20 18" fill="none" opacity={0.55} strokeLinecap="round" />
      {Array.from({length: count}).map((_, i) => {
        const t = ((frame / Math.max(1, total)) * 3 + i / count) % 1;
        const [px, py] = quad(from, mid, to, t);
        const r = 5 + (i % 3) * 2.5;
        return (
          <g key={i}>
            <circle cx={px} cy={py} r={r + 5} fill="#FFD97A" opacity={0.18} />
            <circle cx={px} cy={py} r={r} fill="#E9A93C" opacity={0.92} />
            <circle cx={px - r * 0.3} cy={py - r * 0.3} r={r * 0.34} fill="#FFF0BE" opacity={0.8} />
          </g>
        );
      })}
    </g>
  );
};

export const Ledger: React.FC<{x: number; y: number; frame: number; total: number}> = ({x, y, frame, total}) => {
  const p = ease(interpolate(frame, [0, total * 0.28], [0, 1], clamp));
  return (
    <g transform={`translate(${x} ${y}) rotate(-6)`}>
      <circle r={180} fill="#FFE6A8" opacity={0.12} />
      <rect x={-154} y={-114} width={308} height={228} rx={10} fill="#8B623D" />
      <rect x={-146} y={-108} width={292} height={216} rx={6} fill="#F8EEDA" stroke="#7A5334" strokeWidth={6} />
      <path d="M0 -108 V108" stroke="#C9B58D" strokeWidth={6} />
      <path d="M-138 -96 H-8 M8 -96 H138" stroke="#D8C9A6" strokeWidth={3} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} opacity={ease(interpolate(frame, [total * (0.16 + i * 0.06), total * (0.25 + i * 0.06)], [0, 1], clamp))}>
          <path d={`M-122 ${-72 + i * 44} H-22`} stroke="#8C7B5A" strokeWidth={6} strokeLinecap="round" />
          <path d={`M22 ${-72 + i * 44} H122`} stroke="#8C7B5A" strokeWidth={6} strokeLinecap="round" />
          <circle cx={-112} cy={-72 + i * 44} r={4} fill="#C08A46" />
        </g>
      ))}
      <circle cx={88} cy={70} r={32 * p} fill="#E9A93C" opacity={0.3} />
      <circle cx={88} cy={70} r={18 * p} fill="#C97C1E" opacity={0.5} />
      <g transform={`translate(${112 - 46 * p} ${-92 + 40 * p}) rotate(38)`} opacity={p}>
        <path d="M0 0 L-12 -120 Q-2 -146 8 -120 L4 0 Z" fill="#F6F1E4" stroke="#C9B58D" strokeWidth={3} />
        <path d="M-4 -118 Q2 -142 6 -122" stroke="#8C7B5A" strokeWidth={2} fill="none" />
      </g>
    </g>
  );
};

export const Balance: React.FC<{x: number; y: number; frame: number; total: number}> = ({x, y, frame, total}) => {
  const tilt = interpolate(frame, [total * 0.16, total * 0.64], [-11, 15], clamp);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={214} rx={230} ry={24} fill="#33462F" opacity={0.26} />
      <rect x={-20} y={-152} width={40} height={354} fill="#7A5334" />
      <rect x={-14} y={-152} width={8} height={354} fill="#A87A50" opacity={0.6} />
      <path d="M-156 198 H156" stroke="#7A5334" strokeWidth={24} strokeLinecap="round" />
      <path d="M-156 192 H156" stroke="#B98B5C" strokeWidth={6} opacity={0.5} />
      <g transform={`rotate(${tilt})`}>
        <path d="M-268 -62 H268" stroke="#8B623D" strokeWidth={20} strokeLinecap="round" />
        <path d="M-268 -68 H268" stroke="#C49A6C" strokeWidth={5} opacity={0.55} />
        <circle cx={0} cy={-62} r={22} fill="#6C4A34" />
        <circle cx={0} cy={-62} r={9} fill="#C49A6C" />
        {[-238, 238].map((px) => (
          <g key={px}>
            <path d={`M${px} -52 V42`} stroke="#CBB89A" strokeWidth={4} strokeDasharray="7 6" />
            <path d={`M${px - 74} 42 H${px + 74} M${px - 74} 42 Q${px} 108 ${px + 74} 42`} stroke="#8B623D" strokeWidth={8} fill="#B98B5C" fillOpacity={0.35} />
            <path d={`M${px - 74} 42 Q${px} 108 ${px + 74} 42`} stroke="#7A5334" strokeWidth={5} fill="none" />
          </g>
        ))}
        <g transform="translate(238 34) scale(0.42)">
          <path d="M-94 -12 Q-108 84 -52 104 L52 104 Q108 84 94 -12 Z" fill="#B8784F" stroke="#7A452C" strokeWidth={8} />
          <ellipse cx={0} cy={-12} rx={98} ry={22} fill="#8A5133" />
          <ellipse cx={0} cy={-14} rx={80} ry={14} fill="#DCA874" />
        </g>
        {Array.from({length: 3}).map((_, i) => (
          <g key={i} transform={`translate(${-238 + i * 34} 26)`}>
            <circle cy={-28} r={14} fill="#33402F" opacity={0.82} />
            <path d="M-16 0 Q-16 -24 0 -24 Q16 -24 16 0 Z" fill="#33402F" opacity={0.82} />
          </g>
        ))}
      </g>
    </g>
  );
};

export const Figures: React.FC<{x: number; y: number; count: number; frame: number; total: number}> = ({x, y, count, frame, total}) => {
  const fade = ease(interpolate(frame, [total * 0.42, total * 0.62], [0, 1], clamp));
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({length: 4}).map((_, i) => {
        const removed = i >= count;
        const opacity = removed ? 1 - fade : 1;
        const dx = removed ? fade * 52 : 0;
        return (
          <g key={i} transform={`translate(${i * 96 + dx} 0)`} opacity={opacity}>
            <ellipse cy={6} rx={40} ry={9} fill="#33462F" opacity={0.3} />
            <circle cx={-23} cy={-114} r={11} fill={INK} opacity={0.82} />
            <circle cx={23} cy={-114} r={11} fill={INK} opacity={0.82} />
            <circle cy={-92} r={28} fill={INK} opacity={0.82} />
            <path d="M-36 0 Q-36 -68 0 -68 Q36 -68 36 0 Z" fill={INK} opacity={0.82} />
            <path d="M-18 -68 Q0 -52 18 -68" stroke="#F1EDE2" strokeWidth={3} opacity={0.18} fill="none" />
          </g>
        );
      })}
    </g>
  );
};

export const Arrow: React.FC<{x: number; y: number; delay: number; frame: number; total: number; label?: string}> = ({x, y, delay, frame, total, label}) => {
  const p = ease(interpolate(frame, [total * delay, total * (delay + 0.1)], [0, 1], clamp));
  return (
    <g transform={`translate(${x} ${y}) scale(${p})`} opacity={p}>
      <path d="M0 0 H158 M158 0 l-28 -20 M158 0 l-28 20" stroke="#FFE7B0" strokeWidth={15} opacity={0.35} strokeLinecap="round" fill="none" />
      <path d="M0 0 H158 M158 0 l-28 -20 M158 0 l-28 20" stroke={INK} strokeWidth={8} strokeLinecap="round" fill="none" />
      {label ? (
        <g>
          <rect x={-8} y={-58} width={label.length * 44 + 30} height={52} rx={10} fill="#F6EBD2" stroke={INK} strokeWidth={4} />
          <text x={8} y={-20} fontSize={38} fontWeight={800} fill={INK}>{label}</text>
        </g>
      ) : null}
    </g>
  );
};
