import defaultsJson from '../../schemas/visual-constraints.defaults.json';

export type VisualConstraints = {
  version: number;
  baseline: {
    enabled: boolean;
    axis: 'horizontal' | 'vertical';
    source: string;
    referenceHeight: number | null;
    position: number;
    tolerance: number;
  };
  motion: {
    primaryDirection: string;
    maxStaticSeconds: number;
    minDensity: number;
    maxSimultaneous: number;
    requireDirectionAnnotations: boolean;
  };
  cuts: {
    style: 'hard' | 'soft';
    minSeconds: number;
    maxSeconds: number;
    targetSeconds: number;
    toleranceSeconds: number;
    alignToAudioOnset: boolean;
  };
  information: {
    maxTextBlocksPerShot: number;
    maxCharsPerShot: number;
    minTextDwellSeconds: number;
    maxElementsPerShot: number;
  };
  contrast: {
    minLuminanceDelta: number;
    enforceAtCuts: boolean;
  };
  scene3d: {
    enabled: boolean;
    engine: 'none' | 'three';
    renderer: 'webgl' | 'webgpu';
    determinism: 'frame-driven' | 'real-time';
    assetMode: 'staticFile-only' | 'external';
  };
};

export const DEFAULT_VISUAL_CONSTRAINTS =
  defaultsJson as unknown as VisualConstraints;

const mergeSection = <T extends Record<string, any>>(base: T, override?: any): T => ({
  ...base,
  ...(override && typeof override === 'object' ? override : {}),
});

export const resolveVisualConstraints = (storyboard: any): VisualConstraints => {
  const override = storyboard?.visualConstraints ?? {};
  return {
    version: override.version ?? DEFAULT_VISUAL_CONSTRAINTS.version,
    baseline: mergeSection(DEFAULT_VISUAL_CONSTRAINTS.baseline, override.baseline),
    motion: mergeSection(DEFAULT_VISUAL_CONSTRAINTS.motion, override.motion),
    cuts: mergeSection(DEFAULT_VISUAL_CONSTRAINTS.cuts, override.cuts),
    information: mergeSection(
      DEFAULT_VISUAL_CONSTRAINTS.information,
      override.information
    ),
    contrast: mergeSection(DEFAULT_VISUAL_CONSTRAINTS.contrast, override.contrast),
    scene3d: mergeSection(DEFAULT_VISUAL_CONSTRAINTS.scene3d, override.scene3d),
  };
};

export const getBaselineCoordinate = (
  storyboard: any,
  fallbackHeight: number
): number => {
  const constraints = resolveVisualConstraints(storyboard);
  const {enabled, referenceHeight, position} = constraints.baseline;

  if (!enabled && typeof storyboard?.arcApex === 'number') {
    return storyboard.arcApex;
  }
  if (!enabled) return fallbackHeight * 0.5;

  const height = referenceHeight ?? storyboard?.height ?? fallbackHeight;
  return position * height;
};
