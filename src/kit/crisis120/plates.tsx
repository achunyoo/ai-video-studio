import React from 'react';

export type PlateProps = {p?: number; accent?: string; danger?: boolean};

const INK = '#14181F';
const PAPER = '#F1EDE2';
const PANEL = '#FAF7EF';

const Svg: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <svg
    viewBox="0 0 1920 1080"
    width="100%"
    height="100%"
    preserveAspectRatio="xMidYMid slice"
    style={{position: 'absolute', inset: 0, ...style}}
  >
    {children}
  </svg>
);

const Windows: React.FC<{id: string; color?: string; opacity?: number; w?: number; h?: number}> = ({
  id,
  color = '#F0C674',
  opacity = 0.55,
  w = 28,
  h = 38,
}) => (
  <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse">
    <rect x={5} y={7} width={w - 12} height={h - 18} fill={color} opacity={opacity} />
  </pattern>
);

const skyline = (rows: [number, number, number][], fill: string, winId?: string, opacity = 1) =>
  rows.map(([x, w, h], i) => (
    <g key={`${x}-${i}`} opacity={opacity}>
      <rect x={x} y={1080 - h} width={w} height={h} fill={fill} />
      {winId ? <rect x={x + 8} y={1080 - h + 18} width={w - 16} height={h - 26} fill={`url(#${winId})`} /> : null}
    </g>
  ));

