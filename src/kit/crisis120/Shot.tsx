import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from './Stage';
import {Figure} from './Figure';
import {
  Bars,
  BigNum,
  Caption,
  Chain,
  Chip,
  LineChart,
  Ledger,
  Network,
  Rule,
  Section,
  Spiral,
  Sticker,
} from './Overlays';
import {
  CashStack,
  GhostDigits,
  LoopArrows,
  PeelTag,
  PhoneUI,
  SignalCards,
  Stairs,
  Tower,
  WriteLines,
} from './props';
import {BankHallPlate, CityPlate, DeskPlate, PaperPlate, StreetPlate, WindowPlate} from './plates';
import {
  ArchivePlate,
  DoorPlate,
  FactoryPlate,
  GraphitePlate,
  MachinePlate,
  NightTablePlate,
  NotebookPlate,
  QueuePlate,
  ShutterPlate,
  TradingPlate,
} from './plates2';
import type {BeatSpec, OverlaySpec, SceneSpec} from './types';
import {ChairBacks, CounterFront, RoomPlate, TableFront} from './fronts';

const plates: Record<string, React.FC<any>> = {
  city: CityPlate,
  bank: BankHallPlate,
  desk: DeskPlate,
  window: WindowPlate,
  street: StreetPlate,
  paper: PaperPlate,
  graphite: GraphitePlate,
  room: RoomPlate,
  trading: TradingPlate,
  machine: MachinePlate,
  archive: ArchivePlate,
  night: NightTablePlate,
  door: DoorPlate,
  queue: QueuePlate,
  shutter: ShutterPlate,
  factory: FactoryPlate,
  notebook: NotebookPlate,
};

const svgOverlay = (o: OverlaySpec & {delay?: number}, frame: number): React.ReactNode => {
  const d = o.delay ?? 0;
  switch (o.k) {
    case 'chart':
      return (
        <LineChart
          frame={frame}
          delay={d}
          points={o.points}
          x={o.x}
          y={o.y}
          w={o.w}
          h={o.h}
          color={o.color}
          marker={o.marker ? '' : undefined}
          fill={o.fill !== false}
          showDots={o.showDots !== false}
          yTicks={o.yTicks}
          xTicks={o.xTicks}
        />
      );
    case 'bars':
      return <Bars frame={frame} delay={d} values={o.values} labels={o.labels} x={o.x} y={o.y} w={o.w} h={o.h} highlight={o.highlight} />;
    case 'network':
      return <Network frame={frame} delay={d} cx={o.cx} cy={o.cy} color={o.color} />;
    case 'section':
      return <Section frame={frame} delay={d} x={o.x} y={o.y} color={o.color} />;
    case 'spiral':
      return <Spiral frame={frame} delay={d} cx={o.cx} cy={o.cy} r={o.r} color={o.color} />;
    case 'ledger':
      return <Ledger frame={frame} delay={d} x={o.x} y={o.y} w={o.w} h={o.h} rows={o.rows} />;
    case 'chain':
      return <Chain frame={frame} delay={d} y={o.y} color={o.color} />;
    case 'stairs':
      return <Stairs frame={frame} delay={d} x={o.x} y={o.y} />;
    case 'tower':
      return <Tower frame={frame} delay={d} x={o.x} y={o.y} />;
    case 'peel':
      return <PeelTag frame={frame} delay={d} x={o.x} y={o.y} />;
    case 'phone':
      return <PhoneUI frame={frame} delay={d} x={o.x} y={o.y} scale={o.scale} />;
    case 'cash':
      return <CashStack frame={frame} delay={d} x={o.x} y={o.y} />;
    case 'ghost':
      return <GhostDigits frame={frame} delay={d} />;
    case 'signals':
      return <SignalCards frame={frame} delay={d} x={o.x} y={o.y} />;
    case 'write':
      return <WriteLines frame={frame} delay={d} x={o.x} y={o.y} />;
    case 'loop':
      return <LoopArrows frame={frame} delay={d} cx={o.cx} cy={o.cy} r={o.r} labels={o.labels} />;
    default:
      return null;
  }
};

