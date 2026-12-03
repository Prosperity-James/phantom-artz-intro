// Shared audio helpers: ffmpeg decode, WAV IO, FFT, loudness (BS.1770 approximation).
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..');
export const FFMPEG = path.join(ROOT, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
export const SR = 48000;

/** Decode any audio file to interleaved stereo float32 @ 48 kHz using Remotion's bundled ffmpeg. */
export function decodeStereo(file) {
  // Remotion's ffmpeg build has no raw f32le muxer, so decode to a 24-bit WAV temp file.
  const tmp = path.join(ROOT, 'out', 'tmp', 'decode-' + path.basename(file) + '.wav');
  fs.mkdirSync(path.dirname(tmp), {recursive: true});
  const r = spawnSync(FFMPEG, ['-v', 'error', '-y', '-i', file, '-vn', '-ac', '2', '-ar', String(SR), '-c:a', 'pcm_s24le', tmp], {maxBuffer: 1 << 26});
  if (r.status !== 0) throw new Error('ffmpeg decode failed: ' + r.stderr.toString());
  const [L, R] = readWav(tmp);
  return {L, R, n: L.length};
}

/** Write a 24-bit (default) or 16-bit PCM WAV, stereo or mono. channels: Float32Array[] */
export function writeWav(file, channels, bits = 24) {
  const nch = channels.length, n = channels[0].length, bps = bits / 8;
  const data = Buffer.alloc(n * nch * bps);
  let o = 0;
  for (let i = 0; i < n; i++) for (let c = 0; c < nch; c++) {
    let v = Math.max(-1, Math.min(1, channels[c][i]));
    if (bits === 16) { data.writeInt16LE(Math.round(v * 32767), o); o += 2; }
    else { const iv = Math.round(v * 8388607); data.writeIntLE(iv, o, 3); o += 3; }
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(nch, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * nch * bps, 28); h.writeUInt16LE(nch * bps, 32); h.writeUInt16LE(bits, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, Buffer.concat([h, data]));
}

/** Read a PCM WAV written by writeWav (16/24 bit). Returns Float32Array[] channels. */
export function readWav(file) {
  const b = fs.readFileSync(file);
  const nch = b.readUInt16LE(22), bits = b.readUInt16LE(34);
  let off = 12; let dataOff = 0, dataLen = 0;
  while (off < b.length) { const id = b.toString('ascii', off, off + 4), len = b.readUInt32LE(off + 4); if (id === 'data') { dataOff = off + 8; dataLen = len; break; } off += 8 + len; }
  const bps = bits / 8, n = dataLen / (bps * nch);
  const ch = Array.from({length: nch}, () => new Float32Array(n));
  let o = dataOff;
  for (let i = 0; i < n; i++) for (let c = 0; c < nch; c++) {
    ch[c][i] = bits === 16 ? b.readInt16LE(o) / 32768 : b.readIntLE(o, 3) / 8388608; o += bps;
  }
  return ch;
}

/** In-place radix-2 complex FFT. */
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

/** Biquad filter (RBJ cookbook) applied to a Float32Array, returns new array. */
export function biquad(x, {b0, b1, b2, a1, a2}) {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}

/** ITU-R BS.1770-4 K-weighting coefficients at 48 kHz. */
const K1 = {b0: 1.53512485958697, b1: -2.69169618940638, b2: 1.19839281085285, a1: -1.69065929318241, a2: 0.73248077421585};
const K2 = {b0: 1.0, b1: -2.0, b2: 1.0, a1: -1.99004745483398, a2: 0.99007225036621};

/** Integrated loudness (LUFS) with absolute (-70) and relative (-10 LU) gating, 400 ms blocks / 75% overlap. */
export function integratedLoudness(channels) {
  const kw = channels.map((c) => biquad(biquad(c, K1), K2));
  const n = kw[0].length, block = Math.round(0.4 * SR), hop = Math.round(0.1 * SR);
  const zs = [];
  for (let s = 0; s + block <= n; s += hop) {
    let z = 0; for (const c of kw) { let acc = 0; for (let i = s; i < s + block; i++) acc += c[i] * c[i]; z += acc / block; }
    zs.push(z);
  }
  const L = (z) => -0.691 + 10 * Math.log10(z);
  const abs = zs.filter((z) => L(z) > -70);
  const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
  const rel = L(mean(abs)) - 10;
  const gated = abs.filter((z) => L(z) > rel);
  return L(mean(gated));
}

/** Short-term loudness curve (3 s window) every hop seconds. */
export function shortTermLoudness(channels, hopSec = 0.5) {
  const kw = channels.map((c) => biquad(biquad(c, K1), K2));
  const n = kw[0].length, win = 3 * SR, hop = Math.round(hopSec * SR), out = [];
  for (let s = 0; s + win <= n; s += hop) { let z = 0; for (const c of kw) { let a = 0; for (let i = s; i < s + win; i += 4) a += c[i] * c[i]; z += a / (win / 4); } out.push({t: (s + win) / SR, lufs: -0.691 + 10 * Math.log10(z + 1e-12)}); }
  return out;
}

/** Approximate true peak via 4x oversampling (windowed-sinc interpolation). Returns dBTP. */
export function truePeak(channels) {
  const taps = 16; let peak = 0;
  const kern = [];
  for (let ph = 1; ph < 4; ph++) { const k = []; for (let t = -taps; t < taps; t++) { const x = t + 1 - ph / 4 - 1 + 0; const d = (t - ph / 4) + 0; const xx = -d; const s = xx === 0 ? 1 : Math.sin(Math.PI * xx) / (Math.PI * xx); const w = 0.5 + 0.5 * Math.cos(Math.PI * xx / (taps + 1)); k.push(s * w); } kern.push(k); }
  for (const c of channels) {
    for (let i = 0; i < c.length; i++) {
      const a = Math.abs(c[i]); if (a > peak) peak = a;
      if (a < 0.5) continue; // only interpolate near loud samples (cheap)
      for (const k of kern) { let v = 0; for (let t = -taps; t < taps; t++) { const j = i + t; if (j >= 0 && j < c.length) v += c[j] * k[t + taps]; } if (Math.abs(v) > peak) peak = Math.abs(v); }
    }
  }
  return 20 * Math.log10(peak);
}

export const db = (x) => 20 * Math.log10(Math.max(1e-9, x));
export const undb = (d) => Math.pow(10, d / 20);
