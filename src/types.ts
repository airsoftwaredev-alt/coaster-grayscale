export type Shape = 'square' | 'circle';

export interface ShapeSpec {
  px: number;
  mm: number;
  isCircle: boolean;
}

export const SHAPES: Record<Shape, ShapeSpec> = {
  square: { px: 1171, mm: 85, isCircle: false },
  circle: { px: 1240, mm: 90, isCircle: true },
};

export const DPI = 350;

export const GRAY_LEVELS = [0, 219, 237, 247, 255] as const;
export type GrayLevel = typeof GRAY_LEVELS[number];

export const BURN_COLORS: Record<GrayLevel, [number, number, number]> = {
  0: [0x3a, 0x28, 0x20],
  219: [0x6b, 0x42, 0x26],
  237: [0xa0, 0x7e, 0x58],
  247: [0xc9, 0xb8, 0x94],
  255: [0xe8, 0xd4, 0xb0],
};

export type DitherMethod = 'floyd-steinberg' | 'atkinson' | 'ordered' | 'none';
export type ImageType = 'line' | 'anime' | 'photo' | 'gray';

export interface Adjustments {
  brightness: number;
  contrast: number;
  gamma: number;
  dither: DitherMethod;
  shape: Shape;
}

export interface ProcessResult {
  before: ImageData;
  after: ImageData;
  burn: ImageData;
  thinLineRatio: number;
  detectedType: ImageType;
  spec: SpecCheck;
}

export interface SpecCheck {
  dpi: number;
  width: number;
  height: number;
  uniqueGrays: number;
  isGrayscale: boolean;
  pass: boolean;
}
