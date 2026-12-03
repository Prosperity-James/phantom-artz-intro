// Synthesises every sound effect from scratch (no samples) → public/sfx/*.wav (48 kHz, 24-bit stereo).
// Deterministic: every generator uses a seeded PRNG.  Re-tune parameters here and re-run:
//   node scripts/gen-sfx.mjs && node scripts/mix.mjs
import path from 'node:path';
import {SR, writeWav, fft} from './lib/audio.mjs';
import {ROOT} from './lib/audio.mjs';
import {MUSIC} from '../src/data/music.ts';

const OUT = path.join(ROOT, 'public', 'sfx');

// ── utilities ───────────────────────────────────────────────────────────────
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
const noise = (n, r) => { const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = r() * 2 - 1; return b; };
/** Chamberlin state-variable filter with per-sample cutoff (Hz) and Q. mode: 'lp'|'bp'|'hp' */
function svf(x, cutoff, q, mode = 'bp') {
  const y = new Float32Array(x.length); let low = 0, band = 0;
  for (let i = 0; i < x.length; i++) {
    const fc = typeof cutoff === 'function' ? cutoff(i / SR) : cutoff;
    const f = 2 * Math.sin(Math.PI * Math.min(fc, SR / 6.5) / SR);
    const qq = typeof q === 'function' ? q(i / SR) : q;
    for (let k = 0; k < 2; k++) { // 2x oversampled for stability
      low += f * band; const high = x[i] - low - band / qq; band += f * high;
      if (k === 1) y[i] = mode === 'lp' ? low : mode === 'hp' ? high : band;
    }
  }
  return y;
}
const onepoleLP = (x, fc) => { const a = Math.exp(-2 * Math.PI * fc / SR); const y = new Float32Array(x.length); let s = 0; for (let i = 0; i < x.length; i++) { s = (1 - a) * x[i] + a * s; y[i] = s; } return y; };
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function normalize(chs, peakDb = -1) { let p = 0; for (const c of chs) for (const v of c) p = Math.max(p, Math.abs(v)); const g = Math.pow(10, peakDb / 20) / (p || 1); for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= g; return chs; }
/** equal-power pan of mono → stereo, pan(t) in [-1,1] */
function pan(mono, p) { const L = new Float32Array(mono.length), R = new Float32Array(mono.length); for (let i = 0; i < mono.length; i++) { const v = typeof p === 'function' ? p(i / SR) : p; const a = (clamp(v, -1, 1) + 1) * Math.PI / 4; L[i] = mono[i] * Math.cos(a); R[i] = mono[i] * Math.sin(a); } return [L, R]; }
/** Fade the last `sec` to zero to avoid clicks. */
function tailFade(chs, sec = 0.01) { const n = Math.floor(sec * SR); for (const c of chs) for (let i = 0; i < n; i++) c[c.length - 1 - i] *= i / n; return chs; }
/** Synthetic stereo room: FFT convolution with decorrelated exponentially-decaying filtered noise. */
function reverb([L, R], {mix = 0.2, decay = 1.2, tone = 5000, seed = 7, pre = 0.012}) {
  const irLen = Math.floor(decay * SR); const outLen = L.length + irLen; let N = 1; while (N < outLen) N <<= 1;
  const res = [];
  for (let ch = 0; ch < 2; ch++) {
    const r = rng(seed + ch * 101); const ir = onepoleLP(noise(irLen, r), tone);
    const preN = Math.floor(pre * SR);
    for (let i = 0; i < irLen; i++) ir[i] *= i < preN ? 0 : Math.exp(-6.9 * (i - preN) / (irLen - preN));
    let e = 0; for (const v of ir) e += v * v; const g = 1 / Math.sqrt(e);
    const xr = new Float64Array(N), xi = new Float64Array(N), hr = new Float64Array(N), hi = new Float64Array(N);
    const src = ch === 0 ? L : R; for (let i = 0; i < src.length; i++) xr[i] = src[i]; for (let i = 0; i < irLen; i++) hr[i] = ir[i] * g;
    fft(xr, xi); fft(hr, hi);
    for (let i = 0; i < N; i++) { const a = xr[i] * hr[i] - xi[i] * hi[i], b = xr[i] * hi[i] + xi[i] * hr[i]; xr[i] = a; xi[i] = -b; } // conj for inverse via forward fft
    fft(xr, xi);
    const out = new Float32Array(outLen); for (let i = 0; i < outLen; i++) out[i] = (i < src.length ? src[i] * (1 - mix * 0.5) : 0) + mix * 0.35 * xr[i] / N;
    res.push(out);
  }
  return res;
}
const save = (name, chs, peak = -1) => { tailFade(chs); normalize(chs, peak); writeWav(path.join(OUT, name + '.wav'), chs); console.log('sfx', name, (chs[0].length / SR).toFixed(2) + 's'); };