export const CityPlate: React.FC<PlateProps & {dim?: boolean}> = ({p = 0, danger = false, dim = false}) => {
  const warm = danger ? '#C9A08C' : '#EBD9B8';
  return (
    <Svg>
      <defs>
        <linearGradient id="city-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={danger ? '#8E9AA6' : '#C9D6DD'} />
          <stop offset="46%" stopColor={danger ? '#C6B9AE' : '#E8DCC4'} />
          <stop offset="100%" stopColor="#E8DFC9" />
        </linearGradient>
        <radialGradient id="city-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor={warm} stopOpacity="0.95" />
          <stop offset="70%" stopColor={warm} stopOpacity="0.25" />
          <stop offset="100%" stopColor={warm} stopOpacity="0" />
        </radialGradient>
        <Windows id="win-city-a" />
        <Windows id="win-city-b" color="#E8B85E" opacity={0.4} />
        <filter id="city-fog"><feGaussianBlur stdDeviation="26" /></filter>
        <filter id="cloud-soft"><feGaussianBlur stdDeviation="14" /></filter>
        <pattern id="city-dots" width={9} height={9} patternUnits="userSpaceOnUse">
          <circle cx={2} cy={2} r={1.3} fill={INK} />
        </pattern>
      </defs>

      <rect width={1920} height={1080} fill="url(#city-sky)" />
      <rect width={1920} height={920} fill="url(#city-dots)" opacity={0.05} />
      <circle cx={1436} cy={300} r={250} fill="url(#city-sun)" />
      <circle cx={1436} cy={300} r={74} fill={warm} opacity={0.85} />
      <circle cx={1436} cy={300} r={104} fill="none" stroke={warm} strokeWidth={3} opacity={0.55} />
      <circle cx={1436} cy={300} r={140} fill="none" stroke={warm} strokeWidth={2} opacity={0.3} />
      <g fill={PAPER} opacity={0.5} filter="url(#cloud-soft)">
        <ellipse cx={420} cy={230} rx={230} ry={36} />
        <ellipse cx={690} cy={196} rx={150} ry={24} />
        <ellipse cx={1180} cy={256} rx={190} ry={30} />
      </g>

      <g transform={`translate(${-p * 18} 0)`}>{skyline([[0, 190, 300], [200, 130, 250], [340, 160, 360], [520, 110, 220], [1640, 150, 280], [1800, 130, 240]], '#9FB0B8', undefined, 0.42)}</g>
      <g transform={`translate(${-p * 38} 0)`}>
        {skyline(
          [
            [40, 150, 380], [210, 90, 300], [320, 130, 470], [470, 110, 340], [600, 150, 520],
            [770, 100, 390], [890, 140, 440], [1050, 90, 330], [1160, 160, 560], [1340, 110, 400],
            [1470, 150, 480], [1640, 120, 350], [1780, 140, 430],
          ],
          '#33414C',
          'win-city-a'
        )}
      </g>

      <g transform={`translate(${-p * 54} 0)`} stroke={INK} fill="none" opacity={0.62}>
        <path d="M1608 780 V300" strokeWidth={10} />
        <path d="M1608 300 H1810" strokeWidth={7} />
        <path d="M1608 300 H1320" strokeWidth={7} />
        <path d="M1608 372 L1652 300 M1608 372 L1564 300" strokeWidth={5} />
        <g strokeWidth={4} opacity={0.9}>
          <path d="M1320 300 L1352 336 L1384 300 L1416 336 L1448 300 L1480 336 L1512 300 L1544 336 L1576 300" />
          <path d="M1320 336 H1600" />
        </g>
        <path d="M1440 300 V430" strokeWidth={4} />
        <rect x={1428} y={430} width={24} height={22} fill={INK} stroke="none" />
        <path d="M1608 780 H1662" strokeWidth={5} />
        <path d="M1660 300 V700" strokeWidth={3} opacity={0.5} />
      </g>

      <g fill="none" stroke={INK} strokeWidth={4} opacity={0.55}>
        <path d="M1050 150 q12 -12 24 0 q12 -12 24 0" />
        <path d="M1120 122 q10 -10 20 0 q10 -10 20 0" />
        <path d="M960 182 q10 -10 20 0 q10 -10 20 0" />
      </g>

      <g transform={`translate(${-p * 78} 0)`}>
        <rect x={0} y={894} width={1920} height={200} fill="#232B33" />
        <path d="M0 894 H1920" stroke={INK} strokeWidth={7} />
        <g stroke="#47525C" strokeWidth={4} opacity={0.9}>
          <path d="M0 936 H1920" />
          {Array.from({ length: 17 }).map((_, i) => (
            <path key={i} d={`M${40 + i * 116} 936 V1004`} />
          ))}
        </g>

        <g transform="translate(1240 620)">
          <path d="M-74 296 V368 M48 296 V368" stroke={INK} strokeWidth={6} opacity={0.4} />
        </g>

        <g fill="#1E262E" stroke="#0C1115" strokeWidth={4} opacity={0.9}>
          <rect x={1040} y={830} width={104} height={64} />
          <rect x={1160} y={846} width={70} height={48} />
        </g>

        <g transform="translate(1738 540)" stroke={INK} fill="none">
          <path d="M0 354 V0" strokeWidth={9} />
          <path d="M0 0 Q66 4 78 52" strokeWidth={9} />
          <circle cx={78} cy={66} r={17} fill="#EBCB86" stroke={INK} strokeWidth={6} />
          <path d="M78 84 L78 104" strokeWidth={6} />
        </g>
      </g>

      <g fill="none" stroke={INK} strokeWidth={4} opacity={0.6}>
        <path d="M300 170 q12 -12 24 0 q12 -12 24 0" />
        <path d="M370 140 q10 -10 20 0 q10 -10 20 0" />
        <path d="M820 210 q10 -10 20 0 q10 -10 20 0" />
      </g>

      <g filter="url(#city-fog)" opacity={danger ? 0.4 : 0.55}>
        <rect x={-100} y={700} width={2120} height={90} fill={PAPER} />
        <rect x={-100} y={780} width={2120} height={60} fill={PAPER} opacity={0.7} />
      </g>
      {dim ? <rect width={1920} height={1080} fill={INK} opacity={0.34} /> : null}
    </Svg>
  );
};

