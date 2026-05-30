import { readPsd } from 'ag-psd';

export async function loadImage(file: File): Promise<HTMLCanvasElement> {
  const ext = (file.name.split('.').pop() || '').toLowerCase();

  if (ext === 'psd') return loadPsd(file);
  if (ext === 'ai') throw new Error('Adobe Illustrator (.ai) は現在非対応。PNG/SVG で書き出して再アップロードしてください');
  if (ext === 'svg') return loadSvg(file);
  return loadRaster(file);
}

async function loadRaster(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(url);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext('2d')!.drawImage(img, 0, 0);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function loadSvg(file: File): Promise<HTMLCanvasElement> {
  const text = await file.text();
  const blob = new Blob([text], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadHtmlImage(url);
    const w = img.naturalWidth || 1200;
    const h = img.naturalHeight || 1200;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function loadPsd(file: File): Promise<HTMLCanvasElement> {
  const buf = await file.arrayBuffer();
  const psd = readPsd(buf, { skipLayerImageData: true, useImageData: false });
  if (psd.canvas) return psd.canvas as HTMLCanvasElement;
  const w = psd.width || 1200;
  const h = psd.height || 1200;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, w, h);
  return c;
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('画像読み込みに失敗しました'));
    img.src = url;
  });
}

export function fitToShape(
  src: HTMLCanvasElement,
  targetPx: number,
  isCircle: boolean
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = targetPx;
  c.height = targetPx;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, targetPx, targetPx);

  const sw = src.width;
  const sh = src.height;
  const scale = Math.min(targetPx / sw, targetPx / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (targetPx - dw) / 2;
  const dy = (targetPx - dh) / 2;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, dx, dy, dw, dh);

  if (isCircle) {
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath();
    ctx.arc(targetPx / 2, targetPx / 2, targetPx / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'white';
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillRect(0, 0, targetPx, targetPx);
    ctx.globalCompositeOperation = 'source-over';
  }
  return c;
}
