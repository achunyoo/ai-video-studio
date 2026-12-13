import React from 'react';
import type {PlateProps} from './plates';

const INK = '#14181F';
const PAPER = '#F1EDE2';
const PANEL = '#FAF7EF';

const Svg: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0}}>
    {children}
  </svg>
);

const crowd = (items: [number, number, number][], fill = '#22282E') =>
  items.map(([x, y, sc], i) => (
    <g key={i} transform={`translate(${x} ${y}) scale(${sc})`} fill={fill}>
      <circle cx={0} cy={-96} r={22} />
      <path d="M-26 -74 Q0 -86 26 -74 L32 40 L-32 40 Z" />
      <path d="M-32 46 L-18 130 L-4 130 L-6 46 Z M32 46 L18 130 L4 130 L6 46 Z" />
    </g>
  ));

export const TradingPlate: React.FC<PlateProps> = ({p = 0, danger = false}) => (
  <Svg>
    <defs>
      <linearGradient id="tr-room" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0E1319" />
        <stop offset="60%" stopColor="#1A2028" />
        <stop offset="100%" stopColor="#242B33" />
      </linearGradient>
      <linearGradient id="tr-screen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={danger ? '#5C1F19' : '#12303C'} />
        <stop offset="100%" stopColor={danger ? '#3A1410' : '#0B2029'} />
      </linearGradient>
      <linearGradient id="tr-beam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#DFE9EE" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#DFE9EE" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#tr-room)" />
    <g opacity={0.5} stroke="#3D4750" strokeWidth={2}>
      {Array.from({length: 14}).map((_, i) => (
        <path key={i} d={`M${i * 150} 0 L${-160 + i * 150} 1080`} />
      ))}
    </g>

    <g transform={`translate(${-p * 20} 0)`}>
      <path d="M240 640 Q960 290 1680 640 L1680 700 Q960 360 240 700 Z" fill="url(#tr-screen)" stroke="#0A0E13" strokeWidth={10} />
      <g opacity={0.9}>
        {Array.from({length: 46}).map((_, i) => {
          const x = 330 + i * 28;
          const t = i / 46;
          const arc = Math.sin(Math.PI * t);
          const base = 660 - arc * 200;
          const h = 26 + ((i * 37) % 90);
          const up = i % 3 !== 1;
          return (
            <rect
              key={i}
              x={x}
              y={base - (up ? h : 0)}
              width={12}
              height={h}
              fill={up ? (danger ? '#E4785F' : '#7FB0C4') : '#D9A05B'}
              opacity={0.35 + 0.5 * rampLocal(i)}
            />
          );
        })}
      </g>
      <g opacity={0.2} stroke="#FFFFFF" strokeWidth={2}>
        <path d="M300 620 H1620 M300 560 H1620" />
      </g>
    </g>

    <g opacity={0.5}>
      <path d="M240 0 L520 0 L700 700 L420 700 Z" fill="url(#tr-beam)" />
      <path d="M1180 0 L1400 0 L1320 700 L1100 700 Z" fill="url(#tr-beam)" />
    </g>

    <g fill="#0A0F14">
      {[300, 660, 1020, 1380].map((x, i) => (
        <g key={i} transform={`translate(${x} 800)`}>
          <rect x={-120} y={0} width={240} height={18} rx={6} fill="#2A323B" />
          <rect x={-96} y={-120} width={192} height={112} rx={6} fill="#111820" stroke="#39434D" strokeWidth={4} />
          <rect x={-82} y={-104} width={164} height={80} fill={danger ? '#7A2C22' : '#1B3A46'} opacity={0.85} />
          <g opacity={0.5} stroke={danger ? '#E4785F' : '#8FC2D4'} strokeWidth={3}>
            <path d="M-74 -76 H70 M-74 -56 H40 M-74 -36 H60" />
          </g>
          <path d="M-60 18 L-70 160 L-40 160 L-30 18 Z" fill="#0A0F14" />
          <path d="M60 18 L70 160 L40 160 L30 18 Z" fill="#0A0F14" />
        </g>
      ))}
    </g>
    <rect x={0} y={960} width={1920} height={120} fill="#080C10" opacity={0.7} />
  </Svg>
);