const htmlOverlay = (o: OverlaySpec & {delay?: number}, frame: number): React.ReactNode => {
  const d = o.delay ?? 0;
  switch (o.k) {
    case 'bigNum':
      return <BigNum frame={frame} delay={d} value={o.value} x={o.x} y={o.y} size={o.size} color={o.color} suffix={o.suffix} />;
    case 'chip':
      return <Chip frame={frame} delay={d} text={o.text} x={o.x} y={o.y} accent={o.accent} filled={o.filled} size={o.size} rotate={o.rotate} />;
    case 'sticker':
      return <Sticker frame={frame} delay={d} text={o.text} x={o.x} y={o.y} size={o.size} accent={o.accent} rotate={o.rotate} />;
    case 'rule':
      return <Rule frame={frame} delay={d} x={o.x} y={o.y} w={o.w} color={o.color} />;
    default:
      return null;
  }
};

const Scene: React.FC<{spec: SceneSpec; frame: number}> = ({spec, frame}) => {
  const Plate = plates[spec.plate] ?? PaperPlate;
  const svgItems = (spec.overlays ?? []).filter((o) => !['bigNum', 'chip', 'sticker', 'rule'].includes(o.k));
  const htmlItems = (spec.overlays ?? []).filter((o) => ['bigNum', 'chip', 'sticker', 'rule'].includes(o.k));

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${spec.scale ?? 1})`,
          transformOrigin: spec.origin ?? '50% 50%',
        }}
      >
        <Plate p={Math.min(1, frame / 420)} {...(spec.plateProps ?? {})} />
        {spec.darken ? <div style={{position: 'absolute', inset: 0, backgroundColor: '#14181F', opacity: spec.darken}} /> : null}
      </div>

      {spec.front === 'table' && spec.frontProps?.chairs?.length ? (
        <ChairBacks centers={spec.frontProps.chairs} night={spec.frontProps?.night} />
      ) : null}

      {(spec.figures ?? []).map((f, i) => (
        <div
          key={`${f.id}-${i}`}
          style={{
            position: 'absolute',
            left: f.x,
            top: f.y,
          }}
        >
          <Figure
            id={f.id}
            pose={f.pose}
            height={f.height ?? 460}
            frame={frame}
            delay={f.delay ?? 10 + i * 8}
            active={f.active !== false}
            flip={f.flip}
            label={f.label}
            shadow={f.shadow}
          />
        </div>
      ))}

      <svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
        {spec.front === 'counter' ? <CounterFront p={Math.min(1, frame / 420)} /> : null}
        {spec.front === 'table' ? (
          <TableFront p={Math.min(1, frame / 420)} night={spec.frontProps?.night} showProps={spec.frontProps?.showProps !== false} accent={spec.frontProps?.accent} />
        ) : null}
        {svgItems.map((o, i) => (
          <React.Fragment key={`s${i}`}>{svgOverlay(o, frame)}</React.Fragment>
        ))}
      </svg>

      {htmlItems.map((o, i) => (
        <React.Fragment key={`h${i}`}>{htmlOverlay(o, frame)}</React.Fragment>
      ))}

      {(spec.captions ?? []).map((c, i) => (
        <Caption
          key={`c${i}`}
          text={c.text}
          frame={frame}
          delay={c.delay ?? 8 + i * 10}
          x={c.x}
          y={c.y}
          size={c.size}
          width={c.width}
          align={c.align}
          color={c.color}
          accent={c.accent}
          mode={c.mode}
          weight={c.weight}
          lineHeight={c.lineHeight}
          letterSpacing={c.letterSpacing}
        />
      ))}
    </div>
  );
};

export const Shot: React.FC<{beat: any; spec: BeatSpec}> = ({beat, spec}) => {
  const frame = useCurrentFrame();

  let active: SceneSpec = spec;
  let local = frame;

  if (spec.cuts?.length) {
    let acc = 0;
    let matched = false;
    for (const cut of spec.cuts) {
      if (frame < acc + cut.frames) {
        active = cut.spec;
        local = frame - acc;
        matched = true;
        break;
      }
      acc += cut.frames;
    }
    if (!matched) {
      active = spec.cuts[spec.cuts.length - 1].spec;
      local = frame - acc;
    }
  }

  return (
    <Stage beat={beat} spec={active.stage ?? spec.stage}>
      <Scene spec={active} frame={local} />
    </Stage>
  );
};
