export function toGrayscale(src: ImageData): ImageData {
  const dst = new ImageData(src.width, src.height);
  const sd = src.data;
  const dd = dst.data;
  for (let i = 0; i < sd.length; i += 4) {
    const a = sd[i + 3];
    let r = sd[i];
    let g = sd[i + 1];
    let b = sd[i + 2];
    if (a < 255) {
      const k = a / 255;
      r = r * k + 255 * (1 - k);
      g = g * k + 255 * (1 - k);
      b = b * k + 255 * (1 - k);
    }
    const y = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
    dd[i] = dd[i + 1] = dd[i + 2] = y;
    dd[i + 3] = 255;
  }
  return dst;
}

export function applyAdjustments(
  src: ImageData,
  brightness: number,
  contrast: number,
  gamma: number
): ImageData {
  const dst = new ImageData(src.width, src.height);
  const sd = src.data;
  const dd = dst.data;
  const c = (contrast + 100) / 100;
  const g = Math.max(0.1, gamma);
  const lut = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    let v = i + brightness * 2.55;
    v = (v - 128) * c + 128;
    v = 255 * Math.pow(Math.max(0, Math.min(255, v)) / 255, 1 / g);
    lut[i] = Math.max(0, Math.min(255, Math.round(v)));
  }
  for (let i = 0; i < sd.length; i += 4) {
    dd[i] = dd[i + 1] = dd[i + 2] = lut[sd[i]];
    dd[i + 3] = 255;
  }
  return dst;
}

export function clahe(src: ImageData, clipLimit = 2.0, tileGrid = 8): ImageData {
  const w = src.width;
  const h = src.height;
  const tileW = Math.ceil(w / tileGrid);
  const tileH = Math.ceil(h / tileGrid);
  const luts: Uint8Array[][] = [];
  for (let ty = 0; ty < tileGrid; ty++) {
    luts.push([]);
    for (let tx = 0; tx < tileGrid; tx++) {
      luts[ty].push(buildTileLut(src, tx * tileW, ty * tileH, tileW, tileH, clipLimit));
    }
  }
  const dst = new ImageData(w, h);
  const sd = src.data;
  const dd = dst.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const v = sd[i];
      const fx = x / tileW - 0.5;
      const fy = y / tileH - 0.5;
      const tx0 = Math.max(0, Math.min(tileGrid - 1, Math.floor(fx)));
      const ty0 = Math.max(0, Math.min(tileGrid - 1, Math.floor(fy)));
      const tx1 = Math.min(tileGrid - 1, tx0 + 1);
      const ty1 = Math.min(tileGrid - 1, ty0 + 1);
      const ax = fx - tx0;
      const ay = fy - ty0;
      const v00 = luts[ty0][tx0][v];
      const v10 = luts[ty0][tx1][v];
      const v01 = luts[ty1][tx0][v];
      const v11 = luts[ty1][tx1][v];
      const top = v00 * (1 - ax) + v10 * ax;
      const bot = v01 * (1 - ax) + v11 * ax;
      const out = Math.round(top * (1 - ay) + bot * ay);
      dd[i] = dd[i + 1] = dd[i + 2] = out;
      dd[i + 3] = 255;
    }
  }
  return dst;
}

function buildTileLut(
  src: ImageData,
  x0: number,
  y0: number,
  tw: number,
  th: number,
  clipLimit: number
): Uint8Array {
  const hist = new Uint32Array(256);
  const sd = src.data;
  const W = src.width;
  const H = src.height;
  let count = 0;
  for (let y = y0; y < Math.min(H, y0 + th); y++) {
    for (let x = x0; x < Math.min(W, x0 + tw); x++) {
      hist[sd[(y * W + x) * 4]]++;
      count++;
    }
  }
  const clip = Math.max(1, Math.floor((clipLimit * count) / 256));
  let excess = 0;
  for (let i = 0; i < 256; i++) {
    if (hist[i] > clip) {
      excess += hist[i] - clip;
      hist[i] = clip;
    }
  }
  const add = Math.floor(excess / 256);
  for (let i = 0; i < 256; i++) hist[i] += add;
  const lut = new Uint8Array(256);
  let cum = 0;
  for (let i = 0; i < 256; i++) {
    cum += hist[i];
    lut[i] = Math.round((cum / count) * 255);
  }
  return lut;
}