const rampLocal = (i: number) => 0.2 + ((i * 13) % 7) / 10;

export const MachinePlate: React.FC<PlateProps> = ({p = 0, accent = '#2F6F9F'}) => (
  <Svg>
    <defs>
      <linearGradient id="mc-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#BFC4C0" />
        <stop offset="100%" stopColor="#9AA09B" />
      </linearGradient>
      <pattern id="mc-stripe" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="60" height="60" fill="#F0C64F" />
        <rect width="30" height="60" fill="#1B2026" />
      </pattern>
    </defs>
    <rect width={1920} height={1080} fill="url(#mc-wall)" />
    <g opacity={0.35} stroke="#7E857F" strokeWidth={3}>
      <path d="M0 200 H1920 M0 420 H1920 M0 640 H1920" />
      <path d="M320 0 V760 M760 0 V760 M1200 0 V760 M1640 0 V760" />
    </g>

    <g transform={`translate(${-p * 26} 0)`}>
      <rect x={0} y={700} width={1920} height={90} fill="url(#mc-stripe)" opacity={0.9} />
      <rect x={0} y={790} width={1920} height={290} fill="#6F746F" />
      <g stroke="#565B57" strokeWidth={4}>
        <path d="M0 860 H1920 M0 930 H1920 M0 1000 H1920" />
      </g>

      <path d="M180 260 H700 L660 620 H240 Z" fill="#8A908B" stroke={INK} strokeWidth={9} />
      <path d="M240 620 H660 L700 700 H200 Z" fill="#6E746F" stroke={INK} strokeWidth={9} />
      <rect x={300} y={320} width={300} height={24} fill={INK} opacity={0.4} />
      <rect x={300} y={370} width={220} height={24} fill={INK} opacity={0.3} />
      <path d="M200 700 L760 700" stroke={INK} strokeWidth={10} />

      <g>
        <rect x={760} y={680} width={900} height={54} rx={10} fill="#2E3439" stroke={INK} strokeWidth={7} />
        {Array.from({length: 12}).map((_, i) => (
          <circle key={i} cx={800 + i * 74} cy={707} r={18} fill="#5C6469" stroke="#22282D" strokeWidth={4} />
        ))}
        {Array.from({length: 9}).map((_, i) => (
          <rect key={i} x={790 + i * 76} y={596} width={56} height={78} fill={i < 4 ? PANEL : '#D9CDB4'} stroke={INK} strokeWidth={5} transform={`rotate(${i < 4 ? -3 : 2} ${818 + i * 76} ${635})`} />
        ))}
      </g>

      <g transform="translate(980 380)">
        <rect x={-70} y={0} width={140} height={260} fill="#474D52" stroke={INK} strokeWidth={7} />
        <path d="M-90 260 L90 260 L60 320 L-60 320 Z" fill="#B7BCB7" stroke={INK} strokeWidth={7} />
        <rect x={-30} y={-60} width={60} height={60} fill={accent} stroke={INK} strokeWidth={6} />
        <path d="M0 -60 V-110" stroke={INK} strokeWidth={9} />
      </g>
    </g>

    <g opacity={0.55} stroke="#F3EBD7" strokeWidth={4}>
      <path d="M1420 0 L1560 0 L1660 760 L1500 760 Z" fill="#FFF6DF" opacity={0.16} stroke="none" />
    </g>
  </Svg>
);