// Song key → pentatonic scale for pitched effects
const tonicMidi = 60 + (MUSIC.keyTonic ?? 1); // C#4 when the analysis finds C#
const PENTA = MUSIC.keyMode === 'minor' ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const scaleNote = (deg, oct = 1) => hz(tonicMidi + 12 * oct + PENTA[((deg % 5) + 5) % 5] + 12 * Math.floor(deg / 5));

// ── wooshes ────────────────────────────────────────────────────────────────
function woosh({dur, dir, rising = true, seed}) {
  const r = rng(seed), n = Math.ceil(dur * SR); const x = noise(n, r);
  const lo = 260 + r() * 80, hi = 3600 + r() * 1500;
  const peakAt = rising ? 0.68 : 0.3;
  const cut = (t) => { const u = t / dur; const s = rising ? smooth(u) : 1 - smooth(u); return lo * Math.pow(hi / lo, s); };
  const body = svf(x, cut, 1.4, 'bp');
  const air = svf(noise(n, r), (t) => cut(t) * 2.2, 0.8, 'bp');
  const env = (t) => { const u = t / dur; return u < peakAt ? Math.pow(u / peakAt, 1.8) : Math.pow(1 - (u - peakAt) / (1 - peakAt), 2.2); };
  const m = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; m[i] = env(t) * (body[i] + 0.35 * air[i]); }
  const p0 = dir === 'lr' ? -0.75 : 0.75; return pan(m, (t) => p0 + (-2 * p0) * smooth(clamp(t / dur, 0, 1)));
}
const W = {short: 0.38, medium: 0.72, long: 1.35};
let seed = 11;
for (const [len, d] of Object.entries(W)) for (const dir of ['lr', 'rl']) for (const v of [1, 2]) {
  const s = woosh({dur: d * (v === 2 ? 1.12 : 1), dir, rising: v === 1, seed: seed++});
  save(`woosh-${len}-${dir}-${v}`, reverb(s, {mix: 0.18, decay: 0.9, seed: seed}), -2);
}
// soft swell (dot → blob): long rising filtered noise + warm tonal bed on the tonic
{
  const dur = 1.6, n = Math.ceil(dur * SR), r = rng(901), x = noise(n, r);
  const body = svf(x, (t) => 200 * Math.pow(12, smooth(t / dur)), 2.2, 'bp');
  const m = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / dur; const e = Math.sin(Math.PI * Math.pow(u, 0.7)) ** 2; m[i] = e * (body[i] * 0.8 + 0.25 * Math.sin(2 * Math.PI * scaleNote(0, -1) * t) * smooth(u)); }
  save('swell-1', reverb(pan(m, 0), {mix: 0.3, decay: 1.6, seed: 3}), -3);
}

