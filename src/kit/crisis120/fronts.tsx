import React from 'react';
import type {PlateProps} from './plates';

const INK = '#14181F';
const PAPER = '#F1EDE2';

const Svg: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0}}>
    {children}
  </svg>
);

export const RoomPlate: React.FC<PlateProps & {night?: boolean}> = ({p = 0, night = false}) => {
  const wall = night ? '#2E2A24' : '#CFC5AC';
  const wall2 = night ? '#3A342C' : '#DCD3BC';
  const floor = night ? '#241F1A' : '#A2937A';
  return (
    <Svg>
      <defs>
        <linearGradient id="room-win" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={night ? '#F5D79A' : '#EAF1F2'} />
          <stop offset="100%" stopColor={night ? '#C99A55' : '#D6E0E2'} />
        </linearGradient>
        <linearGradient id="room-beam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={night ? '#F5D79A' : '#FFFFFF'} stopOpacity="0.34" />
          <stop offset="100%" stopColor={night ? '#F5D79A' : '#FFFFFF'} stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width={1920} height={1080} fill={wall} />
      <g transform={`translate(${-p * 16} 0)`}>
        <rect x={0} y={0} width={1920} height={120} fill={night ? '#241F1A' : '#BEB29A'} />
        <g stroke={night ? '#41382E' : '#B4A78E'} strokeWidth={3}>
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M${i * 240} 120 V740`} />
          ))}
        </g>

        <g>
          <rect x={80} y={150} width={520} height={420} fill="#3A342C" stroke={INK} strokeWidth={8} />
          <rect x={104} y={174} width={472} height={372} fill="url(#room-win)" />
          <g stroke={night ? '#6B4C2A' : '#B9C4C6'} strokeWidth={6} opacity={0.7}>
            {Array.from({ length: 9 }).map((_, i) => (
              <path key={i} d={`M104 ${196 + i * 42} H576`} />
            ))}
          </g>
          <path d="M340 174 V546" stroke="#3A342C" strokeWidth={10} />
          <path d="M80 150 L600 570 L1920 900 L1920 1080 L0 1080 L0 640 Z" fill="url(#room-beam)" />
        </g>

        <g>
          <rect x={760} y={230} width={280} height={200} fill={night ? '#3B342B' : '#E6DCC4'} stroke={INK} strokeWidth={6} />
          <g stroke={night ? '#6B5B42' : '#B29A72'} strokeWidth={4} fill="none">
            <rect x={786} y={256} width={228} height={100} />
            <path d="M900 256 V356 M786 306 H1014" />
            <path d="M786 336 H860 M940 306 V356" />
          </g>
          <g fill={night ? '#6B5B42' : '#A8906A'}>
            <rect x={786} y={376} width={140} height={10} />
            <rect x={786} y={400} width={100} height={10} />
          </g>
          <g transform="translate(1180 150)">
            <circle cx={0} cy={0} r={46} fill={night ? '#3B342B' : '#E6DCC4'} stroke={INK} strokeWidth={6} />
            <path d="M0 0 V-28 M0 0 L18 12" stroke={INK} strokeWidth={5} strokeLinecap="round" />
            <circle cx={0} cy={0} r={4} fill={INK} />
          </g>
        </g>

        <g stroke={INK} strokeWidth={5}>
          <rect x={1480} y={200} width={360} height={330} fill={night ? '#332D26' : '#C3B79E'} />
          <path d="M1480 310 H1840 M1480 420 H1840" strokeWidth={4} />
          <g fill={night ? '#4A3F31' : '#B0A288'} strokeWidth={3}>
            <rect x={1500} y={306} width={44} height={110} />
            <rect x={1556} y={306} width={44} height={110} />
            <rect x={1612} y={306} width={44} height={110} />
            <rect x={1500} y={416} width={44} height={110} />
            <rect x={1556} y={416} width={44} height={110} />
          </g>
        </g>

        <rect x={0} y={720} width={1920} height={360} fill={floor} />
        <path d="M0 720 H1920" stroke={INK} strokeWidth={8} opacity={0.5} />
        <g stroke={night ? '#3B322A' : '#8F7F66'} strokeWidth={4} opacity={0.6}>
          <path d="M0 800 H1920 M0 900 H1920 M0 1000 H1920" />
          <path d="M300 720 L180 1080 M900 720 L860 1080 M1500 720 L1560 1080" />
        </g>

        <g fill={night ? '#4A3F31' : '#B7AA90'}>
          <rect x={700} y={520} width={120} height={200} stroke={INK} strokeWidth={5} />
          <path d="M700 520 h120" stroke={INK} strokeWidth={8} />
        </g>
      </g>
    </Svg>
  );
};

export const TableFront: React.FC<{p?: number; night?: boolean; accent?: string; showProps?: boolean}> = ({
  p = 0,
  night = false,
  accent = '#2F6F9F',
  showProps = true,
}) => (
  <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0}}>
    <defs>
      <linearGradient id="tf-top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={night ? '#5A4630' : '#B39268'} />
        <stop offset="100%" stopColor={night ? '#3B2E20' : '#8E7452'} />
      </linearGradient>
      <pattern id="tf-wood" width="200" height="90" patternUnits="userSpaceOnUse">
        <path d="M0 20 Q100 8 200 24 M0 62 Q100 50 200 68" stroke={night ? '#4A3826' : '#9C8059'} strokeWidth={3} fill="none" />
      </pattern>
    </defs>

    <g transform={`translate(${-p * 20} 0)`}>
      <path d="M-60 700 L1980 700 L1980 1080 L-60 1080 Z" fill="url(#tf-top)" />
      <path d="M-60 700 L1980 700 L1980 1080 L-60 1080 Z" fill="url(#tf-wood)" opacity={0.6} />
      <path d="M-60 700 H1980" stroke={INK} strokeWidth={10} opacity={0.75} />
      <path d="M-60 1030 H1980" stroke={INK} strokeWidth={12} opacity={0.85} />
      <g opacity={0.25} stroke={night ? '#2A2119' : '#6F5A3D'} strokeWidth={3}>
        <path d="M0 780 H1920 M0 870 H1920 M0 960 H1920" />
      </g>

      {showProps ? (
        <g>
          <g transform="translate(200 800) rotate(-4)">
            <rect x={0} y={0} width={360} height={210} fill={night ? '#D8C9A8' : '#F1E6CC'} stroke={INK} strokeWidth={5} />
            <g fill={night ? '#8A7A5C' : '#8C8270'} opacity={0.55}>
              <rect x={26} y={28} width={160} height={12} />
              <rect x={26} y={56} width={280} height={9} />
              <rect x={26} y={78} width={250} height={9} />
              <rect x={26} y={100} width={290} height={9} />
              <rect x={26} y={140} width={100} height={46} />
            </g>
          </g>

          <g transform="translate(760 856)">
            <circle cx={0} cy={0} r={26} fill="none" stroke={INK} strokeWidth={10} />
            <path d="M20 16 L62 52" stroke={INK} strokeWidth={15} strokeLinecap="round" />
            <path d="M62 52 l16 12 M56 60 l14 8" stroke={INK} strokeWidth={9} strokeLinecap="round" />
          </g>

          <g fill={night ? '#8C7452' : '#C9B994'} stroke={INK} strokeWidth={4}>
            <ellipse cx={1210} cy={830} rx={62} ry={18} />
            <path d="M1148 830 q62 46 124 0" fill="none" />
            <ellipse cx={1320} cy={866} rx={54} ry={16} />
            <path d="M1266 866 q54 40 108 0" fill="none" />
          </g>
        </g>
      ) : null}
    </g>
  </svg>
);

export const CounterFront: React.FC<{p?: number; danger?: boolean}> = ({p = 0, danger = false}) => (
  <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0}}>
    <defs>
      <linearGradient id="cf-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D3C9B4" />
        <stop offset="100%" stopColor="#B7AB93" />
      </linearGradient>
    </defs>
    <g transform={`translate(${-p * 16} 0)`}>
      <rect x={-40} y={590} width={2000} height={310} fill="url(#cf-body)" />
      <rect x={-40} y={590} width={2000} height={34} fill="#E4DBC6" />
      <path d="M-40 590 H1960" stroke={INK} strokeWidth={8} opacity={0.75} />
      <g stroke="#9C9078" strokeWidth={4}>
        <path d="M-40 700 H1960 M-40 810 H1960" />
        <path d="M260 590 V900 M620 590 V900 M980 590 V900 M1340 590 V900 M1700 590 V900" />
      </g>

      <g>
        <rect x={806} y={640} width={330} height={74} fill={danger ? '#B4544A' : '#2C3239'} stroke={INK} strokeWidth={4} opacity={0.94} />
        <rect x={830} y={660} width={96} height={12} fill={danger ? '#F0B49E' : '#E3B34F'} />
        <rect x={830} y={682} width={160} height={8} fill="#EFE6D2" opacity={0.5} />
        <text x={1112} y={688} textAnchor="end" fontSize={22} fill="#EFE6D2" opacity={0.7}>
          02
        </text>
      </g>

      <g stroke={INK} strokeWidth={7} fill="none">
        <path d="M180 900 V1006" />
        <path d="M440 900 V1006" />
        <path d="M180 914 Q310 992 440 914" stroke="#8E2F28" strokeWidth={9} />
        <path d="M1380 900 V1006" />
        <path d="M1640 900 V1006" />
        <path d="M1380 914 Q1510 992 1640 914" stroke="#8E2F28" strokeWidth={9} />
      </g>

      <rect x={-40} y={900} width={2000} height={180} fill="#C6BBA4" />
      <g stroke="#A99D85" strokeWidth={4}>
        <path d="M-40 984 H1960" />
      </g>
    </g>
  </svg>
);

export const ChairBacks: React.FC<{centers: number[]; night?: boolean}> = ({centers, night = false}) => (
  <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0}}>
    {centers.map((cx) => (
      <g key={cx} transform={`translate(${cx} 452)`}>
        <rect x={-96} y={0} width={192} height={244} rx={18} fill={night ? '#3A2E22' : '#6E5638'} stroke={INK} strokeWidth={5} />
        <rect x={-70} y={26} width={140} height={14} rx={7} fill={night ? '#4A3B2B' : '#8B6F4E'} opacity={0.7} />
        <path d="M-72 244 V318 M72 244 V318" stroke={INK} strokeWidth={8} opacity={0.8} />
      </g>
    ))}
  </svg>
);