export const ArchivePlate: React.FC<PlateProps> = ({p = 0}) => (
  <Svg>
    <defs>
      <linearGradient id="ar-dark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#2D343A" />
        <stop offset="60%" stopColor="#3C444B" />
        <stop offset="100%" stopColor="#232A2F" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#ar-dark)" />
    <g transform={`translate(${-p * 18} 0)`} stroke="#20262B" strokeWidth={6}>
      {Array.from({length: 5}).map((_, i) => (
        <g key={i}>
          <rect x={80 + i * 372} y={150} width={330} height={720} fill="#2A3137" />
          <rect x={80 + i * 372} y={330} width={330} height={14} fill="#1A2024" />
          <rect x={80 + i * 372} y={510} width={330} height={14} fill="#1A2024" />
          <rect x={80 + i * 372} y={690} width={330} height={14} fill="#1A2024" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4].map((c) => {
              const h = 130 - ((i + r + c) % 3) * 18;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={96 + i * 372 + c * 58}
                  y={330 + r * 180 - h}
                  width={46}
                  height={h}
                  fill={['#C6B896', '#B4A88C', '#D2C7A9', '#9E957F'][(i + c) % 4]}
                  opacity={0.55}
                />
              );
            })
          )}
        </g>
      ))}
    </g>
    <rect x={0} y={0} width={1920} height={1080} fill="#0B0F12" opacity={0.28} />
    <g>
      <rect x={0} y={870} width={1920} height={210} fill="#2B3136" />
      <path d="M0 870 H1920" stroke="#171C20" strokeWidth={8} />
      <rect x={640} y={560} width={640} height={360} fill="#3B4147" stroke="#22282C" strokeWidth={7} />
      <rect x={700} y={520} width={520} height={70} rx={10} fill="#E9DFC6" opacity={0.9} transform="rotate(-2 960 555)" />
    </g>
    <g>
      <path d="M960 380 L820 520 L960 660 L1100 520 Z" fill="#F6E9C4" opacity={0.18} />
      <circle cx={960} cy={400} r={26} fill="#F3E2B0" />
      <path d="M934 400 H986" stroke="#2B3136" strokeWidth={12} />
    </g>
  </Svg>
);

export const NightTablePlate: React.FC<PlateProps> = ({p = 0}) => (
  <Svg>
    <defs>
      <radialGradient id="nt-lamp" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stopColor="#FFE9B8" stopOpacity="0.95" />
        <stop offset="55%" stopColor="#F4C97E" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#F4C97E" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="nt-room" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1A1C22" />
        <stop offset="100%" stopColor="#2B2A2C" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#nt-room)" />
    <g opacity={0.5}>
      <rect x={0} y={0} width={1920} height={470} fill="#14161B" />
      <path d="M0 470 H1920" stroke="#0D0F12" strokeWidth={8} />
    </g>
    <g>
      <rect x={1180} y={90} width={620} height={380} fill="#101720" stroke="#2A3038" strokeWidth={8} />
      {Array.from({length: 18}).map((_, i) => (
        <rect
          key={i}
          x={1204 + ((i * 53) % 560)}
          y={140 + ((i * 71) % 290)}
          width={22}
          height={16}
          fill={i % 3 === 0 ? '#F0C674' : '#8FA9B8'}
          opacity={0.4}
        />
      ))}
      <path d="M1180 90 L1800 90" stroke="#3A4149" strokeWidth={10} />
      <path d="M1490 90 V470" stroke="#2A3038" strokeWidth={7} />
      <path d="M1180 280 H1800" stroke="#2A3038" strokeWidth={7} />
    </g>

    <g transform={`translate(${-p * 20} 0)`}>
      <ellipse cx={700} cy={760} rx={720} ry={300} fill="url(#nt-lamp)" opacity={0.8} />
      <rect x={0} y={700} width={1920} height={380} fill="#5E4B36" />
      <path d="M0 700 H1920" stroke="#3A2E21" strokeWidth={10} />
      <g opacity={0.55} stroke="#473827" strokeWidth={3}>
        <path d="M0 800 H1920 M0 900 H1920 M0 1000 H1920" />
      </g>
      <g transform="rotate(-3 640 820)">
        <rect x={420} y={770} width={430} height={250} fill="#F3E9D0" stroke="#2A251C" strokeWidth={5} />
        <g opacity={0.45} fill="#6E6455">
          <rect x={456} y={812} width={200} height={14} />
          <rect x={456} y={846} width={330} height={10} />
          <rect x={456} y={874} width={300} height={10} />
          <rect x={456} y={902} width={240} height={10} />
        </g>
        <text x={470} y={990} fontSize={34} fontWeight={800} fill="#B03A2E">
          ¥ 6,800
        </text>
      </g>
      <g>
        <rect x={960} y={760} width={190} height={120} rx={14} fill="#2B3036" stroke="#171B1F" strokeWidth={5} />
        <rect x={984} y={784} width={142} height={52} fill="#9FB6AE" opacity={0.7} />
        {Array.from({length: 9}).map((_, i) => (
          <rect key={i} x={988 + i * 16} y={800} width={9} height={16} fill="#1B2228" opacity={0.7} transform={`rotate(${i * 3 - 12} ${992 + i * 16} 808)`} />
        ))}
      </g>
      <g fill="#E7DCC4">
        <ellipse cx={1440} cy={880} rx={86} ry={26} />
        <ellipse cx={1440} cy={872} rx={66} ry={16} fill="#C9BD9F" />
        <ellipse cx={1640} cy={920} rx={80} ry={24} />
        <ellipse cx={1640} cy={912} rx={60} ry={14} fill="#C9BD9F" />
      </g>
      <g>
        <path d="M900 560 L780 760 L1000 760 Z" fill="#F7E4B4" opacity={0.14} />
        <rect x={906} y={520} width={18} height={220} fill="#1B2025" />
        <path d="M840 520 Q915 470 990 520 L960 560 L870 560 Z" fill="#20262C" />
        <circle cx={915} cy={540} r={22} fill="#FFEBBB" />
      </g>
    </g>
  </Svg>
);

