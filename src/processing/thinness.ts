import { DPI } from '../types';

export function thinLineRatio(img: ImageData, mmThreshold = 1.0): number {
  const pxThreshold = Math.round((mmThreshold / 25.4) * DPI);
  const w = img.width;
  const h = img.height;
  const d = img.data;
  let thinPixels = 0;
  let darkPixels = 0;
  const stride = 2;
  for (let y = 0; y < h; y += stride) {
    let runStart = -1;
    for (let x = 0; x < w; x++) {
      const isDark = d[(y * w + x) * 4] <= 128;
      if (isDark) {
        if (runStart < 0) runStart = x;
        darkPixels++;
      } else {
        if (runStart >= 0) {
          const runLen = x - runStart;
          if (runLen < pxThreshold) thinPixels += runLen;
          runStart = -1;
        }
      }
    }
    if (runStart >= 0) {
      const runLen = w - runStart;
      if (runLen < pxThreshold) thinPixels += runLen;
    }
  }
  for (let x = 0; x < w; x += stride) {
    let runStart = -1;
    for (let y = 0; y < h; y++) {
      const isDark = d[(y * w + x) * 4] <= 128;
      if (isDark) {
        if (runStart < 0) runStart = y;
      } else {
        if (runStart >= 0) {
          const runLen = y - runStart;
          if (runLen < pxThreshold) thinPixels += runLen;
          runStart = -1;
        }
      }
    }
  }
  if (darkPixels === 0) return 0;
  return Math.min(1, thinPixels / (darkPixels * 2));
}

function horizontalRun(d: Uint8ClampedArray, w: number, _h: number, x: number, y: number): number {
  let left = x;
  while (left > 0 && d[(y * w + left - 1) * 4] <= 128) left--;
  let right = x;
  while (right < w - 1 && d[(y * w + right + 1) * 4] <= 128) right++;
  return right - left + 1;
}

function verticalRun(d: Uint8ClampedArray, w: number, h: number, x: number, y: number): number {
  let top = y;
  while (top > 0 && d[((top - 1) * w + x) * 4] <= 128) top--;
  let bot = y;
  while (bot < h - 1 && d[((bot + 1) * w + x) * 4] <= 128) bot++;
  return bot - top + 1;
}

export function thinLineMaskOverlay(img: ImageData, mmThreshold = 1.0): ImageData {
  const pxThreshold = Math.round((mmThreshold / 25.4) * DPI);
  const w = img.width;
  const h = img.height;
  const d = img.data;
  const dst = new ImageData(w, h);
  const dd = dst.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      dd[i] = d[i];
      dd[i + 1] = d[i + 1];
      dd[i + 2] = d[i + 2];
      dd[i + 3] = 255;
      if (d[i] > 128) continue;
      const rh = horizontalRun(d, w, h, x, y);
      const rv = verticalRun(d, w, h, x, y);
      if (Math.min(rh, rv) < pxThreshold && Math.max(rh, rv) > pxThreshold) {
        dd[i] = 255;
        dd[i + 1] = 100;
        dd[i + 2] = 50;
      }
    }
  }
  return dst;
}
