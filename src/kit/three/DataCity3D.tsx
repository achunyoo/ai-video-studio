import React, {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import type {PerspectiveCamera} from 'three';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

const clamp = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const hash = (n: number, seed: number) => {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const CameraRig: React.FC<{
  duration: number;
  from: [number, number, number];
  to: [number, number, number];
  lookAt?: [number, number, number];
}> = ({duration, from, to, lookAt = [0, 1.2, 0]}) => {
  const frame = useCurrentFrame();
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const p = interpolate(frame, [0, duration], [0, 1], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const x = from[0] + (to[0] - from[0]) * p;
  const y = from[1] + (to[1] - from[1]) * p;
  const z = from[2] + (to[2] - from[2]) * p;

  useLayoutEffect(() => {
    camera.position.set(x, y, z);
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    camera.updateProjectionMatrix();
  }, [camera, x, y, z, lookAt[0], lookAt[1], lookAt[2]]);

  return null;
};

const ParticleField: React.FC<{
  count?: number;
  color: string;
  seed?: number;
}> = ({count = 140, color, seed = 7}) => {
  const frame = useCurrentFrame();
  const positions = useMemo(() => {
    const array = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      array[i * 3] = (hash(i, seed) - 0.5) * 17;
      array[i * 3 + 1] = hash(i, seed + 20) * 7 + 0.2;
      array[i * 3 + 2] = (hash(i, seed + 40) - 0.5) * 17;
    }
    return array;
  }, [count, seed]);

  return (
    <points rotation={[0, frame * 0.0018, 0]}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={count}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.055}
        color={color}
        transparent
        opacity={0.42}
        sizeAttenuation
      />
    </points>
  );
};

const DataRings: React.FC<{color: string}> = ({color}) => {
  const frame = useCurrentFrame();
  return (
    <group position={[0, 3.1, 0]} rotation={[Math.PI / 2, 0, frame * 0.012]}>
      <mesh>
        <torusGeometry args={[2.8, 0.022, 10, 120]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} />
      </mesh>
      <mesh rotation={[0, 0.7, 0]}>
        <torusGeometry args={[3.5, 0.012, 8, 120]} />
        <meshBasicMaterial color={color} transparent opacity={0.24} />
      </mesh>
    </group>
  );
};

export const DataCity3D: React.FC<{
  bars: number[];
  palette: {
    primary: string;
    accent: string;
    grid: string;
  };
  duration: number;
}> = ({bars, palette, duration}) => {
  const frame = useCurrentFrame();
  const gap = 1.18;
  const offset = ((bars.length - 1) * gap) / 2;

  return (
    <>
      <CameraRig
        duration={duration}
        from={[8, 6.5, 11]}
        to={[1.2, 3.1, 6.2]}
        lookAt={[0, 1.4, 0]}
      />
      <gridHelper args={[20, 20, palette.grid, palette.grid]} position={[0, -0.02, 0]} />
      <ParticleField color={palette.accent} />
      <DataRings color={palette.accent} />

      <group rotation={[0, -0.18 + frame * 0.0015, 0]}>
        {bars.map((value, index) => {
          const target = 0.45 + value * 3.4;
          const grow = interpolate(frame, [index * 2.6, index * 2.6 + 15], [0, 1], {
            ...clamp,
            easing: Easing.out(Easing.cubic),
          });
          const height = Math.max(0.02, target * grow);
          const x = index * gap - offset;
          const z = Math.sin(index * 1.7) * 0.9;
          const highlighted = index % 4 === 0;
          const pulse = highlighted
            ? 0.18 + 0.18 * Math.abs(Math.sin(frame * 0.09 + index))
            : 0.03;

          return (
            <mesh key={index} position={[x, height / 2, z]} scale={[1, height, 1]}>
              <boxGeometry args={[0.68, 1, 0.68]} />
              <meshStandardMaterial
                color={highlighted ? palette.accent : palette.primary}
                roughness={0.42}
                metalness={0.16}
                emissive={highlighted ? palette.accent : '#000000'}
                emissiveIntensity={pulse}
              />
            </mesh>
          );
        })}
      </group>
    </>
  );
};