// ── paper: slide, flutter, page flip, pencil scribble ─────────────────────
function crinkles(m, r, count, dur, level = 0.6) {
  for (let k = 0; k < count; k++) {
    const at = Math.floor(r() * (dur - 0.02) * SR), len = Math.floor((0.002 + r() * 0.006) * SR), a = level * (0.3 + r() * 0.7);
    for (let i = 0; i < len && at + i < m.length; i++) m[at + i] += a * (r() * 2 - 1) * Math.exp(-i / (len * 0.25));
  }
}
function paperSlide(seed, dur = 0.62) {
  const r = rng(seed), n = Math.ceil(dur * SR); const x = noise(n, r);
  const b = svf(x, (t) => 1400 + 1400 * Math.sin(Math.PI * t / dur), 0.9, 'bp');
  const m = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / dur; const e = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 1.5); const fr = 0.8 + 0.2 * Math.sin(2 * Math.PI * 23 * t + 3 * Math.sin(2 * Math.PI * 3 * t)); m[i] = b[i] * e * fr; }
  crinkles(m, r, 14, dur, 0.25);
  const hp = svf(m, 900, 0.7, 'hp'); return pan(hp, (t) => 0.4 - 0.8 * t / dur);
}
function paperFlutter(seed, dur = 0.7) {
  const r = rng(seed), n = Math.ceil(dur * SR); const x = noise(n, r);
  const b = svf(x, 3200, 0.8, 'bp'); const m = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / dur; ph += 2 * Math.PI * (18 + 22 * Math.sin(Math.PI * u)) / SR; const am = Math.pow(0.5 + 0.5 * Math.sin(ph), 3); m[i] = b[i] * am * Math.sin(Math.PI * u) ** 0.8; }
  crinkles(m, r, 24, dur, 0.35);
  return pan(m, (t) => -0.5 + t / dur);
}
function pageFlip(seed, dur = 0.42) {
  const r = rng(seed), n = Math.ceil(dur * SR); const x = noise(n, r);
  const b = svf(x, (t) => 900 + 3800 * smooth(t / dur), 1.1, 'bp'); const m = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = i / n; m[i] = b[i] * Math.pow(u, 1.4) * (u < 0.86 ? 1 : Math.exp(-(u - 0.86) * 40)); }
  // the "snap" of the page landing
  const at = Math.floor(0.84 * n); for (let i = 0; i < 0.03 * SR && at + i < n; i++) m[at + i] += 0.9 * (r() * 2 - 1) * Math.exp(-i / (0.004 * SR));
  return pan(svf(m, 500, 0.7, 'hp'), (t) => 0.6 - 1.2 * t / dur);
}
function scribble(seed, dur = 1.3) {
  const r = rng(seed), n = Math.ceil(dur * SR); const x = noise(n, r);
  const b = svf(x, 4200, 1.6, 'bp'); const m = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / dur; ph += 2 * Math.PI * (5.5 + 2 * Math.sin(2 * Math.PI * 0.7 * t)) / SR; const stroke = Math.pow(Math.abs(Math.sin(ph)), 0.6); m[i] = b[i] * stroke * Math.min(1, u * 8) * Math.min(1, (1 - u) * 6); }
  crinkles(m, r, 30, dur, 0.12);
  return pan(m, (t) => 0.3 * Math.sin(2 * Math.PI * 0.8 * t));
}
save('paper-slide-1', reverb(paperSlide(201), {mix: 0.12, decay: 0.6}), -3);
save('paper-slide-2', reverb(paperSlide(202, 0.75), {mix: 0.12, decay: 0.6}), -3);
save('paper-flutter-1', reverb(paperFlutter(203), {mix: 0.12, decay: 0.6}), -3);
save('page-flip-1', reverb(pageFlip(204), {mix: 0.14, decay: 0.7}), -2);
save('page-flip-2', reverb(pageFlip(205, 0.48), {mix: 0.14, decay: 0.7}), -2);
save('scribble-1', scribble(206), -6);
save('scribble-2', scribble(207, 1.1), -6);

