import { nearestLevel } from './posterize';
import type { DitherMethod } from '../types';

export function dither(src: ImageData, method: DitherMethod): ImageData {
  if (method === 'none') {
    return posterizeOnly(src);
  }
  if (method === 'ordered') return orderedDither(src);
  if (method === 'atkinson') return errorDiffusion(src, ATKINSON, 8);
  return errorDiffusion(src, FLOYD_STEINBERG, 16);
}

function posterizeOnly(src: ImageData): ImageData {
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

interface ErrorKernel {
  cells: Array<[number, number, number]>;
}

const FLOYD_STEINBERG: ErrorKernel = {
  cells: [
    [1, 0, 7],
    [-1, 1, 3],
    [0, 1, 5],
    [1, 1, 1],
  ],
};

const ATKINSON: ErrorKernel = {
  cells: [
    [1, 0, 1],
    [2, 0, 1],
    [-1, 1, 1],
    [0, 1, 1],
    [1, 1, 1],
    [0, 2, 1],
  ],
};

function errorDiffusion(src: ImageData, kernel: ErrorKernel, divisor: number): ImageData {
  const w = src.width;
  const h = src.height;
  const buf = new Float32Array(w * h);
  const sd = src.data;
  for (let i = 0, j = 0; i < sd.length; i += 4, j++) buf[j] = sd[i];
  const dst = new ImageData(w, h);
  const dd = dst.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const old = Math.max(0, Math.min(255, buf[idx]));
      const q = nearestLevel(old);
      const err = old - q;
      const di = idx * 4;
      dd[di] = dd[di + 1] = dd[di + 2] = q;
      dd[di + 3] = 255;
      for (const [dx, dy, weight] of kernel.cells) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        buf[ny * w + nx] += (err * weight) / divisor;
      }
    }
  }
  return dst;
}

const BAYER8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

function orderedDither(src: ImageData): ImageData {
  const w = src.width;
  const h = src.height;
  const sd = src.data;
  const dst = new ImageData(w, h);
  const dd = dst.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const v = sd[i];
      const t = (BAYER8[y % 8][x % 8] / 64 - 0.5) * 32;
      const adjusted = Math.max(0, Math.min(255, v + t));
      const q = nearestLevel(adjusted);
      dd[i] = dd[i + 1] = dd[i + 2] = q;
      dd[i + 3] = 255;
    }
  }
  return dst;
}
