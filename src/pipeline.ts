import type { Adjustments, ProcessResult } from './types';
import { SHAPES } from './types';
import { fitToShape } from './loader';
import { toGrayscale, applyAdjustments, clahe } from './processing/grayscale';
import { analyze } from './processing/analyzer';
import { dither } from './processing/dither';
import { adaptiveBinarize } from './processing/posterize';
import { thinLineRatio } from './processing/thinness';
import { burnPreview } from './processing/burn_preview';
import { validate } from './processing/spec_validator';

export function process(srcCanvas: HTMLCanvasElement, adj: Adjustments): ProcessResult {
  const shape = SHAPES[adj.shape];
  const fitted = fitToShape(srcCanvas, shape.px, shape.isCircle);
  const fittedCtx = fitted.getContext('2d')!;
  const beforeData = fittedCtx.getImageData(0, 0, shape.px, shape.px);

  let gray = toGrayscale(beforeData);
  gray = applyAdjustments(gray, adj.brightness, adj.contrast, adj.gamma);

  const detected = analyze(gray);

  if (detected === 'photo' || detected === 'gray') {
    gray = clahe(gray, 2.0, 8);
  }

  let after: ImageData;
  if (detected === 'line') {
    after = adaptiveBinarize(gray, 128);
  } else {
    after = dither(gray, adj.dither);
  }

  if (shape.isCircle) {
    applyCircleMask(after, shape.px);
  }

  const thin = thinLineRatio(after, 1.0);
  const burn = burnPreview(after);
  if (shape.isCircle) applyCircleMaskRGB(burn, shape.px);
  const spec = validate(after, shape.px);

  return { before: beforeData, after, burn, thinLineRatio: thin, detectedType: detected, spec };
}

function applyCircleMask(img: ImageData, size: number) {
  const d = img.data;
  const r = size / 2;
  const r2 = r * r;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - r;
      const dy = y - r;
      if (dx * dx + dy * dy > r2) {
        const i = (y * size + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = 255;
        d[i + 3] = 255;
      }
    }
  }
}

function applyCircleMaskRGB(img: ImageData, size: number) {
  const d = img.data;
  const r = size / 2;
  const r2 = r * r;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - r;
      const dy = y - r;
      if (dx * dx + dy * dy > r2) {
        const i = (y * size + x) * 4;
        d[i] = 0xfe;
        d[i + 1] = 0xf8;
        d[i + 2] = 0xe7;
        d[i + 3] = 255;
      }
    }
  }
}