// ── chimes (FM bells pitched to the song's pentatonic) ─────────────────────
function bell(f, seed, dur = 2.2, bright = 1) {
  const r = rng(seed), n = Math.ceil(dur * SR), L = new Float32Array(n), R = new Float32Array(n);
  const det = 1 + (r() - 0.5) * 0.002;
  for (let i = 0; i < n; i++) {
    const t = i / SR; const env = Math.min(1, t / 0.004) * Math.exp(-t * 2.4); const idx = bright * 2.2 * Math.exp(-t * 7);
    const s = (ff) => Math.sin(2 * Math.PI * ff * t + idx * Math.sin(2 * Math.PI * ff * 3.5 * t)) + 0.22 * Math.sin(2 * Math.PI * ff * 2.76 * t) * Math.exp(-t * 5) + 0.12 * Math.sin(2 * Math.PI * ff * 5.4 * t) * Math.exp(-t * 9);
    L[i] = env * s(f); R[i] = env * s(f * det);
  }
  return [L, R];
}
const chimeDeg = [0, 2, 3, 4, 7]; // root, 3rd, 5th, 6th, octave 3rd → pleasant, never dissonant with the track
chimeDeg.forEach((d, i) => save(`chime-${i + 1}`, reverb(bell(scaleNote(d, 1), 300 + i, 2.2, 0.8 + 0.1 * i), {mix: 0.35, decay: 2.2, seed: 40 + i, tone: 6000}), -3));

// ── clicks / taps / keyboard ticks ────────────────────────────────────────
function click(seed, {tone = 2400, len = 0.05, body = 0.6} = {}) {
  const r = rng(seed), n = Math.ceil(len * SR), m = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; m[i] = (r() * 2 - 1) * Math.exp(-t / 0.0012) + body * Math.sin(2 * Math.PI * tone * t) * Math.exp(-t / 0.008); }
  return pan(svf(m, 600, 0.7, 'hp'), (r() - 0.5) * 0.4);
}
[2600, 2100, 3000, 1800].forEach((tone, i) => save(`click-${i + 1}`, reverb(click(500 + i, {tone}), {mix: 0.1, decay: 0.4}), -3));
save('click-ui', reverb(click(510, {tone: 1500, len: 0.08, body: 0.9}), {mix: 0.1, decay: 0.4}), -3);
function key(seed) {
  const r = rng(seed), n = Math.ceil(0.09 * SR), m = new Float32Array(n); const rel = Math.floor((0.035 + r() * 0.02) * SR);
  for (let i = 0; i < n; i++) { const t = i / SR; m[i] = (r() * 2 - 1) * Math.exp(-t / 0.0015) * 0.9; if (i >= rel) m[i] += 0.4 * (r() * 2 - 1) * Math.exp(-(i - rel) / SR / 0.001); }
  const b = svf(m, 2800 + r() * 1500, 1.2, 'bp'); return pan(b, (r() - 0.5) * 0.5);
}
for (let i = 1; i <= 4; i++) save(`key-${i}`, key(600 + i), -3);

// ── pops ───────────────────────────────────────────────────────────────────
function pop(seed, {f0 = 900, f1 = 280, len = 0.16, sub = 0.3} = {}) {
  const r = rng(seed), n = Math.ceil(len * SR), m = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / SR; const f = f1 + (f0 - f1) * Math.exp(-t / 0.012); ph += 2 * Math.PI * f / SR; m[i] = Math.sin(ph) * Math.min(1, t / 0.0015) * Math.exp(-t / 0.035) + sub * Math.sin(2 * Math.PI * 90 * t) * Math.exp(-t / 0.05) + 0.08 * (r() * 2 - 1) * Math.exp(-t / 0.002); }
  return pan(m, 0);
}
save('pop-dot', reverb(pop(700, {f0: scaleNote(0, 1), f1: scaleNote(0, 0), len: 0.5, sub: 0.45}), {mix: 0.3, decay: 1.8, seed: 9}), -2);
save('pop-1', reverb(pop(701, {f0: 1100, f1: 330}), {mix: 0.2, decay: 0.8}), -3);
save('pop-2', reverb(pop(702, {f0: 950, f1: 300}), {mix: 0.2, decay: 0.8}), -3);
save('pop-3', reverb(pop(703, {f0: 1250, f1: 380}), {mix: 0.2, decay: 0.8}), -3);

