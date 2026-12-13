import React from 'react';
import {interpolate} from 'remotion';

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const ease = (p: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
const frac = (x: number) => x - Math.floor(x);
const rnd = (i: number, s = 0) => frac(Math.sin(i * 12.9898 + s * 78.233) * 43758.5453);
const INK = '#243027';

type P = {a: string; b: string; c: string; glow: string; dark: string; mid: string};
const PAL: Record<number, P> = {
  1: {a: '#F6E3B8', b: '#E7D2A0', c: '#C7D8C6', glow: '#FFD98A', dark: '#335744', mid: '#6F9C7C'},
  2: {a: '#D7EAF0', b: '#E4EFE2', c: '#BFDCCB', glow: '#FFEAAE', dark: '#2F5747', mid: '#6F9E7E'},
  3: {a: '#AEBCCB', b: '#CCD4CE', c: '#9DB2AA', glow: '#DCE6E2', dark: '#27463C', mid: '#547B66'},
  4: {a: '#DDA87E', b: '#E7C39A', c: '#C5A98B', glow: '#FFA660', dark: '#3A4C3C', mid: '#778566'},
  5: {a: '#72809F', b: '#A68EA6', c: '#C7A48C', glow: '#E88B68', dark: '#263C42', mid: '#536A72'},
};

const Frame: React.FC<{children: React.ReactNode; defs?: React.ReactNode; tint?: string}> = ({children, defs, tint}) => (
  <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
    <defs>
      <radialGradient id="ad-vig"><stop offset="55%" stopColor="#0B1410" stopOpacity={0} /><stop offset="100%" stopColor="#0B1410" stopOpacity={0.45} /></radialGradient>
      {defs}
    </defs>
    {children}
    {tint ? <rect width={1920} height={1080} fill={tint} opacity={0.07} /> : null}
    <rect width={1920} height={1080} fill="url(#ad-vig)" />
  </svg>
);

const PineShape: React.FC<{x: number; y: number; s: number; color: string; o?: number}> = ({x, y, s, color, o = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <rect x={-8} y={-36} width={16} height={52} fill="#4A3828" />
    <path d="M0 -196 L66 -66 L32 -66 L88 18 L-88 18 L-32 -66 L-66 -66 Z" fill={color} />
    <path d="M0 -196 L0 18 L-88 18 L-32 -66 L-66 -66 Z" fill="#0A1710" opacity={0.14} />
  </g>
);

const PineBand: React.FC<{y: number; color: string; count: number; seed: number; scale: number; o?: number}> = ({y, color, count, seed, scale, o = 1}) => (
  <g>
    {Array.from({length: count}).map((_, i) => (
      <PineShape key={i} x={(i * 167 + seed * 83) % 2100 - 90} y={y + (i % 3) * 14} s={scale * (0.7 + rnd(i, seed) * 0.6)} color={color} o={o} />
    ))}
  </g>
);

const Dust: React.FC<{frame: number; total: number; glow: string; n?: number}> = ({frame, total, glow, n = 28}) => {
  const p = frame / Math.max(1, total);
  return (
    <g>
      {Array.from({length: n}).map((_, i) => (
        <circle key={i} cx={rnd(i, 7) * 1920 + Math.sin(p * 5 + i) * 16} cy={180 + rnd(i, 8) * 780 - p * 70} r={2 + rnd(i, 9) * 3.4} fill={glow} opacity={0.3 + 0.3 * Math.abs(Math.sin(p * 6 + i))} />
      ))}
    </g>
  );
};

const Sky: React.FC<{pal: P; sunX?: number; sunY?: number; clouds?: number}> = ({pal, sunX = 1420, sunY = 260, clouds = 7}) => (
  <g>
    <rect width={1920} height={1080} fill={pal.a} />
    <rect y={340} width={1920} height={740} fill={pal.b} opacity={0.75} />
    <circle cx={sunX} cy={sunY} r={420} fill={pal.glow} opacity={0.16} />
    <circle cx={sunX} cy={sunY} r={74} fill="#FFF4CE" opacity={0.9} />
    {Array.from({length: clouds}).map((_, i) => (
      <ellipse key={i} cx={rnd(i, 2) * 2100 - 100} cy={120 + rnd(i, 3) * 320} rx={150 + rnd(i, 4) * 120} ry={34 + rnd(i, 5) * 26} fill="#FFFDF4" opacity={0.28} />
    ))}
  </g>
);

const Ground: React.FC<{pal: P; y?: number}> = ({pal, y = 830}) => (
  <g>
    <rect y={y} width={1920} height={1080 - y} fill={pal.mid} opacity={0.55} />
    <path d={`M0 ${y} Q480 ${y - 18} 960 ${y + 4} T1920 ${y - 6} V1080 H0 Z`} fill={pal.dark} opacity={0.34} />
  </g>
);

// 1. 微距特写：罐子占据右半，浅景深光斑，背景虚化的松林几层
const HookScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  return (
    <Frame tint="rgba(255,200,120,1)">
      <Sky pal={pal} sunX={1560} sunY={200} clouds={4} />
      <PineBand y={760} color={pal.mid} count={12} seed={2} scale={1.5} o={0.42} />
      <PineBand y={820} color={pal.dark} count={8} seed={5} scale={1.9} o={0.3} />
      <Ground pal={pal} y={880} />
      <ellipse cx={1400} cy={930} rx={360} ry={52} fill={pal.dark} opacity={0.2} />
      <g transform="translate(1400 900)">
        <path d="M-190 -220 Q-220 160 -110 210 L110 210 Q220 160 190 -220 Z" fill="#B8784F" stroke="#74452C" strokeWidth={10} />
        <path d="M-190 -220 Q-220 160 -110 210" stroke="#E3AE7C" strokeWidth={12} opacity={0.35} fill="none" />
        <ellipse cy={-220} rx={200} ry={46} fill="#8A5133" />
        <ellipse cy={-226} rx={164} ry={30} fill="#DCA874" />
        <path d="M-206 -224 Q-40 -286 128 -230" stroke="#FFE1A8" strokeWidth={10} opacity={0.4} fill="none" />
        <g transform={`translate(${p * 8} ${-6 - p * 4})`}>
          <ellipse rx={210} ry={48} fill="#A96B44" stroke="#74452C" strokeWidth={9} />
          <rect x={-50} y={-84} width={100} height={48} rx={14} fill="#8A5133" />
          <ellipse cy={-12} rx={150} ry={22} fill="#E7B784" opacity={0.45} />
        </g>
      </g>
      {Array.from({length: 12}).map((_, i) => (
        <circle key={i} cx={rnd(i, 12) * 1920} cy={rnd(i, 13) * 900} r={20 + rnd(i, 14) * 60} fill={pal.glow} opacity={0.06 + rnd(i, 15) * 0.07} />
      ))}
      <Dust frame={frame} total={total} glow={pal.glow} n={22} />
    </Frame>
  );
};

// 2. 俯视环形：森林空地从上方看，两人一罐成三角构图，蜜在环形路径上流动
const RuleScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const spin = p * 0.18;
  return (
    <Frame tint="rgba(180,230,220,1)">
      <Sky pal={pal} sunX={400} sunY={180} clouds={5} />
      <g opacity={0.7}>
        {Array.from({length: 26}).map((_, i) => {
          const a = (i / 26) * Math.PI * 2 + spin;
          const x = 960 + Math.cos(a) * (520 + rnd(i, 3) * 400);
          const y = 620 + Math.sin(a) * (260 + rnd(i, 4) * 180);
          return <PineShape key={i} x={x} y={y} s={0.6 + rnd(i, 5) * 0.5} color={pal.mid} o={0.7} />;
        })}
      </g>
      <ellipse cx={960} cy={650} rx={640} ry={330} fill={pal.dark} opacity={0.14} />
      <ellipse cx={960} cy={650} rx={520} ry={258} fill="none" stroke={pal.glow} strokeWidth={5} opacity={0.34} strokeDasharray="18 22" />
      <ellipse cx={960} cy={650} rx={330} ry={162} fill="#EFE3C0" opacity={0.36} />
      <g transform="translate(960 650)">
        <ellipse rx={110} ry={54} fill="#B8784F" stroke="#74452C" strokeWidth={8} />
        <ellipse rx={88} ry={38} fill="#E9A93C" />
        <ellipse cy={-4} rx={60} ry={20} fill="#F8CE6E" opacity={0.85} />
        {Array.from({length: 9}).map((_, i) => {
          const a = (i / 9) * Math.PI * 2 + p * 2.4;
          return <circle key={i} cx={Math.cos(a) * 300} cy={Math.sin(a) * 150} r={9} fill="#E9A93C" opacity={0.85} />;
        })}
      </g>
      <Dust frame={frame} total={total} glow={pal.glow} n={20} />
    </Frame>
  );
};