export const BankHallPlate: React.FC<PlateProps> = ({p = 0, danger = false}) => (
  <Svg>
    <defs>
      <linearGradient id="bank-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#DFD6C2" />
        <stop offset="100%" stopColor="#CFC6B2" />
      </linearGradient>
      <linearGradient id="bank-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
        <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.04" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.18" />
      </linearGradient>
      <Windows id="win-bank" color="#F3EAD8" opacity={0.8} w={46} h={52} />
    </defs>

    <rect width={1920} height={1080} fill="url(#bank-wall)" />
    <rect width={1920} height={132} fill="#2B3138" />
    <g fill="#F6E7C8" opacity={0.9}>
      <rect x={150} y={54} width={420} height={16} rx={8} />
      <rect x={750} y={54} width={420} height={16} rx={8} />
      <rect x={1350} y={54} width={420} height={16} rx={8} />
    </g>

    <g transform={`translate(${-p * 20} 0)`}>
      <rect x={96} y={160} width={1728} height={420} fill="#E7DECD" />
      <g stroke="#BFB5A1" strokeWidth={3}>
        <path d="M96 268 H1824 M96 376 H1824 M96 484 H1824" />
        <path d="M420 160 V580 M864 160 V580 M1308 160 V580" />
      </g>

      <rect x={1300} y={228} width={460} height={196} fill="#1B222B" stroke={INK} strokeWidth={8} />
      <g fill={danger ? '#E4785F' : '#E3B34F'}>
        <rect x={1330} y={256} width={120} height={24} />
        <rect x={1330} y={300} width={180} height={24} />
        <rect x={1330} y={344} width={90} height={24} />
        <rect x={1330} y={384} width={150} height={16} opacity={0.6} />
      </g>
      <rect x={1498} y={228} width={262} height={196} fill="#0F141A" opacity={0.5} />
      <g opacity={0.25} stroke="#9FB0B8" strokeWidth={3}>
        <path d="M1516 250 H1736 M1516 278 H1736 M1516 306 H1736 M1516 334 H1736 M1516 362 H1736" />
      </g>
    </g>

    <g>
      <rect x={0} y={580} width={1920} height={230} fill="#C9BFAB" />
      <rect x={0} y={580} width={1920} height={16} fill={INK} opacity={0.7} />
      <g stroke="#A79C87" strokeWidth={4}>
        <path d="M0 640 H1920 M0 760 H1920" />
        <path d="M240 580 V810 M560 580 V810 M880 580 V810 M1200 580 V810 M1520 580 V810 M1800 580 V810" />
      </g>
      <rect x={0} y={470} width={1920} height={110} fill="url(#bank-glass)" />
      <path d="M0 470 L1920 470" stroke="#FFFFFF" strokeWidth={8} opacity={0.35} />
      <g stroke="#FFFFFF" strokeWidth={26} opacity={0.12}>
        <path d="M300 470 L520 580" />
        <path d="M1150 470 L1370 580" />
      </g>
    </g>

    <g stroke={INK} strokeWidth={7} fill="none">
      <path d="M180 810 V960" />
      <path d="M420 810 V960" />
      <path d="M180 826 Q300 902 420 826" stroke="#8E2F28" strokeWidth={9} />
      <path d="M700 810 V960" />
      <path d="M940 810 V960" />
      <path d="M700 826 Q820 902 940 826" stroke="#8E2F28" strokeWidth={9} />
    </g>

    <rect x={0} y={810} width={1920} height={270} fill="#DCD3C0" />
    <g stroke="#C2B7A2" strokeWidth={4}>
      <path d="M0 880 H1920 M0 960 H1920 M0 1040 H1920" />
      <path d="M300 810 L120 1080 M760 810 L640 1080 M1220 810 L1200 1080 M1680 810 L1760 1080" />
    </g>
  </Svg>
);

