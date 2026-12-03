// Analyse "Levels To This": RMS energy, onset envelope, tempo, beat grid, downbeats, key.
// Picks the best 90 s excerpt and writes:
//   src/data/music.ts          (excerpt start, beats/downbeats relative to video t=0, key, tempo)
//   src/data/spectrum.ts       (per-video-frame band energies of the excerpt, for visualisers)
//   out/analysis/analysis.json (full-song analysis, for the README / plots)
// Usage: node scripts/analyze-music.mjs [--start <sec>]   (--start overrides automatic excerpt choice)
import fs from 'node:fs';
import path from 'node:path';
import {decodeStereo, fft, SR, ROOT} from './lib/audio.mjs';

const MUSIC = path.join(ROOT, 'public', 'assets', 'music', 'levels-to-this.m4a');
const DUR = 90, FPS = 30;
const {L, R, n} = decodeStereo(MUSIC);
const mono = new Float32Array(n); for (let i = 0; i < n; i++) mono[i] = 0.5 * (L[i] + R[i]);
console.log('decoded', (n / SR).toFixed(2), 's');

// ---------- STFT ----------
const N = 2048, HOP = 512, hopSec = HOP / SR;
const frames = Math.floor((n - N) / HOP);
const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
const nb = N / 2;
let prev = new Float32Array(nb);
const flux = new Float32Array(frames), lowFlux = new Float32Array(frames), rmsF = new Float32Array(frames);
const chroma = new Float64Array(12);
const re = new Float64Array(N), im = new Float64Array(N);
for (let f = 0; f < frames; f++) {
  const s = f * HOP; let e = 0;
  for (let i = 0; i < N; i++) { const v = mono[s + i]; re[i] = v * win[i]; im[i] = 0; e += v * v; }
  rmsF[f] = Math.sqrt(e / N);
  fft(re, im);
  let fl = 0, lf = 0; const cur = new Float32Array(nb);
  for (let k = 1; k < nb; k++) {
    const mag = Math.hypot(re[k], im[k]); const lm = Math.log1p(100 * mag); cur[k] = lm;
    const d = lm - prev[k]; if (d > 0) { fl += d; if (k * SR / N < 150) lf += d; }
    const hz = k * SR / N;
    if (hz > 60 && hz < 2000 && f % 4 === 0) { const midi = 69 + 12 * Math.log2(hz / 440); chroma[((Math.round(midi) % 12) + 12) % 12] += mag; }
  }
  flux[f] = fl; lowFlux[f] = lf; prev = cur;
}
// normalise onset envelope: subtract local mean, half-wave rectify, unit std
function normEnv(x) {
  const w = Math.round(0.5 / hopSec), y = new Float32Array(x.length); let acc = 0; const q = [];
  for (let i = 0; i < x.length; i++) { q.push(x[i]); acc += x[i]; if (q.length > w) acc -= q.shift(); y[i] = Math.max(0, x[i] - acc / q.length); }
  let m = 0; for (const v of y) m += v * v; const sd = Math.sqrt(m / y.length) || 1; for (let i = 0; i < y.length; i++) y[i] /= sd; return y;
}
const onset = normEnv(flux), lowOn = normEnv(lowFlux);

// ---------- tempo via autocorrelation ----------
let best = 0, bestLag = 0;
for (let bpm = 70; bpm <= 180; bpm += 0.1) {
  const lag = 60 / bpm / hopSec; let acc = 0;
  for (let i = 0; i + 4 * lag < frames; i += 1) {
    const j = Math.round(i + lag), j2 = Math.round(i + 2 * lag);
    acc += onset[i] * (onset[j] + 0.5 * onset[j2]);
  }
  const weight = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 1.0, 2)); // mild prior around 120
  if (acc * weight > best) { best = acc * weight; bestLag = lag; }
}
const tempo = 60 / (bestLag * hopSec);
console.log('tempo ~', tempo.toFixed(2), 'BPM');