// 3. 剖面视角：罐子被纵向切开，能看到蜜层、倒入与舀出同时发生
const PaygScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const level = 0.34 + p * 0.24;
  return (
    <Frame tint="rgba(255,220,150,1)">
      <rect width={1920} height={1080} fill={pal.c} />
      <rect y={720} width={1920} height={360} fill={pal.dark} opacity={0.3} />
      <PineBand y={700} color={pal.mid} count={9} seed={9} scale={1.25} o={0.5} />
      <ellipse cx={960} cy={920} rx={440} ry={46} fill={pal.dark} opacity={0.2} />
      <g transform="translate(960 640)">
        <path d="M-260 -240 H260 L214 250 H-214 Z" fill="#B8784F" stroke="#74452C" strokeWidth={12} />
        <path d="M-208 -226 H208 L168 232 H-168 Z" fill="#7A4529" opacity={0.55} />
        <clipPath id="payg-cut"><path d="M-208 -226 H208 L168 232 H-168 Z" /></clipPath>
        <g clipPath="url(#payg-cut)">
          <rect x={-220} y={232 - level * 440} width={440} height={460} fill="#E9A93C" />
          <path d={`M-220 ${232 - level * 440} H220`} stroke="#FFE2A0" strokeWidth={10} />
          {Array.from({length: 12}).map((_, i) => (
            <circle key={i} cx={-170 + rnd(i, 21) * 340} cy={232 - level * 440 + 20 + rnd(i, 22) * (level * 400)} r={4 + rnd(i, 23) * 6} fill="#FFE7A0" opacity={0.5} />
          ))}
        </g>
        <path d="M-260 -240 H260" stroke="#8A5133" strokeWidth={22} />
        <path d="M-250 -254 H250" stroke="#DCA874" strokeWidth={8} opacity={0.6} />
        <text x={0} y={96} textAnchor="middle" fontSize={46} fontWeight={700} fill="#FFF4D6" opacity={0.85}>现收现付</text>
      </g>
      <g opacity={ease(interpolate(p, [0.12, 0.3], [0, 1], clamp))}>
        <path d="M420 120 Q520 300 700 400 Q820 470 840 520" stroke="#E9A93C" strokeWidth={12} fill="none" strokeLinecap="round" />
        {Array.from({length: 6}).map((_, i) => {
          const t = ((p * 3 + i / 6) % 1);
          const x = 420 + (840 - 420) * t + Math.sin(t * 4) * 40;
          const y = 120 + (520 - 120) * t * t;
          return <circle key={i} cx={x} cy={y} r={9} fill="#F8CE6E" />;
        })}
      </g>
      <Dust frame={frame} total={total} glow={pal.glow} n={16} />
    </Frame>
  );
};

