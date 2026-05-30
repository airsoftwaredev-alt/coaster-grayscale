import { GRAY_LEVELS } from '../types';

export function nearestLevel(v: number): number {
  let best = GRAY_LEVELS[0] as number;
  let bestDist = Math.abs(v - best);
  for (let i = 1; i < GRAY_LEVELS.length; i++) {
    const d = Math.abs(v - (GRAY_LEVELS[i] as number));
    if (d < bestDist) {
      bestDist = d;
      best = GRAY_LEVELS[i] as number;
    }
  }
  return best;
}

export function posterize(src: ImageData): ImageData {
  const dst = new ImageData(src.width, src.height);
  const sd = src.data;
  const dd = dst.data;
  for (let i = 0; i < sd.length; i += 4) {
    const q = nearestLevel(sd[i]);
    dd[i] = dd[i + 1] = dd[i + 2] = q;
    dd[i + 3] = 255;
  }
  return dst;
}

export function adaptiveBinarize(src: ImageData, threshold = 128): ImageData {
  const dst = new ImageData(src.width, src.height);
  const sd = src.data;
  const dd = dst.data;
  for (let i = 0; i < sd.length; i += 4) {
    const q = sd[i] < threshold ? 0 : 255;
    dd[i] = dd[i + 1] = dd[i + 2] = q;
    dd[i + 3] = 255;
  }
  return dst;
}