// ── risers ─────────────────────────────────────────────────────────────────
function riser(seed, dur) {
  const r = rng(seed), n = Math.ceil(dur * SR), x = noise(n, r);
  const b = svf(x, (t) => 250 * Math.pow(28, Math.pow(t / dur, 1.6)), (t) => 1.2 + 3 * t / dur, 'bp');
  const m = new Float32Array(n); let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = t / dur; const e = Math.pow(u, 2.2);
    const f = scaleNote(0, -2) * Math.pow(2, 2 * Math.pow(u, 1.5)); p1 += 2 * Math.PI * f / SR; p2 += 2 * Math.PI * f * 1.5 / SR;
    const tone = (Math.sin(p1) + 0.4 * Math.sin(2 * p1) + 0.3 * Math.sin(p2)) * 0.22;
    const trem = 1 - 0.25 * u * (0.5 + 0.5 * Math.sin(2 * Math.PI * (4 + 14 * u * u) * t));
    m[i] = e * trem * (b[i] * 0.9 + tone) * (u > 0.985 ? (1 - u) / 0.015 : 1);
  }
  return pan(m, (t) => 0.15 * Math.sin(2 * Math.PI * 0.5 * t));
}
save('riser-1', reverb(riser(801, 1.74), {mix: 0.22, decay: 1.4, seed: 12}), -2);
save('riser-2', reverb(riser(802, 1.53), {mix: 0.22, decay: 1.4, seed: 13}), -2);

// ── impacts / deep hits ─────────────────────────────────────────────────────
function impact(seed, {len = 2.2, fsub = 44, click = 0.6, tail = 0.5} = {}) {
  const r = rng(seed), n = Math.ceil(len * SR), m = new Float32Array(n); let ph = 0;
  const nz = onepoleLP(noise(n, r), 900);
  for (let i = 0; i < n; i++) {
    const t = i / SR; const f = fsub + 110 * Math.exp(-t / 0.03); ph += 2 * Math.PI * f / SR;
    const sub = Math.sin(ph) * Math.min(1, t / 0.002) * Math.exp(-t / 0.55);
    const thump = click * (r() * 2 - 1) * Math.exp(-t / 0.006);
    const rumble = tail * nz[i] * 3 * Math.exp(-t / 0.5) * Math.min(1, t / 0.01);
    m[i] = sub + thump + rumble;
  }
  return pan(m, 0);
}
save('impact-1', reverb(impact(901, {fsub: scaleNote(0, -3)}), {mix: 0.3, decay: 2.4, tone: 2500, seed: 21}), -1.5);
save('impact-2', reverb(impact(902, {fsub: scaleNote(0, -3) * 0.95, click: 0.8, tail: 0.7}), {mix: 0.32, decay: 2.6, tone: 2200, seed: 22}), -1.5);
save('impact-3', reverb(impact(903, {fsub: scaleNote(4, -4), click: 0.5, tail: 0.6}), {mix: 0.3, decay: 2.2, tone: 2600, seed: 23}), -1.5);

// ── rubber-stamp press: low thud + papery slap + tiny ink-lift ─────────────
{
  const len = 1.4, n = Math.ceil(len * SR), r = rng(990), m = new Float32Array(n); let ph = 0;
  const slap = svf(noise(n, r), 2200, 0.9, 'bp');
  for (let i = 0; i < n; i++) {
    const t = i / SR; const f = 52 + 70 * Math.exp(-t / 0.025); ph += 2 * Math.PI * f / SR;
    const thud = 1.0 * Math.sin(ph) * Math.min(1, t / 0.0015) * Math.exp(-t / 0.16);
    const s = 1.2 * slap[i] * Math.exp(-t / 0.018);
    const knock = 0.5 * (r() * 2 - 1) * Math.exp(-t / 0.0025);
    const lift = t > 0.32 ? 0.12 * slap[i] * Math.exp(-(t - 0.32) / 0.03) : 0;
    m[i] = thud + s + knock + lift;
  }
  save('stamp', reverb(pan(m, 0), {mix: 0.25, decay: 1.4, tone: 3500, seed: 31}), -1);
}
console.log('done');