// 4. 账本特写：斜置的巨大账本占满左半，右侧是虚化的小熊与铺子
const LedgerScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  return (
    <Frame tint="rgba(230,210,170,1)">
      <Sky pal={pal} sunX={1500} sunY={220} clouds={4} />
      <PineBand y={760} color={pal.mid} count={10} seed={11} scale={1.4} o={0.45} />
      <rect y={850} width={1920} height={230} fill="#8C633D" opacity={0.5} />
      <g transform="translate(660 560) rotate(-11)">
        <rect x={-460} y={-320} width={920} height={640} rx={18} fill="#8B623D" />
        <rect x={-440} y={-300} width={880} height={600} rx={12} fill="#F6EBD2" />
        <path d="M0 -300 V300" stroke="#C9B58D" strokeWidth={10} />
        {Array.from({length: 5}).map((_, i) => (
          <g key={i} opacity={ease(interpolate(p, [0.1 + i * 0.09, 0.22 + i * 0.09], [0, 1], clamp))}>
            <path d={`M-400 ${-240 + i * 104} H-40`} stroke="#8C7B5A" strokeWidth={11} strokeLinecap="round" />
            <path d={`M40 ${-240 + i * 104} H400`} stroke="#8C7B5A" strokeWidth={11} strokeLinecap="round" />
            <circle cx={-380} cy={-240 + i * 104} r={7} fill="#C08A46" />
          </g>
        ))}
        <circle cx={250} cy={190} r={78} fill="#E9A93C" opacity={0.22} />
      </g>
      <g transform={`translate(340 ${-260 + p * 220}) rotate(36)`} opacity={Math.min(1, p * 3)}>
        <path d="M0 0 L-24 -260 Q0 -300 20 -260 L8 0 Z" fill="#FFF9E8" stroke="#C9B58D" strokeWidth={6} />
        <path d="M-10 -250 Q2 -292 12 -256" stroke="#8C7B5A" strokeWidth={4} fill="none" />
      </g>
      <Dust frame={frame} total={total} glow={pal.glow} n={16} />
    </Frame>
  );
};