// ---------- DP beat tracker (Ellis 2007) ----------
const P = bestLag, alpha = 400;
const score = new Float64Array(frames), back = new Int32Array(frames).fill(-1);
for (let t = 0; t < frames; t++) {
  let bs = 0, bi = -1;
  for (let tau = Math.round(t - 2 * P); tau <= t - Math.round(P / 2); tau++) {
    if (tau < 0) continue;
    const c = score[tau] - alpha * Math.pow(Math.log((t - tau) / P), 2);
    if (bi < 0 || c > bs) { bs = c; bi = tau; }
  }
  score[t] = onset[t] + (bi >= 0 ? bs : 0); back[t] = bi;
}
let t = 0; for (let i = frames - Math.round(P); i < frames; i++) if (score[i] > score[t]) t = i;
const beatFrames = []; while (t >= 0) { beatFrames.push(t); t = back[t]; }
beatFrames.reverse();
const beats = beatFrames.map((f) => (f * HOP + N / 2) / SR);
// downbeat phase: which beat index mod 4 carries the most low-end onset
const phaseScore = [0, 0, 0, 0];
beatFrames.forEach((f, i) => { let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, lowOn[f + k] || 0); phaseScore[i % 4] += m; });
const dPhase = phaseScore.indexOf(Math.max(...phaseScore));
const downbeats = beats.filter((_, i) => i % 4 === dPhase);
console.log('beats', beats.length, 'downbeat phase', dPhase, phaseScore.map((v) => v.toFixed(0)).join(','));

// ---------- key (Krumhansl-Schmuckler) ----------
const major = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const minor = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function corr(a, b) { const ma = a.reduce((p, q) => p + q) / 12, mb = b.reduce((p, q) => p + q) / 12; let s = 0, sa = 0, sb = 0; for (let i = 0; i < 12; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return s / Math.sqrt(sa * sb); }
let key = {r: -2};
for (let k = 0; k < 12; k++) for (const [mode, prof] of [['major', major], ['minor', minor]]) {
  const rot = prof.map((_, i) => prof[(i - k + 12) % 12]); const r = corr([...chroma], rot);
  if (r > key.r) key = {r, tonic: k, mode, name: names[k] + ' ' + mode};
}
console.log('key', key.name, key.r.toFixed(3));

// ---------- RMS per 0.5 s & excerpt selection ----------
const seg = 0.5, segN = Math.floor(n / SR / seg), rmsSeg = [];
for (let s = 0; s < segN; s++) { let e = 0; const a = Math.floor(s * seg * SR), b = Math.floor((s + 1) * seg * SR); for (let i = a; i < b; i++) e += mono[i] * mono[i]; rmsSeg.push(20 * Math.log10(Math.sqrt(e / (b - a)) + 1e-9)); }
const songDur = n / SR;
let choice = null;
const argStart = process.argv.indexOf('--start');
for (const d of downbeats) {
  if (d + DUR > songDur - 1 || d < 2) continue;
  const a = Math.floor(d / seg), b = Math.floor((d + DUR) / seg);
  const w = rmsSeg.slice(a, b), mean = w.reduce((p, q) => p + q) / w.length;
  const sd = Math.sqrt(w.reduce((p, q) => p + (q - mean) ** 2, 0) / w.length);
  const minW = Math.min(...w.slice(4, -8)); // dips (excluding fade regions)
  // onset regularity in window = steady section
  const fa = Math.floor(d / hopSec), fb = Math.floor((d + DUR) / hopSec); let on = 0; for (let i = fa; i < fb; i++) on += onset[i]; on /= (fb - fa);
  const sc = mean - 0.6 * sd + 0.15 * minW + 2 * on;
  if (!choice || sc > choice.score) choice = {start: d, score: sc, mean, sd, minW};
}
if (argStart > 0) { const want = parseFloat(process.argv[argStart + 1]); const d = downbeats.reduce((p, q) => Math.abs(q - want) < Math.abs(p - want) ? q : p); choice = {start: d, score: 0, manual: true}; }
console.log('excerpt start', choice.start.toFixed(3), choice);
const start = choice.start;

// ---------- excerpt-relative beat data ----------
const rel = (arr) => arr.map((b) => +(b - start).toFixed(4)).filter((b) => b >= 0 && b <= DUR);
const exBeats = rel(beats), exDown = rel(downbeats);
// onset strength at each beat (for accenting)
const beatStrength = exBeats.map((b) => { const f = Math.round((b + start) / hopSec); let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, onset[f + k] || 0); return +m.toFixed(2); });

