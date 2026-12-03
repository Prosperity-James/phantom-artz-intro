// Detects the white drawing canvas inside the iPad-app screenshots and crops the app UI away
// (crop/rotate only — pixels are untouched). Writes public/assets/seq/*.png
//   node scripts/crop-screens.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT, FFMPEG} from './lib/audio.mjs';

function decodePng(file) {
  const b = fs.readFileSync(file); let o = 8; let w, h, ct, idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error('unsupported png'); }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const bpp = {2: 3, 6: 4, 0: 1, 4: 2}[ct]; const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp, out = Buffer.alloc(w * h * bpp); let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0, up = prev[x], c = x >= bpp ? prev[x - bpp] : 0; let v = line[x];
      if (ft === 1) v += a; else if (ft === 2) v += up; else if (ft === 3) v += (a + up) >> 1;
      else if (ft === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[x] = v & 255;
    }
    prev = cur;
  }
  const lum = (x, y) => { const i = (y * w + x) * bpp; return bpp >= 3 ? (out[i] + out[i + 1] + out[i + 2]) / 3 : out[i]; };
  return {w, h, lum};
}

function canvasBounds({w, h, lum}) {
  // a column/row belongs to the canvas if >60% of its sampled pixels are near-white
  const colWhite = (x) => { let c = 0, t = 0; for (let y = Math.floor(h * 0.1); y < h * 0.9; y += 4) { t++; if (lum(x, y) > 235) c++; } return c / t; };
  const rowWhite = (y, x0, x1) => { let c = 0, t = 0; for (let x = x0; x < x1; x += 4) { t++; if (lum(x, y) > 235) c++; } return c / t; };
  const cols = []; for (let x = 0; x < w; x++) cols.push(colWhite(x));
  // canvas edge = where the dark UI border stops: scan from each side for first column with whiteness > 0.3
  let x0 = 0; while (x0 < w && cols[x0] < 0.3) x0++;
  let x1 = w - 1; while (x1 > 0 && cols[x1] < 0.3) x1--;
  let y0 = 0; while (y0 < h && rowWhite(y0, x0 + 20, x1 - 20) < 0.3) y0++;
  let y1 = h - 1; while (y1 > 0 && rowWhite(y1, x0 + 20, x1 - 20) < 0.3) y1--;
  // edges may contain artwork lines; tighten by 2 px to avoid the grey border
  return {x: x0 + 2, y: y0 + 2, w: x1 - x0 - 3, h: y1 - y0 - 3};
}

const jobs = [
  {src: 'IMG_0839.PNG', out: 'sketch.png', rotate: 'transpose=1'}, // canvas is shown rotated 90° CCW in the app; rotate back CW
  {src: 'IMG_0840.PNG', out: 'lineart.png'},
  {src: 'IMG_0324.PNG', out: 'layout-a.png'},
  {src: 'IMG_0347.PNG', out: 'layout-b.png'},
];
const outDir = path.join(ROOT, 'public', 'assets', 'seq');
fs.mkdirSync(outDir, {recursive: true});
for (const j of jobs) {
  const file = path.join(ROOT, 'public', 'assets', 'raw', j.src);
  const img = decodePng(file); const b = canvasBounds(img);
  console.log(j.src, img.w + 'x' + img.h, '-> canvas', b, 'aspect', (Math.max(b.w, b.h) / Math.min(b.w, b.h)).toFixed(4));
  const vf = [`crop=${b.w}:${b.h}:${b.x}:${b.y}`, j.rotate].filter(Boolean).join(',');
  const r = spawnSync(FFMPEG, ['-v', 'error', '-y', '-i', file, '-vf', vf, path.join(outDir, j.out)]);
  if (r.status !== 0) throw new Error(r.stderr.toString());
}
// the finished colour piece is already clean — copy as-is
fs.copyFileSync(path.join(ROOT, 'public', 'assets', 'raw', 'IMG_0845.PNG'), path.join(outDir, 'final.png'));
console.log('done');