// 5. 俯视天平：从上方看天平与队列，四个剪影变两个，投影拉长
const RatioScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const gone = ease(interpolate(p, [0.42, 0.64], [0, 1], clamp));
  return (
    <Frame tint="rgba(170,210,200,1)">
      <rect width={1920} height={1080} fill={pal.c} />
      <rect width={1920} height={1080} fill={pal.a} opacity={0.25} />
      {Array.from({length: 20}).map((_, i) => (
        <ellipse key={i} cx={rnd(i, 31) * 1920} cy={rnd(i, 32) * 1080} rx={180 + rnd(i, 33) * 260} ry={90 + rnd(i, 34) * 140} fill={pal.mid} opacity={0.07} />
      ))}
      <g transform="translate(940 540)">
        <circle r={250} fill="none" stroke={pal.glow} strokeWidth={6} opacity={0.4} />
        <circle r={184} fill="none" stroke={pal.dark} strokeWidth={4} opacity={0.3} strokeDasharray="14 20" />
        <g transform={`rotate(${-12 + p * 26})`}>
          <rect x={-16} y={-260} width={32} height={520} rx={12} fill="#8B623D" />
          <rect x={-230} y={-22} width={460} height={44} rx={18} fill="#A97646" />
          <circle r={26} fill="#6C4A34" />
          <circle cx={-230} cy={0} r={92} fill="none" stroke="#8B623D" strokeWidth={14} />
          <circle cx={230} cy={0} r={92} fill="none" stroke="#8B623D" strokeWidth={14} />
          <circle cx={230} cy={0} r={62} fill="#B8784F" />
          <circle cx={230} cy={0} r={44} fill="#E9A93C" />
        </g>
        {[0, 1, 2, 3].map((i) => {
          const a = Math.PI * (0.62 + i * 0.25);
          const x = Math.cos(a) * 430;
          const y = Math.sin(a) * 330;
          const out = i < 2 ? gone : 0;
          return (
            <g key={i} transform={`translate(${x + out * 120} ${y + out * 90})`} opacity={1 - out}>
              <ellipse cy={210} rx={26} ry={120} fill={pal.dark} opacity={0.24} />
              <circle r={36} fill={INK} opacity={0.8} />
              <circle cx={-26} cy={-16} r={13} fill={INK} opacity={0.8} />
              <circle cx={26} cy={-16} r={13} fill={INK} opacity={0.8} />
              <path d="M-44 96 Q-44 -12 0 -12 Q44 -12 44 96 Z" fill={INK} opacity={0.8} />
            </g>
          );
        })}
      </g>
      <Dust frame={frame} total={total} glow={pal.glow} n={14} />
    </Frame>
  );
};

