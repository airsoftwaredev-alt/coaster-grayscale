import { GRAY_LEVELS } from '../types';
import type { SpecCheck } from '../types';

export function validate(img: ImageData, expectedPx: number): SpecCheck {
  const w = img.width;
  const h = img.height;
  const d = img.data;
  const seen = new Set<number>();
  let isGrayscale = true;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (r !== g || g !== b) isGrayscale = false;
    seen.add(r);
  }
  const allowed = new Set<number>(GRAY_LEVELS as readonly number[]);
  let allInSet = true;
  for (const v of seen) {
    if (!allowed.has(v)) {
      allInSet = false;
      break;
    }
  }
  return {
    dpi: 350,
    width: w,
    height: h,
    uniqueGrays: seen.size,
    isGrayscale,
    pass: w === expectedPx && h === expectedPx && isGrayscale && allInSet && seen.size <= 5,
  };
}
