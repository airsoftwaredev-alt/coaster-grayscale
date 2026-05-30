const PNG_SIG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export async function exportPng350dpi(img: ImageData): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  c.getContext('2d')!.putImageData(img, 0, 0);
  const blob = await new Promise<Blob>((res, rej) => {
    c.toBlob((b) => (b ? res(b) : rej(new Error('PNG生成失敗'))), 'image/png');
  });
  const buf = new Uint8Array(await blob.arrayBuffer());
  const dpi = 350;
  const dpm = Math.round(dpi / 0.0254);
  const phys = buildPhysChunk(dpm, dpm, 1);
  const out = injectAfterIhdr(buf, phys);
  return new Blob([out as BlobPart], { type: 'image/png' });
}

function buildPhysChunk(xDpm: number, yDpm: number, unit: number): Uint8Array {
  const data = new Uint8Array(9);
  const dv = new DataView(data.buffer);
  dv.setUint32(0, xDpm);
  dv.setUint32(4, yDpm);
  data[8] = unit;
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, 9);
  const type = new TextEncoder().encode('pHYs');
  const typeData = new Uint8Array(13);
  typeData.set(type, 0);
  typeData.set(data, 4);
  const crc = crc32(typeData);
  const crcBuf = new Uint8Array(4);
  new DataView(crcBuf.buffer).setUint32(0, crc);
  const out = new Uint8Array(4 + 4 + 9 + 4);
  out.set(len, 0);
  out.set(type, 4);
  out.set(data, 8);
  out.set(crcBuf, 17);
  return out;
}

function injectAfterIhdr(png: Uint8Array, chunk: Uint8Array): Uint8Array {
  for (let i = 0; i < 8; i++) {
    if (png[i] !== PNG_SIG[i]) throw new Error('PNG署名異常');
  }
  let pos = 8;
  const ihdrLen = new DataView(png.buffer, png.byteOffset + pos, 4).getUint32(0);
  const ihdrEnd = pos + 4 + 4 + ihdrLen + 4;
  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, ihdrEnd), 0);
  out.set(chunk, ihdrEnd);
  out.set(png.subarray(ihdrEnd), ihdrEnd + chunk.length);
  return out;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
