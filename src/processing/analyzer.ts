import type { ImageType } from '../types';

export function analyze(gray: ImageData): ImageType {
  const d = gray.data;
  const hist = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < d.length; i += 4) {
    hist[d[i]]++;
    total++;
  }

  let nearBW = 0;
  for (let i = 0; i <= 30; i++) nearBW += hist[i];
  for (let i = 225; i <= 255; i++) nearBW += hist[i];
  const bwRatio = nearBW / total;

  const edges = edgeDensity(gray);

  let uniqueBuckets = 0;
  for (let i = 0; i < 256; i += 8) {
    let s = 0;
    for (let j = i; j < i + 8 && j < 256; j++) s += hist[j];
    if (s / total > 0.005) uniqueBuckets++;
  }

  if (bwRatio > 0.85 && edges > 0.02) return 'line';
  if (uniqueBuckets <= 6 && edges > 0.015) return 'anime';
  if (uniqueBuckets >= 16) return 'photo';
  return 'gray';
}

function edgeDensity(img: ImageData): number {
  const w = img.width;
  const h = img.height;
  const d = img.data;
  let edges = 0;
  let total = 0;
  for (let y = 1; y < h - 1; y += 2) {
    for (let x = 1; x < w - 1; x += 2) {
      const i = (y * w + x) * 4;
      const c = d[i];
      const r = d[i + 4];
      const b = d[i + w * 4];
      const grad = Math.abs(c - r) + Math.abs(c - b);
      if (grad > 40) edges++;
      total++;
    }
  }
  return edges / total;
}