export const DoorPlate: React.FC<PlateProps> = ({p = 0, danger = true}) => (
  <Svg>
    <defs>
      <linearGradient id="door-hall" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#3A3F44" />
        <stop offset="100%" stopColor="#22262A" />
      </linearGradient>
      <radialGradient id="door-glow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stopColor="#FFE1A8" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#FFE1A8" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#door-hall)" />
    <g opacity={0.4} stroke="#4A5055" strokeWidth={3}>
      <path d="M0 220 L1920 120 M0 520 L1920 460 M0 820 L1920 780" />
      <path d="M0 0 L300 1080 M420 0 L700 1080" />
    </g>
    <g transform={`translate(${-p * 30} 0)`}>
      <rect x={560} y={80} width={740} height={920} fill="#4C5257" stroke="#191D21" strokeWidth={16} />
      <rect x={604} y={124} width={652} height={832} fill="#575D62" stroke="#2A2F34" strokeWidth={6} />
      <rect x={640} y={160} width={580} height={300} fill="#4A5056" stroke="#2A2F34" strokeWidth={5} />
      <rect x={640} y={500} width={580} height={420} fill="#4A5056" stroke="#2A2F34" strokeWidth={5} />
      <rect x={1120} y={560} width={34} height={110} rx={12} fill="#C8B27A" />
      <g transform="rotate(-4 900 400)">
        <rect x={760} y={280} width={270} height={360} fill="#EFE4C8" stroke="#23272B" strokeWidth={5} />
        <g fill="#8C8574">
          <rect x={790} y={320} width={150} height={18} />
          <rect x={790} y={356} width={210} height={11} />
          <rect x={790} y={382} width={190} height={11} />
          <rect x={790} y={408} width={200} height={11} />
          <rect x={790} y={470} width={120} height={60} />
        </g>
      </g>
      <g opacity={0.85}>
        <rect x={820} y={960} width={240} height={18} fill="#FFD58A" />
        <ellipse cx={940} cy={1000} rx={330} ry={70} fill="url(#door-glow)" />
      </g>
    </g>
    <rect x={0} y={980} width={1920} height={100} fill="#15181B" />
  </Svg>
);