// 6. 强透视框景：树枝形成画框，小路纵深，两人向画面深处走远
const LeaveScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const walk = ease(p);
  return (
    <Frame tint="rgba(190,220,200,1)">
      <Sky pal={pal} sunX={960} sunY={340} clouds={6} />
      <PineBand y={700} color={pal.mid} count={14} seed={13} scale={1.6} o={0.62} />
      <PineBand y={760} color={pal.dark} count={10} seed={17} scale={2} o={0.5} />
      <path d="M0 1080 L760 690 L1160 690 L1920 1080 Z" fill="#D8C79A" opacity={0.9} />
      <path d="M760 690 L1160 690" stroke="#B9A67A" strokeWidth={6} />
      {Array.from({length: 12}).map((_, i) => {
        const t = i / 12;
        const y = 700 + t * 380;
        const w = 200 + t * 700;
        return <path key={i} d={`M${960 - w / 2} ${y} H${960 + w / 2}`} stroke="#B9A67A" strokeWidth={2 + t * 3} opacity={0.35} />;
      })}
      {[0, 1].map((i) => {
        const s = 0.9 - walk * 0.58;
        const y = 780 + walk * 40;
        const x = 860 + i * 170 + Math.sin(walk * 8 + i) * 10;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`} opacity={1 - walk * 0.28}>
            <ellipse cy={60} rx={46} ry={12} fill={pal.dark} opacity={0.25} />
            <circle cy={-90} r={30} fill={INK} opacity={0.82} />
            <circle cx={-21} cy={-110} r={12} fill={INK} opacity={0.82} />
            <circle cx={21} cy={-110} r={12} fill={INK} opacity={0.82} />
            <path d="M-40 50 Q-40 -48 0 -48 Q40 -48 40 50 Z" fill={INK} opacity={0.82} />
          </g>
        );
      })}
      <path d="M0 0 Q200 30 330 156 Q150 96 0 150 Z" fill={pal.dark} opacity={0.9} />
      <path d="M1920 0 Q1720 30 1590 156 Q1770 96 1920 150 Z" fill={pal.dark} opacity={0.9} />
      {Array.from({length: 14}).map((_, i) => (
        <path key={i} d={`M${40 + i * 26} ${60 + rnd(i, 41) * 130} q20 -50 40 -80 M${1880 - i * 26} ${60 + rnd(i, 42) * 130} q-20 -50 -40 -80`} stroke={pal.dark} strokeWidth={7} fill="none" opacity={0.85} />
      ))}
      <Dust frame={frame} total={total} glow={pal.glow} n={20} />
    </Frame>
  );
};

// 7. 柜台特写：账本与两只勺子，两股蜜流汇入罐中，低机位
const BossScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  return (
    <Frame tint="rgba(235,200,150,1)">
      <rect width={1920} height={1080} fill={pal.b} />
      <PineBand y={640} color={pal.mid} count={10} seed={19} scale={1.3} o={0.42} />
      <rect y={760} width={1920} height={320} fill="#A97646" />
      <rect y={760} width={1920} height={26} fill="#7A5334" />
      {Array.from({length: 12}).map((_, i) => (
        <path key={i} d={`M0 ${790 + i * 26} H1920`} stroke="#7A5334" strokeWidth={3} opacity={0.35} />
      ))}
      <g transform="translate(620 690) rotate(-8)">
        <rect x={-190} y={-120} width={380} height={240} rx={12} fill="#8B623D" />
        <rect x={-176} y={-108} width={352} height={216} rx={8} fill="#F6EBD2" />
        <path d="M0 -108 V108" stroke="#C9B58D" strokeWidth={7} />
        {[0, 1, 2].map((_, i) => (
          <path key={i} d={`M-150 ${-70 + i * 62} H-30 M30 ${-70 + i * 62} H150`} stroke="#9C8B68" strokeWidth={7} strokeLinecap="round" opacity={ease(interpolate(p, [0.12 + i * 0.1, 0.28 + i * 0.1], [0, 1], clamp))} />
        ))}
      </g>
      <g transform="translate(1480 860)">
        <ellipse rx={180} ry={30} fill={pal.dark} opacity={0.2} />
        <path d="M-140 -180 Q-158 110 -84 156 H84 Q158 110 140 -180 Z" fill="#B8784F" stroke="#74452C" strokeWidth={9} />
        <ellipse cy={-180} rx={146} ry={34} fill="#8A5133" />
        <ellipse cy={-186} rx={116} ry={24} fill="#E9A93C" />
      </g>
      {[0, 1].map((k) => (
        <g key={k} opacity={ease(interpolate(p, [0.18 + k * 0.08, 0.34 + k * 0.08], [0, 1], clamp))}>
          <path d={`M${700 + k * 130} 380 Q${900 + k * 100} 420 ${1360 + k * 40} 700`} stroke="#E9A93C" strokeWidth={k ? 9 : 13} fill="none" strokeLinecap="round" />
          {Array.from({length: 6}).map((_, i) => {
            const t = ((p * 3 + i / 6) % 1);
            const x = 700 + k * 130 + (660 - k * 90) * t;
            const y = 380 + 320 * t * t;
            return <circle key={i} cx={x} cy={y} r={8 - k * 2} fill="#F8CE6E" />;
          })}
        </g>
      ))}
      <Dust frame={frame} total={total} glow={pal.glow} n={18} />
    </Frame>
  );
};

// 8. 时间轴构图：横向刻度表示缴费空档，小孩在远端点，左冷右暖
const ChildScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const reveal = ease(interpolate(p, [0.14, 0.5], [0, 1], clamp));
  return (
    <Frame>
      <defs>
        <linearGradient id="child-sky" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={pal.a} />
          <stop offset="100%" stopColor={pal.c} />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#child-sky)" />
      <PineBand y={740} color={pal.mid} count={12} seed={23} scale={1.4} o={0.4} />
      <rect y={820} width={1920} height={260} fill={pal.dark} opacity={0.28} />
      <g>
        <path d="M160 660 H1760" stroke="#FFF6DC" strokeWidth={10} opacity={0.65} />
        {Array.from({length: 13}).map((_, i) => (
          <g key={i}>
            <path d={`M${160 + i * 133} 640 V680`} stroke="#FFF6DC" strokeWidth={5} opacity={0.7} />
            <circle cx={160 + i * 133} cy={660} r={i >= 5 && i <= 8 ? 10 : 6} fill={i >= 5 && i <= 8 ? pal.glow : '#FFF6DC'} opacity={0.85} />
          </g>
        ))}
        <rect x={825} y={638} width={400} height={44} fill={pal.glow} opacity={0.2 * reveal} />
        <text x={1025} y={620} textAnchor="middle" fontSize={40} fontWeight={800} fill={INK} opacity={reveal}>空档</text>
      </g>
      <g transform={`translate(1640 700) scale(${0.8 + p * 0.1})`}>
        <ellipse cy={90} rx={54} ry={14} fill={pal.dark} opacity={0.22} />
        <circle cy={-70} r={48} fill="#D9C3A0" />
        <circle cx={-30} cy={-94} r={18} fill="#D9C3A0" />
        <circle cx={30} cy={-94} r={18} fill="#D9C3A0" />
        <path d="M-56 76 Q-56 -22 0 -22 Q56 -22 56 76 Z" fill="#6E93A0" />
      </g>
      <g transform={`translate(300 720)`}>
        <circle cy={-70} r={44} fill={INK} opacity={0.75} />
        <path d="M-52 70 Q-52 -20 0 -20 Q52 -20 52 70 Z" fill={INK} opacity={0.75} />
        <path d="M60 -40 L180 -40" stroke={INK} strokeWidth={9} opacity={0.6} />
        <path d="M180 -40 l-22 -14 M180 -40 l-22 14" stroke={INK} strokeWidth={9} opacity={0.6} fill="none" />
      </g>
      <Dust frame={frame} total={total} glow={pal.glow} n={18} />
    </Frame>
  );
};

// 9. 三条分岔路：俯视的 Y 形分岔，三条路对应三个选择，箭头依次亮起
const ThreeScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const roads = [
    {d: 'M960 1060 Q940 760 340 520', c: '#E9A93C', at: 0.18, label: '多交'},
    {d: 'M960 1060 Q980 740 960 470', c: '#C97C1E', at: 0.44, label: '少领'},
    {d: 'M960 1060 Q1000 760 1580 520', c: '#8B623D', at: 0.7, label: '晚领'},
  ];
  return (
    <Frame tint="rgba(180,200,190,1)">
      <rect width={1920} height={1080} fill={pal.c} />
      {Array.from({length: 30}).map((_, i) => (
        <ellipse key={i} cx={rnd(i, 51) * 1920} cy={rnd(i, 52) * 1080} rx={90 + rnd(i, 53) * 170} ry={50 + rnd(i, 54) * 100} fill={pal.mid} opacity={0.08} />
      ))}
      {roads.map((r, i) => {
        const on = ease(interpolate(p, [r.at, r.at + 0.12], [0, 1], clamp));
        return (
          <g key={i}>
            <path d={r.d} stroke="#FFF4D8" strokeWidth={78} fill="none" opacity={0.5} strokeLinecap="round" />
            <path d={r.d} stroke={r.c} strokeWidth={16} fill="none" opacity={0.35 + on * 0.6} strokeLinecap="round" />
            <g transform={`translate(${i === 0 ? 300 : i === 1 ? 900 : 1520} ${i === 1 ? 400 : 460})`} opacity={on}>
              <rect x={-90} y={-52} width={180} height={70} rx={12} fill="#F6EBD2" stroke={r.c} strokeWidth={6} />
              <text x={0} y={0} textAnchor="middle" fontSize={42} fontWeight={800} fill={INK}>{r.label}</text>
            </g>
          </g>
        );
      })}
      <g transform="translate(960 1060)">
        <circle r={54} fill={pal.glow} opacity={0.28} />
        <circle r={28} fill={INK} opacity={0.8} />
      </g>
      <Dust frame={frame} total={total} glow={pal.glow} n={14} />
    </Frame>
  );
};

// 10. 货架特写：篮子和木堆构成的静物，外部一笔收入从画外流入
const FiscalScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const flow = ease(interpolate(p, [0.16, 0.38], [0, 1], clamp));
  return (
    <Frame tint="rgba(230,200,150,1)">
      <Sky pal={pal} sunX={300} sunY={220} clouds={4} />
      <g transform="translate(960 700)">
        <rect x={-720} y={-360} width={1440} height={60} fill="#7A5334" />
        <rect x={-720} y={-80} width={1440} height={46} fill="#7A5334" />
        <rect x={-720} y={220} width={1440} height={50} fill="#6B4A2F" />
        {[-560, -180, 240, 620].map((x, i) => (
          <g key={i} transform={`translate(${x} -360)`}>
            <path d="M-90 0 H90 L74 -110 H-74 Z" fill="#B58B5C" stroke="#7A5334" strokeWidth={6} />
            <path d="M-74 -110 Q0 -156 74 -110" stroke="#7A5334" strokeWidth={7} fill="none" />
            <ellipse cy={-108} rx={62} ry={16} fill="#DCC08A" opacity={0.7} />
          </g>
        ))}
        {[-400, 380].map((x, i) => (
          <g key={i} transform={`translate(${x} -80)`}>
            {[0, 1, 2].map((_, j) => (
              <rect key={j} x={-86 + j * 12} y={-32 - j * 16} width={160} height={30} rx={12} fill="#8B623D" stroke="#6B4A2F" strokeWidth={5} />
            ))}
          </g>
        ))}
      </g>
      <g transform="translate(1600 880)">
        <ellipse rx={150} ry={26} fill={pal.dark} opacity={0.2} />
        <path d="M-120 -150 Q-140 90 -70 130 H70 Q140 90 120 -150 Z" fill="#B8784F" stroke="#74452C" strokeWidth={9} />
        <ellipse cy={-150} rx={124} ry={30} fill="#8A5133" />
        <ellipse cy={-156} rx={96} ry={22} fill="#E9A93C" />
      </g>
      <g opacity={flow}>
        <path d="M-40 240 Q500 120 1480 720" stroke="#E9A93C" strokeWidth={14} fill="none" strokeLinecap="round" opacity={0.6} />
        {Array.from({length: 8}).map((_, i) => {
          const t = ((p * 2.6 + i / 8) % 1);
          const x = -40 + 1520 * t;
          const y = 240 + 480 * t * t;
          return <circle key={i} cx={x} cy={y} r={8} fill="#F8CE6E" />;
        })}
      </g>
      <Dust frame={frame} total={total} glow={pal.glow} n={16} />
    </Frame>
  );
};

// 11. 逆光劳作：工人扛着更大的蜜罐，蜜面上升，强烈的背光与光束
const OutputScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const rise = 0.3 + p * 0.55;
  return (
    <Frame tint="rgba(255,210,140,1)">
      <Sky pal={pal} sunX={1500} sunY={300} clouds={5} />
      <PineBand y={760} color={pal.mid} count={14} seed={27} scale={1.5} o={0.5} />
      <PineBand y={820} color={pal.dark} count={9} seed={29} scale={2} o={0.4} />
      <rect y={870} width={1920} height={210} fill={pal.dark} opacity={0.3} />
      <circle cx={1500} cy={300} r={160} fill={pal.glow} opacity={0.24 + p * 0.12} />
      {Array.from({length: 7}).map((_, i) => {
        const a = (0.5 + i * 0.13) * Math.PI;
        const dx = Math.cos(a) * 1500;
        const dy = Math.sin(a) * 1500;
        return <polygon key={i} points={`1500,300 ${1500 + dx - 60},${300 + dy} ${1500 + dx + 60},${300 + dy}`} fill={pal.glow} opacity={0.06} />;
      })}
      <g transform="translate(1080 840)">
        <ellipse rx={220} ry={34} fill={pal.dark} opacity={0.22} />
        <path d="M-150 -230 Q-170 120 -90 170 H90 Q170 120 150 -230 Z" fill="#B8784F" stroke="#74452C" strokeWidth={10} />
        <clipPath id="out-cut"><path d="M-140 -220 Q-158 110 -84 158 H84 Q158 110 140 -220 Z" /></clipPath>
        <g clipPath="url(#out-cut)">
          <rect x={-160} y={158 - rise * 370} width={320} height={390} fill="#E9A93C" />
          <path d={`M-160 ${158 - rise * 370} H160`} stroke="#FFE2A0" strokeWidth={9} />
        </g>
        <ellipse cy={-230} rx={156} ry={36} fill="#8A5133" />
      </g>
      <g transform={`translate(560 ${760 - p * 12})`}>
        <ellipse cy={80} rx={74} ry={16} fill={pal.dark} opacity={0.25} />
        <circle cy={-150} r={62} fill="#5A4230" opacity={0.85} />
        <path d="M-84 60 Q-84 -88 0 -88 Q84 -88 84 60 Z" fill="#A44E32" opacity={0.9} />
        <rect x={84} y={-30} width={18} height={104} rx={8} fill="#6B4A2F" />
        <path d="M92 -34 l40 -18 l-40 -10 Z" fill="#C9B58D" />
        <ellipse cx={-40} cy={-40} rx={54} ry={30} fill="#B8784F" opacity={0.9} />
      </g>
      <Dust frame={frame} total={total} glow={pal.glow} n={26} />
    </Frame>
  );
};

// 12. 极简对比：大罐与小罐并置，大量留白，浅景深阴影
const SmallScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const appear = ease(interpolate(p, [0.3, 0.55], [0, 1], clamp));
  return (
    <Frame>
      <rect width={1920} height={1080} fill={pal.a} />
      <rect y={700} width={1920} height={380} fill={pal.b} opacity={0.5} />
      <ellipse cx={640} cy={880} rx={320} ry={40} fill={pal.dark} opacity={0.13} />
      <ellipse cx={1420} cy={914} rx={160} ry={22} fill={pal.dark} opacity={0.13} />
      <g transform="translate(640 840)">
        <path d="M-200 -260 Q-224 130 -116 190 H116 Q224 130 200 -260 Z" fill="#B8784F" stroke="#74452C" strokeWidth={10} />
        <ellipse cy={-260} rx={206} ry={44} fill="#8A5133" />
        <ellipse cy={-266} rx={170} ry={30} fill="#DCA874" />
        <path d="M-186 120 Q-80 156 0 150 Q100 158 186 120" stroke="#E9A93C" strokeWidth={12} opacity={0.5} fill="none" />
      </g>
      <g transform={`translate(1420 890) scale(${0.35 + appear * 0.25})`} opacity={appear}>
        <path d="M-200 -260 Q-224 130 -116 190 H116 Q224 130 200 -260 Z" fill="#C98C5F" stroke="#74452C" strokeWidth={12} />
        <ellipse cy={-260} rx={206} ry={44} fill="#8A5133" />
        <ellipse cy={-266} rx={170} ry={30} fill="#F8CE6E" />
      </g>
      <path d="M840 700 H1220" stroke={INK} strokeWidth={5} strokeDasharray="14 14" opacity={0.4 * appear} />
      <text x={1030} y={664} textAnchor="middle" fontSize={38} fontWeight={700} fill={INK} opacity={0.7 * appear}>自己另攒</text>
      <Dust frame={frame} total={total} glow={pal.glow} n={12} />
    </Frame>
  );
};

// 13. 黄昏空镜：极远景、浅罐、孤独的小身影，大量留白与长投影
const AskScene: React.FC<{frame: number; total: number; pal: P}> = ({frame, total, pal}) => {
  const p = frame / Math.max(1, total);
  const fade = ease(interpolate(p, [0.55, 0.95], [0, 1], clamp));
  return (
    <Frame>
      <defs>
        <linearGradient id="ask-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.a} />
          <stop offset="60%" stopColor={pal.b} />
          <stop offset="100%" stopColor={pal.c} />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#ask-sky)" />
      <circle cx={1430} cy={690} r={96} fill="#FFD9A6" opacity={0.85} />
      <circle cx={1430} cy={690} r={380} fill={pal.glow} opacity={0.18} />
      <path d="M0 800 L280 660 L520 770 L820 640 L1120 780 L1440 660 L1720 780 L1920 720 V1080 H0 Z" fill={pal.dark} opacity={0.28} />
      <PineBand y={820} color={pal.mid} count={16} seed={31} scale={1.5} o={0.4} />
      <PineBand y={880} color={pal.dark} count={11} seed={37} scale={1.9} o={0.45} />
      <rect y={930} width={1920} height={150} fill={pal.dark} opacity={0.32} />
      <g transform="translate(1480 940)">
        <ellipse cx={-40} cy={30} rx={190} ry={18} fill={pal.dark} opacity={0.3} />
        <path d="M-120 -130 Q-138 90 -70 130 H70 Q138 90 120 -130 Z" fill="#9C6547" stroke="#5E3A28" strokeWidth={8} />
        <ellipse cy={-130} rx={124} ry={30} fill="#6E4128" />
        <ellipse cy={-136} rx={96} ry={22} fill="#C97C1E" opacity={0.9} />
        <path d="M-96 96 Q0 124 96 96" stroke="#E9A93C" strokeWidth={10} opacity={0.55} fill="none" />
      </g>
      <g transform={`translate(620 880) scale(${0.9 - fade * 0.08})`}>
        <ellipse cy={70} rx={48} ry={12} fill={pal.dark} opacity={0.28} />
        <circle cy={-70} r={42} fill="#D9C3A0" />
        <circle cx={-26} cy={-92} r={15} fill="#D9C3A0" />
        <circle cx={26} cy={-92} r={15} fill="#D9C3A0" />
        <path d="M-50 60 Q-50 -22 0 -22 Q50 -22 50 60 Z" fill="#5E7E8A" />
        <path d="M70 60 L470 210" stroke={pal.dark} strokeWidth={16} opacity={0.24} />
      </g>
      {Array.from({length: 22}).map((_, i) => (
        <circle key={i} cx={rnd(i, 61) * 1920} cy={rnd(i, 62) * 980} r={2 + rnd(i, 63) * 3} fill={pal.glow} opacity={0.2 + 0.25 * Math.abs(Math.sin(p * 5 + i))} />
      ))}
    </Frame>
  );
};

const SCENES: Record<string, React.FC<{frame: number; total: number; pal: P}>> = {
  hook: HookScene,
  rule: RuleScene,
  payg: PaygScene,
  illusion: LedgerScene,
  ratio: RatioScene,
  leave: LeaveScene,
  boss: BossScene,
  child: ChildScene,
  three: ThreeScene,
  fiscal: FiscalScene,
  output: OutputScene,
  small: SmallScene,
  ask: AskScene,
};

export const AdScene: React.FC<{id: string; act: number; frame: number; total: number}> = ({id, act, frame, total}) => {
  const Scene = SCENES[id] ?? HookScene;
  return <Scene frame={frame} total={total} pal={PAL[act] ?? PAL[1]} />;
};
