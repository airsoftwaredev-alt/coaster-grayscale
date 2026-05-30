import { loadImage } from './loader';
import { process } from './pipeline';
import { exportPng350dpi } from './processing/png_export';
import type { Adjustments, Shape, DitherMethod, ProcessResult } from './types';
import { SHAPES } from './types';

let sourceCanvas: HTMLCanvasElement | null = null;
let sourceName = '';
let lastResult: ProcessResult | null = null;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const dropzone = $('dropzone');
const fileInput = $<HTMLInputElement>('file');
const filenameEl = $('filename');
const warnEl = $('warn');
const specEl = $('spec');
const dlBtn = $<HTMLButtonElement>('dl');

const pvBefore = $<HTMLCanvasElement>('pv-before');
const pvAfter = $<HTMLCanvasElement>('pv-after');
const pvBurn = $<HTMLCanvasElement>('pv-burn');

const brightnessEl = $<HTMLInputElement>('brightness');
const contrastEl = $<HTMLInputElement>('contrast');
const gammaEl = $<HTMLInputElement>('gamma');
const brightnessV = $('brightness-v');
const contrastV = $('contrast-v');
const gammaV = $('gamma-v');

const ditherPick = $('dither-pick');
let currentDither: DitherMethod = 'floyd-steinberg';

const shapeRadios = document.querySelectorAll<HTMLInputElement>('input[name="shape"]');

dropzone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => fileInput.files && handleFiles(fileInput.files));
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  if (e.dataTransfer?.files) handleFiles(e.dataTransfer.files);
});

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const f = item.getAsFile();
      if (f) handleFiles([f] as unknown as FileList);
    }
  }
});

[brightnessEl, contrastEl, gammaEl].forEach((el) => {
  el.addEventListener('input', () => {
    updateSliderLabels();
    rerun();
  });
});

ditherPick.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => {
    ditherPick.querySelectorAll('button').forEach((b) => b.classList.remove('sel'));
    btn.classList.add('sel');
    currentDither = btn.dataset.d as DitherMethod;
    rerun();
  });
});

shapeRadios.forEach((r) => r.addEventListener('change', rerun));

dlBtn.addEventListener('click', async () => {
  if (!lastResult) return;
  const blob = await exportPng350dpi(lastResult.after);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const shape = getShape();
  const base = sourceName.replace(/\.[^.]+$/, '') || 'coaster';
  a.href = url;
  a.download = `${base}_${shape}_350dpi.png`;
  a.click();
  URL.revokeObjectURL(url);
});

function updateSliderLabels() {
  const b = +brightnessEl.value;
  const c = +contrastEl.value;
  const g = +gammaEl.value / 100;
  brightnessV.textContent = b > 0 ? `+${b}` : `${b}`;
  contrastV.textContent = c > 0 ? `+${c}` : `${c}`;
  gammaV.textContent = g.toFixed(2);
}

function getShape(): Shape {
  for (const r of shapeRadios) if (r.checked) return r.value as Shape;
  return 'square';
}

async function handleFiles(files: FileList | File[]) {
  const file = (files as FileList)[0];
  if (!file) return;
  sourceName = file.name;
  filenameEl.textContent = file.name;
  try {
    sourceCanvas = await loadImage(file);
    rerun();
  } catch (err) {
    filenameEl.textContent = `⚠️ ${(err as Error).message}`;
    sourceCanvas = null;
    dlBtn.disabled = true;
  }
}

function rerun() {
  if (!sourceCanvas) return;
  const adj: Adjustments = {
    brightness: +brightnessEl.value,
    contrast: +contrastEl.value,
    gamma: +gammaEl.value / 100,
    dither: currentDither,
    shape: getShape(),
  };
  try {
    const result = process(sourceCanvas, adj);
    lastResult = result;
    drawPreview(pvBefore, result.before);
    drawPreview(pvAfter, result.after);
    drawPreview(pvBurn, result.burn);
    renderWarn(result.thinLineRatio, result.detectedType);
    renderSpec(result);
    dlBtn.disabled = false;
  } catch (err) {
    console.error(err);
    filenameEl.textContent = `⚠️ 処理失敗: ${(err as Error).message}`;
  }
}

function drawPreview(canvas: HTMLCanvasElement, img: ImageData) {
  const tmp = document.createElement('canvas');
  tmp.width = img.width;
  tmp.height = img.height;
  tmp.getContext('2d')!.putImageData(img, 0, 0);
  canvas.width = img.width;
  canvas.height = img.height;
  canvas.getContext('2d')!.drawImage(tmp, 0, 0);
}

function renderWarn(ratio: number, type: string) {
  if (type !== 'line' || ratio < 0.4) {
    warnEl.classList.add('hidden');
    return;
  }
  warnEl.classList.remove('hidden');
  warnEl.textContent = `⚠️ 1mm 未満の細い線が多く含まれています。焼き時に飛ぶ可能性があるため、線の太め化を検討してください`;
}

function renderSpec(r: ProcessResult) {
  const s = r.spec;
  const shape = SHAPES[getShape()];
  const ok = (v: boolean) => `<span class="${v ? 'ok' : 'ng'}">${v ? '✓' : '✗'}</span>`;
  const dpi = ok(true);
  const wh = ok(s.width === shape.px && s.height === shape.px);
  const grayOK = ok(s.isGrayscale);
  const lvlOK = ok(s.uniqueGrays <= 5);
  specEl.innerHTML = `
    <b>仕様準拠状況:</b>
    350dpi ${dpi} /
    ${s.width}×${s.height}px ${wh} /
    グレースケール ${grayOK} /
    階調 ${s.uniqueGrays}/5 ${lvlOK}
    （特性判定: ${r.detectedType}）
    <span class="note">★ 焼け色は革焼けの一般的な色味で擬似表示。実機材・革種で実際の色味は変わります</span>
  `;
}

updateSliderLabels();