export const QueuePlate: React.FC<PlateProps> = ({p = 0, danger = false}) => (
  <Svg>
    <defs>
      <linearGradient id="q-fog" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={danger ? '#BFA096' : '#C6CFD0'} />
        <stop offset="52%" stopColor="#D9D1BC" />
        <stop offset="100%" stopColor="#EDE4CC" />
      </linearGradient>
      <linearGradient id="q-facade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#B6AB92" />
        <stop offset="100%" stopColor="#9C917A" />
      </linearGradient>
      <linearGradient id="q-door" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6E8790" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#3D4C52" stopOpacity="0.9" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#q-fog)" />

    <g transform={`translate(${-p * 14} 0)`}>
      <rect x={0} y={80} width={1920} height={640} fill="url(#q-facade)" />
      <rect x={0} y={80} width={1920} height={54} fill="#3B4146" />
      <g stroke="#A79B82" strokeWidth={3} opacity={0.55}>
        <path d="M0 260 H1920 M0 420 H1920 M0 580 H1920" />
        <path d="M240 134 V720 M640 134 V720 M1280 134 V720 M1680 134 V720" />
      </g>

      <g>
        <rect x={700} y={210} width={520} height={510} fill="#2E3438" stroke="#15191C" strokeWidth={8} />
        <rect x={724} y={234} width={472} height={462} fill="url(#q-door)" />
        <g stroke="#8FA6AD" strokeWidth={6} opacity={0.45}>
          <path d="M960 234 V696" />
          <path d="M724 470 H1196" />
        </g>
        <path d="M960 234 V696" stroke="#15191C" strokeWidth={10} />
        <rect x={700} y={210} width={520} height={40} fill="#15191C" />
      </g>

      <g>
        <rect x={1210} y={180} width={360} height={180} fill="#20262B" stroke="#0E1215" strokeWidth={8} />
        <rect x={1232} y={202} width={316} height={136} fill="#10151A" />
      </g>

      <g>
        <rect x={340} y={300} width={280} height={420} fill="#3A4247" stroke="#1A1F22" strokeWidth={7} />
        <rect x={364} y={324} width={232} height={372} fill="#7C949C" opacity={0.45} />
        <g fill="#2A3034" opacity={0.65}>
          <rect x={392} y={392} width={176} height={14} />
          <rect x={392} y={430} width={120} height={10} />
        </g>
      </g>

      <rect x={0} y={720} width={1920} height={360} fill="#CFC5AC" />
      <path d="M0 720 H1920" stroke="#3A4044" strokeWidth={7} />
      <g stroke="#B0A38B" strokeWidth={3} opacity={0.6}>
        <path d="M0 800 H1920 M0 900 H1920 M0 1000 H1920" />
        <path d="M240 720 L60 1080 M780 720 L700 1080 M1320 720 L1380 1080 M1860 720 L1920 1080" />
      </g>

      <g stroke="#2B3034" strokeWidth={5} fill="none" opacity={0.8}>
        <path d="M60 760 V930" />
        <path d="M1320 760 V930" />
        <path d="M1380 760 V930" />
        <path d="M60 780 Q120 860 180 806" stroke="#8E2F28" strokeWidth={8} />
        <path d="M1320 780 Q1380 860 1440 806" stroke="#8E2F28" strokeWidth={8} />
      </g>
    </g>

    <g fill="#1E2429">
      {[
        [90, 1084, 2.3], [250, 1046, 2.05], [400, 1012, 1.85], [540, 986, 1.66],
        [670, 962, 1.5], [790, 944, 1.36], [900, 928, 1.24], [1002, 916, 1.14], [1098, 906, 1.06],
      ].map(([x, y, sc], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}>
          <circle cx={0} cy={-96} r={23} />
          <path d="M-27 -74 Q0 -87 27 -74 L33 42 L-33 42 Z" />
          <path d="M-33 48 L-19 130 L-4 130 L-6 48 Z M33 48 L19 130 L4 130 L6 48 Z" />
        </g>
      ))}
    </g>

    <g filter="url(#q-blur)" opacity={0.4} fill="#F4EEDD">
      <rect x={-60} y={806} width={420} height={46} rx={23} />
      <rect x={1150} y={760} width={860} height={50} rx={25} />
    </g>
    <defs>
      <filter id="q-blur"><feGaussianBlur stdDeviation="20" /></filter>
    </defs>
  </Svg>
);