export const DeskPlate: React.FC<PlateProps> = ({p = 0, danger = false}) => (
  <Svg>
    <defs>
      <linearGradient id="desk-glow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F4E6C6" />
        <stop offset="100%" stopColor="#C9BCA0" />
      </linearGradient>
      <pattern id="desk-wood" width="160" height="160" patternUnits="userSpaceOnUse">
        <rect width="160" height="160" fill="#C0A77E" />
        <path d="M0 40 Q80 26 160 44 M0 96 Q80 84 160 102" stroke="#AE9370" strokeWidth="3" fill="none" />
      </pattern>
    </defs>

    <rect width={1920} height={1080} fill="#8E7A5B" />
    <g transform={`translate(${-p * 24} 0)`}>
      <rect x={0} y={0} width={1920} height={620} fill="#B7A586" />
      <rect x={0} y={0} width={1920} height={620} fill="url(#desk-wood)" opacity={0.55} />
      <g opacity={0.5} stroke="#8A7554" strokeWidth={3}>
        <path d="M0 180 H1920 M0 300 H1920 M0 440 H1920" />
      </g>
      <rect x={1080} y={60} width={700} height={420} fill="#EDE3CC" stroke={INK} strokeWidth={7} transform="rotate(-2 1430 270)" />
      <g opacity={0.42} fill="#6F7C86" transform="rotate(-2 1430 270)">
        <rect x={1120} y={104} width={300} height={16} />
        <rect x={1120} y={150} width={560} height={10} />
        <rect x={1120} y={176} width={520} height={10} />
        <rect x={1120} y={202} width={580} height={10} />
        <rect x={1120} y={252} width={220} height={64} />
        <rect x={1370} y={252} width={140} height={64} />
      </g>
      <rect x={1080} y={60} width={700} height={420} fill="none" stroke={INK} strokeWidth={7} transform="rotate(1.5 1430 270)" opacity={0.35} />
    </g>

    <rect x={0} y={596} width={1920} height={484} fill="#B0A081" />
    <path d="M0 640 H1920" stroke={INK} strokeWidth={8} opacity={0.5} />
    <rect x={0} y={596} width={1920} height={484} fill="url(#desk-wood)" opacity={0.7} />

    <g transform={`translate(${-p * 40} 0)`}>
      <rect x={260} y={470} width={540} height={330} fill="#EFE5CE" stroke={INK} strokeWidth={8} transform="rotate(-4 530 635)" />
      <g opacity={0.5} fill="#7E8A93" transform="rotate(-4 530 635)">
        <rect x={300} y={520} width={220} height={14} />
        <rect x={300} y={556} width={450} height={9} />
        <rect x={300} y={580} width={430} height={9} />
        <rect x={300} y={604} width={460} height={9} />
        <rect x={300} y={650} width={150} height={60} />
      </g>
      <g transform="rotate(-4 530 635)">
        <circle cx={626} cy={716} r={13} fill={danger ? '#C0392B' : '#2F6F9F'} />
        <circle cx={664} cy={726} r={9} fill={INK} opacity={0.5} />
        <path d="M600 742 q40 -16 84 4" stroke={INK} strokeWidth={4} fill="none" />
      </g>
      <g transform="translate(880 560) rotate(8)">
        <circle cx={0} cy={0} r={34} fill="none" stroke={INK} strokeWidth={9} />
        <circle cx={0} cy={0} r={34} fill="none" stroke="#E3B34F" strokeWidth={4} opacity={0.8} />
        <path d="M26 22 L92 74 L74 92 L20 40 Z" fill="#D8CBB2" stroke={INK} strokeWidth={5} />
        <g fill="#C9B994" stroke={INK} strokeWidth={3}>
          <path d="M96 96 L120 120 L112 128 L88 104 Z" />
        </g>
      </g>
    </g>
  </Svg>
);

export const WindowPlate: React.FC<PlateProps> = ({p = 0}) => (
  <Svg>
    <defs>
      <linearGradient id="win-red" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#C64A38" />
        <stop offset="100%" stopColor="#9C3327" />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill="#8C8577" />
    <rect x={0} y={0} width={1920} height={1080} fill="#6F6A5E" opacity={0.5} />

    <g transform={`translate(${-p * 30} 0)`}>
      <rect x={210} y={130} width={1500} height={820} fill="#D9D2BF" stroke="#3A362E" strokeWidth={18} />
      <rect x={252} y={172} width={1416} height={736} fill="#C9C2AE" />
      <rect x={252} y={172} width={1416} height={736} fill="#FFFFFF" opacity={0.1} />

      <g transform="rotate(-2 900 520)">
        <rect x={520} y={280} width={760} height={520} fill="url(#win-red)" />
        <rect x={520} y={280} width={760} height={520} fill="none" stroke="#F3E6C9" strokeWidth={6} opacity={0.5} />
        <g opacity={0.28} fill="#F6E9CE">
          <rect x={580} y={352} width={520} height={22} />
          <rect x={580} y={402} width={420} height={16} />
          <rect x={580} y={440} width={470} height={16} />
          <rect x={580} y={560} width={300} height={90} />
        </g>
        <rect x={520} y={280} width={760} height={70} fill="#F3E6C9" opacity={0.22} />
      </g>

      <g transform="rotate(1 760 740)">
        <rect x={560} y={720} width={180} height={56} fill="#EDE2C8" opacity={0.7} transform="rotate(-8 650 748)" />
        <rect x={1140} y={250} width={150} height={52} fill="#EDE2C8" opacity={0.65} transform="rotate(12 1215 276)" />
      </g>

      <g stroke="#FFFFFF" strokeWidth={46} opacity={0.16}>
        <path d="M300 900 L760 176" />
        <path d="M700 940 L1160 200" />
        <path d="M1420 940 L1720 330" />
      </g>
      <g fill="#4B463D" opacity={0.32}>
        <ellipse cx={1700} cy={300} rx={120} ry={60} />
      </g>
    </g>

    <rect x={0} y={950} width={1920} height={130} fill="#5F5A50" />
    <path d="M0 950 H1920" stroke="#2C2A24" strokeWidth={10} />
    <g stroke="#8A8478" strokeWidth={3} opacity={0.6}>
      <path d="M0 1000 H1920 M0 1044 H1920" />
    </g>
  </Svg>
);

