import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useVideoConfig} from 'remotion';

export type ThreePreset = 'studio' | 'blueprint' | 'noir';

type Preset = {
  background: string;
  ambient: number;
  key: number;
  rim: number;
  rimColor: string;
  fog: [string, number, number];
  cameraPosition: [number, number, number];
  fov: number;
};

const PRESETS: Record<ThreePreset, Preset> = {
  studio: {
    background: '#07101F',
    ambient: 0.55,
    key: 2.1,
    rim: 1.2,
    rimColor: '#F2C14E',
    fog: ['#07101F', 10, 26],
    cameraPosition: [7, 5, 10],
    fov: 44,
  },
  blueprint: {
    background: '#0B1B2A',
    ambient: 0.75,
    key: 1.4,
    rim: 0.8,
    rimColor: '#74C7FF',
    fog: ['#0B1B2A', 12, 30],
    cameraPosition: [8, 8, 12],
    fov: 40,
  },
  noir: {
    background: '#05070C',
    ambient: 0.28,
    key: 2.6,
    rim: 1.6,
    rimColor: '#FF8A5B',
    fog: ['#05070C', 9, 24],
    cameraPosition: [6, 4, 9],
    fov: 48,
  },
};

export const ThreeStage: React.FC<{
  children: React.ReactNode;
  preset?: ThreePreset;
}> = ({children, preset = 'studio'}) => {
  const {width, height} = useVideoConfig();
  const config = PRESETS[preset];

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{
        position: config.cameraPosition,
        fov: config.fov,
        near: 0.1,
        far: 100,
      }}
      gl={{antialias: true, alpha: false}}
    >
      <color attach="background" args={[config.background]} />
      <fog attach="fog" args={config.fog} />
      <ambientLight intensity={config.ambient} />
      <directionalLight
        position={[6, 9, 5]}
        intensity={config.key}
        color="#FFFFFF"
      />
      <pointLight
        position={[-6, 4, -5]}
        intensity={config.rim}
        color={config.rimColor}
      />
      {children}
    </ThreeCanvas>
  );
};