export const ShutterPlate: React.FC<PlateProps> = ({p = 0}) => (
  <Svg>
    <defs>
      <linearGradient id="sh-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#6F6A5E" />
        <stop offset="100%" stopColor="#4B473E" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#sh-wall)" />
    <g opacity={0.45} stroke="#575248" strokeWidth={4}>
      {Array.from({length: 18}).map((_, i) => (
        <path key={i} d={`M0 ${i * 64} H1920`} />
      ))}
    </g>
    <g transform={`translate(${-p * 24} 0)`}>
      <rect x={240} y={80} width={1440} height={90} fill="#2C2F31" />
      <text x={286} y={142} fontSize={40} fill="#D9CFB4" letterSpacing={8}>
        CREDIT CITY BANK
      </text>
      <rect x={240} y={170} width={1440} height={760} fill="#15181A" opacity={0.55} />
      <g>
        {Array.from({length: 13}).map((_, i) => {
          const top = 170 + i * 32;
          return <rect key={i} x={240} y={top} width={1440} height={26} fill="#8A8F8C" stroke="#3D4245" strokeWidth={3} />;
        })}
      </g>
      <rect x={240} y={170 + 13 * 32} width={1440} height={760 - 13 * 32} fill="#3F464A" opacity={0.5} />
      <rect x={240} y={560} width={1440} height={370} fill="#0F1214" opacity={0.6} />
      <g opacity={0.75}>
        <rect x={300} y={620} width={1320} height={10} fill="#0A0D0F" />
        <rect x={300} y={700} width={1320} height={10} fill="#0A0D0F" />
        <rect x={300} y={780} width={1320} height={10} fill="#0A0D0F" />
      </g>
      <rect x={240} y={560} width={1440} height={14} fill="#F0D89A" opacity={0.85} />
      <g transform="rotate(-3 1570 420)">
        <rect x={1400} y={300} width={330} height={240} fill="#EFE4C8" stroke="#1B1F22" strokeWidth={5} />
        <g fill="#3B3F42">
          <rect x={1432} y={344} width={120} height={16} />
          <rect x={1432} y={380} width={250} height={10} />
          <rect x={1432} y={404} width={230} height={10} />
          <rect x={1432} y={428} width={180} height={10} />
        </g>
      </g>
    </g>
    <rect x={0} y={930} width={1920} height={150} fill="#26292B" />
    <g opacity={0.4} stroke="#B9AF97" strokeWidth={5}>
      <path d="M0 990 H1920 M0 1040 H1920" />
    </g>
  </Svg>
);

export const FactoryPlate: React.FC<PlateProps> = ({p = 0, danger = false}) => (
  <Svg>
    <defs>
      <linearGradient id="fa-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#8C939A" />
        <stop offset="100%" stopColor="#6B7177" />
      </linearGradient>
      <linearGradient id="fa-light" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F6EACB" stopOpacity="0.42" />
        <stop offset="100%" stopColor="#F6EACB" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#fa-wall)" />
    <g opacity={0.6} stroke="#5B6167" strokeWidth={3}>
      <path d="M0 180 H1920 M0 360 H1920" />
      <path d="M260 0 V700 M700 0 V700 M1140 0 V700 M1580 0 V700" />
    </g>
    <g>
      {[220, 640, 1060, 1480].map((x) => (
        <g key={x}>
          <rect x={x} y={60} width={300} height={180} fill="#D8DFE2" stroke="#3C4247" strokeWidth={6} />
          <path d={`M${x} 60 L${x + 300} 60 L${x + 420} 700 L${x + 120} 700 Z`} fill="url(#fa-light)" />
          <path d={`M${x + 150} 60 V240`} stroke="#3C4247" strokeWidth={5} />
        </g>
      ))}
    </g>
    <g transform={`translate(${-p * 22} 0)`}>
      <rect x={0} y={700} width={1920} height={380} fill="#565C61" />
      <path d="M0 700 H1920" stroke="#2E3438" strokeWidth={8} />
      <rect x={120} y={600} width={700} height={54} rx={8} fill="#3A4045" stroke="#1E2327" strokeWidth={6} />
      {Array.from({length: 10}).map((_, i) => (
        <circle key={i} cx={160 + i * 68} cy={627} r={16} fill="#6E7479" stroke="#252A2E" strokeWidth={4} />
      ))}
      <g fill="#B9AF98" stroke="#2A2F33" strokeWidth={5}>
        <rect x={180} y={566} width={90} height={46} />
        <rect x={320} y={566} width={90} height={46} />
        <rect x={460} y={566} width={90} height={46} />
      </g>
      <g transform="translate(1060 470)">
        <rect x={0} y={0} width={360} height={240} fill="#4A5055" stroke="#23282C" strokeWidth={8} />
        <rect x={30} y={40} width={300} height={90} fill={danger ? '#7A2C22' : '#2F3F47'} stroke="#23282C" strokeWidth={5} />
        <circle cx={300} cy={190} r={26} fill={danger ? '#E4785F' : '#8FA9B8'} />
      </g>
      {crowd([[900, 980, 1.0], [980, 980, 0.94]], '#22282E')}
    </g>
    <g opacity={0.35} fill="#22282E">
      <rect x={1500} y={780} width={300} height={220} />
      <rect x={1560} y={700} width={220} height={90} />
    </g>
  </Svg>
);