export const StreetPlate: React.FC<PlateProps> = ({p = 0, danger = false}) => (
  <Svg>
    <defs>
      <linearGradient id="street-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={danger ? '#6E6A66' : '#B9C3C6'} />
        <stop offset="100%" stopColor={danger ? '#B9A79B' : '#E6DCC6'} />
      </linearGradient>
      <Windows id="win-street" color="#E9C67C" opacity={0.5} w={34} h={44} />
    </defs>
    <rect width={1920} height={1080} fill="url(#street-sky)" />

    <g transform={`translate(${-p * 26} 0)`}>
      {skyline([[30, 220, 560], [270, 180, 430], [470, 230, 640], [720, 200, 500], [1450, 210, 560], [1680, 220, 470]], '#4B545C', 'win-street', 0.9)}
    </g>

    <g transform={`translate(${-p * 44} 0)`}>
      <rect x={430} y={150} width={1060} height={520} fill="#1A2027" stroke={INK} strokeWidth={10} />
      <rect x={462} y={182} width={996} height={456} fill={danger ? '#5B2A24' : '#20303B'} />
      <g opacity={0.55} stroke={danger ? '#E4785F' : '#7FB0C4'} strokeWidth={2}>
        <path d="M462 240 H1458 M462 300 H1458 M462 360 H1458 M462 420 H1458 M462 480 H1458 M462 540 H1458" />
        <path d="M520 182 V638 M600 182 V638 M680 182 V638 M760 182 V638" />
      </g>
      <rect x={462} y={182} width={996} height={456} fill="#FFFFFF" opacity={0.06} />
      <path d="M430 670 L1490 670 L1520 150" stroke={INK} strokeWidth={10} fill="none" opacity={0.6} />
      <rect x={700} y={670} width={190} height={240} fill="#2E353C" />
      <rect x={1040} y={670} width={190} height={240} fill="#2E353C" />
    </g>

    <g fill="#22282E">
      {[
        [180, 900, 1.0], [290, 918, 0.95], [420, 906, 1.05], [560, 928, 0.92], [700, 908, 1.0],
        [1150, 916, 0.98], [1280, 902, 1.04], [1420, 930, 0.9], [1560, 908, 1.0], [1700, 924, 0.96],
      ].map(([x, y, sc], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}>
          <circle cx={0} cy={-96} r={22} />
          <path d="M-26 -74 Q0 -86 26 -74 L32 40 L-32 40 Z" />
          <path d="M-32 46 L-18 130 L-4 130 L-6 46 Z M32 46 L18 130 L4 130 L6 46 Z" />
        </g>
      ))}
    </g>
    <rect x={0} y={960} width={1920} height={120} fill="#2A3037" />
    <g opacity={0.35} stroke="#D9CFB8" strokeWidth={5}>
      <path d="M120 1020 H420 M640 1020 H940 M1160 1020 H1460 M1600 1020 H1860" />
    </g>
  </Svg>
);

export const PaperPlate: React.FC<PlateProps & {grid?: 'chart' | 'none'; tint?: string}> = ({p = 0, grid = 'none', tint = '#2F6F9F'}) => (
  <Svg>
    <rect width={1920} height={1080} fill={PANEL} />
    <rect width={1920} height={1080} fill={tint} opacity={0.05} />
    <g transform={`translate(${-p * 12} 0)`} stroke="rgba(20,24,31,0.13)" strokeWidth={2}>
      {Array.from({length: 22}).map((_, i) => (
        <path key={`v${i}`} d={`M${80 + i * 88} 0 V1080`} />
      ))}
      {Array.from({length: 12}).map((_, i) => (
        <path key={`h${i}`} d={`M0 ${60 + i * 88} H1920`} />
      ))}
    </g>
    {grid === 'chart' ? (
      <g stroke="rgba(20,24,31,0.2)" strokeWidth={3}>
        <path d="M240 900 H1700" />
        <path d="M240 900 V220" />
        <path d="M240 810 H1700 M240 720 H1700 M240 630 H1700 M240 540 H1700 M240 450 H1700 M240 360 H1700" strokeDasharray="8 12" />
      </g>
    ) : null}
    <rect x={62} y={62} width={1796} height={956} fill="none" stroke={INK} strokeWidth={3} opacity={0.28} />
  </Svg>
);
