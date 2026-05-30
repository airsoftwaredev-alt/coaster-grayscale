import { BURN_COLORS, GRAY_LEVELS } from '../types';

export function burnPreview(quantized: ImageData): ImageData {
  const w = quantized.width;
  const h = quantized.height;
  const dst = new ImageData(w, h);
  const sd = quantized.data;
  const dd = dst.data;
  for (let i = 0; i < sd.length; i += 4) {
    const v = sd[i];
    const lvl = nearestLevelKey(v);
    const c = BURN_COLORS[lvl];
    dd[i] = c[0];
    dd[i + 1] = c[1];
    dd[i + 2] = c[2];
    dd[i + 3] = 255;
  }
  applyLeatherTexture(dd, w, h);
  return dst;
}

function nearestLevelKey(v: number): 0 | 219 | 237 | 247 | 255 {
  let best: number = GRAY_LEVELS[0];
  let bestDist = Math.abs(v - best);
  for (let i = 1; i < GRAY_LEVELS.length; i++) {
    const d = Math.abs(v - (GRAY_LEVELS[i] as number));
    if (d < bestDist) {
      bestDist = d;
      best = GRAY_LEVELS[i] as number;
    }
  }
  return best as 0 | 219 | 237 | 247 | 255;
}

function applyLeatherTexture(d: Uint8ClampedArray, w: number, h: number) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const noise = ((Math.sin(x * 0.37 + y * 0.13) + Math.cos(x * 0.11 - y * 0.29)) * 0.5 + Math.sin((x + y) * 0.05)) * 6;
      d[i] = clamp(d[i] + noise);
      d[i + 1] = clamp(d[i + 1] + noise * 0.8);
      d[i + 2] = clamp(d[i + 2] + noise * 0.6);
    }
  }
}

function clamp(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}