export const NotebookPlate: React.FC<PlateProps> = ({p = 0}) => (
  <Svg>
    <defs>
      <linearGradient id="nb-paper" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FBF4E2" />
        <stop offset="100%" stopColor="#E9DFC6" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="#7E6A4E" />
    <g transform={`translate(${-p * 16} 0)`}>
      <rect x={-40} y={-40} width={2000} height={1160} fill="#8A7556" />
      <g opacity={0.4} stroke="#6F5D44" strokeWidth={4}>
        <path d="M-40 160 H1960 M-40 460 H1960 M-40 760 H1960" />
      </g>
      <g transform="rotate(-2 960 540)">
        <rect x={170} y={90} width={1580} height={900} fill="url(#nb-paper)" stroke="#2E2A22" strokeWidth={8} />
        <path d="M960 90 V990" stroke="#C9BEA6" strokeWidth={4} />
        <g stroke="#B9C6CE" strokeWidth={3} opacity={0.9}>
          {Array.from({length: 14}).map((_, i) => (
            <React.Fragment key={i}>
              <path d={`M230 ${200 + i * 54} H900`} />
              <path d={`M1020 ${200 + i * 54} H1690`} />
            </React.Fragment>
          ))}
        </g>
        <path d="M960 90 V990" stroke="#B03A2E" strokeWidth={4} opacity={0.35} />
        <g opacity={0.25} fill="#6F6455">
          <rect x={250} y={206} width={260} height={10} />
          <rect x={250} y={260} width={420} height={10} />
          <rect x={250} y={314} width={380} height={10} />
        </g>
      </g>
      <g transform="translate(1500 640) rotate(24)">
        <rect x={0} y={0} width={26} height={300} rx={13} fill="#2E3338" />
        <path d="M0 300 L13 356 L26 300 Z" fill="#C8B27A" />
        <rect x={0} y={0} width={26} height={60} fill="#B03A2E" />
      </g>
    </g>
  </Svg>
);

export const GraphitePlate: React.FC<PlateProps> = ({p = 0, danger = false}) => (
  <Svg>
    <defs>
      <linearGradient id="gr-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={danger ? '#241A19' : '#171D24'} />
        <stop offset="60%" stopColor={danger ? '#2C1E1B' : '#1D252D'} />
        <stop offset="100%" stopColor="#20262C" />
      </linearGradient>
      <linearGradient id="gr-glow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={danger ? '#C0392B' : '#2F6F9F'} stopOpacity="0.3" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#gr-bg)" />
    <rect y={0} width={1920} height={420} fill="url(#gr-glow)" />
    <g transform={`translate(${-p * 14} 0)`} stroke={danger ? '#4A2E2A' : '#2E3A44'} strokeWidth={2}>
      {Array.from({length: 25}).map((_, i) => (
        <path key={`v${i}`} d={`M${i * 82} 0 V1080`} />
      ))}
      {Array.from({length: 14}).map((_, i) => (
        <path key={`h${i}`} d={`M0 ${i * 82} H1920`} />
      ))}
    </g>
    <g fill={danger ? '#E4785F' : '#8FC2D4'} opacity={0.5}>
      {Array.from({length: 60}).map((_, i) => (
        <circle key={i} cx={40 + ((i * 317) % 1840)} cy={40 + ((i * 229) % 1000)} r={2.4} />
      ))}
    </g>
    <rect x={62} y={62} width={1796} height={956} fill="none" stroke={danger ? '#E4785F' : '#8FC2D4'} strokeWidth={3} opacity={0.28} />
  </Svg>
);