// ---------- per-video-frame spectrum of excerpt (24 log bands + rms) ----------
const BANDS = 24, FN = 4096;
const edges = []; for (let i = 0; i <= BANDS; i++) edges.push(40 * Math.pow(16000 / 40, i / BANDS));
const win2 = new Float32Array(FN); for (let i = 0; i < FN; i++) win2[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / FN);
const spec = [], frameRms = [];
const re2 = new Float64Array(FN), im2 = new Float64Array(FN);
for (let fr = 0; fr < DUR * FPS; fr++) {
  const c = Math.floor((start + fr / FPS) * SR); let e = 0;
  for (let i = 0; i < FN; i++) { const v = mono[c - FN / 2 + i] || 0; re2[i] = v * win2[i]; im2[i] = 0; }
  for (let i = -800; i < 800; i++) { const v = mono[c + i] || 0; e += v * v; }
  frameRms.push(Math.sqrt(e / 1600));
  fft(re2, im2);
  const row = [];
  for (let b = 0; b < BANDS; b++) {
    const k0 = Math.max(1, Math.floor(edges[b] * FN / SR)), k1 = Math.max(k0 + 1, Math.floor(edges[b + 1] * FN / SR)); let m = 0;
    for (let k = k0; k < k1; k++) m += Math.hypot(re2[k], im2[k]); m /= (k1 - k0);
    row.push(20 * Math.log10(m + 1e-9));
  }
  spec.push(row);
}
// normalise spectrum to 0..99 (per band, robust)
const outSpec = spec.map(() => []);
for (let b = 0; b < BANDS; b++) {
  const col = spec.map((r) => r[b]).sort((x, y) => x - y); const lo = col[Math.floor(col.length * 0.05)], hi = col[Math.floor(col.length * 0.995)];
  spec.forEach((r, i) => outSpec[i].push(Math.max(0, Math.min(99, Math.round(99 * (r[b] - lo) / (hi - lo))))));
}
const maxR = Math.max(...frameRms);
const outRms = frameRms.map((v) => Math.round(99 * v / maxR));

fs.mkdirSync(path.join(ROOT, 'src', 'data'), {recursive: true});
fs.writeFileSync(path.join(ROOT, 'src', 'data', 'music.ts'),
  `// GENERATED by scripts/analyze-music.mjs — do not edit by hand.\n` +
  `export const MUSIC = ${JSON.stringify({file: 'assets/music/levels-to-this.m4a', songDuration: +songDur.toFixed(3), excerptStart: +start.toFixed(4), tempo: +tempo.toFixed(2), beatPeriod: +(60 / tempo).toFixed(4), key: key.name, keyTonic: key.tonic, keyMode: key.mode, beats: exBeats, downbeats: exDown, beatStrength})} as const;\n`);
fs.writeFileSync(path.join(ROOT, 'src', 'data', 'spectrum.ts'),
  `// GENERATED by scripts/analyze-music.mjs — per video frame (30 fps) band levels 0..99 of the music excerpt.\n` +
  `export const SPECTRUM_BANDS = ${BANDS};\nexport const SPECTRUM: string = ${JSON.stringify(outSpec.map((r) => r.map((v) => String.fromCharCode(48 + Math.round(v * 74 / 99))).join('')).join(''))};\n` +
  `export const RMS: number[] = ${JSON.stringify(outRms)};\n`);
fs.mkdirSync(path.join(ROOT, 'out', 'analysis'), {recursive: true});
fs.writeFileSync(path.join(ROOT, 'out', 'analysis', 'analysis.json'), JSON.stringify({songDur, tempo, key, dPhase, start: choice, beats, downbeats, rmsSeg, segSec: seg}, null, 0));
console.log('wrote src/data/music.ts, src/data/spectrum.ts');
