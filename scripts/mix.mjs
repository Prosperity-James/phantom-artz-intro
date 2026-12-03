// Mixes the soundtrack: music excerpt (with fades) + every SFX cue from src/timeline.ts,
// sidechain-style ducking of the music driven by the SFX timeline, loudness normalisation
// to TARGET_LUFS and a true-peak safety limiter.  Writes:
//   public/audio/mix.wav                 (the soundtrack Remotion muxes into the MP4)
//   out/analysis/mix-report.json         (levels, duck curve, cue list)
//   out/analysis/audio-plot.html         (canvas plot; screenshot → audio-plot.png)
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, SR, decodeStereo, readWav, writeWav, integratedLoudness, shortTermLoudness, truePeak, db, undb} from './lib/audio.mjs';
import {CUES, DUCK, DUCK_DB, FPS, DURATION, MUSIC_START, MUSIC_MIX, SFX_MIX, SCENES} from '../src/timeline.ts';

const TARGET_LUFS = -15;
const CEILING_DBTP = -1.5; // limiter ceiling; spec requires true peak below -1 dBFS
const N = Math.round(DURATION / FPS * SR);

// ── music excerpt ─────────────────────────────────────────────────────────
const song = decodeStereo(path.join(ROOT, 'public', 'assets', 'music', 'levels-to-this.m4a'));
const s0 = Math.round(MUSIC_START * SR);
const music = [new Float32Array(N), new Float32Array(N)];
const fi = MUSIC_MIX.fadeIn * SR, fo = MUSIC_MIX.fadeOut * SR, mg = undb(MUSIC_MIX.gainDb);
for (let i = 0; i < N; i++) {
  let g = mg;
  if (i < fi) g *= Math.sin(0.5 * Math.PI * i / fi) ** 2; // smooth fade from silence
  if (i > N - fo) g *= Math.cos(0.5 * Math.PI * (i - (N - fo)) / fo) ** 2; // fade out ending exactly at 90.0 s
  music[0][i] = (song.L[s0 + i] || 0) * g; music[1][i] = (song.R[s0 + i] || 0) * g;
}

// ── SFX bus ───────────────────────────────────────────────────────────────
const cache = new Map();
const loadSfx = (name) => { if (!cache.has(name)) { const ch = readWav(path.join(ROOT, 'public', 'sfx', name + '.wav')); cache.set(name, {ch, body: bodyLength(ch)}); } return cache.get(name); };
/** "body" of an effect = time until its 10 ms RMS envelope falls 14 dB below its peak (after the peak). */
function bodyLength(ch) {
  const w = Math.round(0.01 * SR), env = [];
  for (let s = 0; s + w <= ch[0].length; s += w) { let e = 0; for (let i = s; i < s + w; i++) e += ch[0][i] ** 2 + ch[1][i] ** 2; env.push(Math.sqrt(e / w)); }
  const pk = env.indexOf(Math.max(...env)); let k = pk; while (k < env.length && env[k] > env[pk] * undb(-14)) k++;
  return {peak: pk * 0.01, end: k * 0.01};
}
const sfx = [new Float32Array(N), new Float32Array(N)];
for (const c of CUES) {
  const {ch} = loadSfx(c.sfx), g = undb((c.db ?? 0) + SFX_MIX.gainDb), at = Math.round(c.f / FPS * SR);
  for (let i = 0; i < ch[0].length && at + i < N; i++) { sfx[0][at + i] += ch[0][i] * g; sfx[1][at + i] += ch[1][i] * g; }
}

// ── duck envelope (control rate 1 kHz, deepest-wins, then smoothed in dB) ─────────────
const CR = 1000, M = Math.ceil(N / SR * CR);
const target = new Float32Array(M); // dB, ≤ 0
for (const c of CUES) {
  const depth = DUCK_DB[c.imp]; const {body} = loadSfx(c.sfx);
  const t0 = c.f / FPS - DUCK.lookahead; // start pulling down slightly before the transient
  const tFull = t0 + DUCK.attack, hold = Math.min(DUCK.maxHold, Math.max(body.end, 0.06)), tRel = c.f / FPS + hold, tEnd = tRel + DUCK.release;
  for (let k = Math.max(0, Math.floor(t0 * CR)); k < Math.min(M, Math.ceil(tEnd * CR)); k++) {
    const t = k / CR; let d;
    if (t < tFull) d = depth * (t - t0) / DUCK.attack;
    else if (t < tRel) d = depth;
    else d = depth * (1 - (t - tRel) / DUCK.release) ** 2; // curved release
    if (d < target[k]) target[k] = d; // overlapping ducks: take the deepest
  }
}
// one-pole smoothing (both directions) removes corners → no zipper noise
const duck = new Float32Array(M); { const a = Math.exp(-1 / (DUCK.smoothing * CR)); let s = 0; for (let k = 0; k < M; k++) { s = a * s + (1 - a) * target[k]; duck[k] = s; } s = duck[M - 1]; for (let k = M - 1; k >= 0; k--) { s = a * s + (1 - a) * duck[k]; duck[k] = s; } }
for (let i = 0; i < N; i++) { const x = i / SR * CR, k = Math.floor(x), fr = x - k; const d = (duck[k] ?? 0) * (1 - fr) + (duck[k + 1] ?? duck[k] ?? 0) * fr; const g = undb(d); music[0][i] *= g; music[1][i] *= g; }

// ── sum, loudness-normalise, limit ───────────────────────────────────────
const mix = [new Float32Array(N), new Float32Array(N)];
for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) mix[c][i] = music[c][i] + sfx[c][i];
const preLufs = integratedLoudness(mix);
let gain = undb(TARGET_LUFS - preLufs);
for (const ch of mix) for (let i = 0; i < N; i++) ch[i] *= gain;
// look-ahead peak limiter (sample peak ceiling a bit under the true-peak ceiling)
function limit(chs, ceilDb) {
  const ceil = undb(ceilDb), la = Math.round(0.005 * SR), rel = Math.exp(-1 / (0.12 * SR)); const n = chs[0].length;
  const need = new Float32Array(n); for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(chs[0][i]), Math.abs(chs[1][i])); need[i] = p > ceil ? ceil / p : 1; }
  // min over look-ahead window (sliding) then smooth: attack completes before the peak
  const gmin = new Float32Array(n); const dq = [];
  for (let i = 0; i < n + la; i++) { if (i < n) { while (dq.length && need[dq[dq.length - 1]] >= need[i]) dq.pop(); dq.push(i); } const j = i - la; if (j >= 0) { while (dq[0] < j) dq.shift(); gmin[j] = need[dq[0]]; } }
  let g = 1, reduced = 0; const atk = Math.exp(-1 / (0.0015 * SR));
  for (let i = 0; i < n; i++) { const t = gmin[i]; g = t < g ? atk * g + (1 - atk) * t : rel * g + (1 - rel) * t; if (g > t) g = t; if (g < 0.999) reduced++; chs[0][i] *= g; chs[1][i] *= g; }
  return reduced / n;
}
let limited = limit(mix, CEILING_DBTP - 0.3);
let tp = truePeak(mix);
for (let pass = 0; pass < 4 && tp > CEILING_DBTP; pass++) { // inter-sample overs: tighten the sample ceiling and re-limit
  limited = Math.max(limited, limit(mix, CEILING_DBTP - 0.3 - (tp - CEILING_DBTP) - 0.2 * (pass + 1)));
  tp = truePeak(mix);
}
const lufs = integratedLoudness(mix);
let sp = 0; for (const ch of mix) for (const v of ch) sp = Math.max(sp, Math.abs(v));
const musicOnlyLufs = integratedLoudness(music.map((c) => c.map((v) => v * gain)));

fs.mkdirSync(path.join(ROOT, 'public', 'audio'), {recursive: true});
writeWav(path.join(ROOT, 'public', 'audio', 'mix.wav'), mix, 24);

// ── report + plot data ────────────────────────────────────────────────────
const envRate = 100, envN = Math.floor(N / SR * envRate), rmsCurve = [], peakCurve = [], musicCurve = [], sfxCurve = [];
for (let k = 0; k < envN; k++) {
  const a = Math.floor(k * SR / envRate), b = Math.floor((k + 1) * SR / envRate); let e = 0, p = 0, em = 0, es = 0;
  for (let i = a; i < b; i++) { const v = 0.5 * (mix[0][i] + mix[1][i]); e += v * v; p = Math.max(p, Math.abs(mix[0][i]), Math.abs(mix[1][i])); em += (0.5 * (music[0][i] + music[1][i]) * gain) ** 2; es += (0.5 * (sfx[0][i] + sfx[1][i]) * gain) ** 2; }
  rmsCurve.push(+db(Math.sqrt(e / (b - a))).toFixed(1)); peakCurve.push(+db(p).toFixed(1)); musicCurve.push(+db(Math.sqrt(em / (b - a))).toFixed(1)); sfxCurve.push(+db(Math.sqrt(es / (b - a))).toFixed(1));
}
const duckCurve = []; for (let k = 0; k < M; k += 10) duckCurve.push(+duck[k].toFixed(2));
const st = shortTermLoudness(mix, 0.5);
// windowed RMS per second
const perSec = []; for (let s = 0; s < 90; s++) { let e = 0; for (let i = s * SR; i < (s + 1) * SR; i++) e += (0.5 * (mix[0][i] + mix[1][i])) ** 2; perSec.push(+db(Math.sqrt(e / SR)).toFixed(1)); }
const report = {
  targetLufs: TARGET_LUFS, preNormLufs: +preLufs.toFixed(2), normGainDb: +db(gain).toFixed(2), integratedLufs: +lufs.toFixed(2), musicOnlyLufs: +musicOnlyLufs.toFixed(2),
  truePeakDbtp: +tp.toFixed(2), samplePeakDbfs: +db(sp).toFixed(2), limiterActivePct: +(100 * limited).toFixed(3),
  maxDuckDb: +Math.min(...duck).toFixed(2), cueCount: CUES.length, durationSec: N / SR, perSecondRmsDb: perSec,
  shortTermLufs: st.map((x) => [+x.t.toFixed(1), +x.lufs.toFixed(1)]),
  cueCounts: Object.entries(CUES.reduce((m, c) => { const k = c.sfx.replace(/-\d+$/, '').replace(/-(lr|rl)$/, ''); m[k] = (m[k] || 0) + 1; return m; }, {})),
};
fs.mkdirSync(path.join(ROOT, 'out', 'analysis'), {recursive: true});
fs.writeFileSync(path.join(ROOT, 'out', 'analysis', 'mix-report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify({...report, perSecondRmsDb: undefined, shortTermLufs: undefined}, null, 0));
console.log('short-term LUFS min/max', Math.min(...st.map((x) => x.lufs)).toFixed(1), Math.max(...st.map((x) => x.lufs)).toFixed(1));

// waveform min/max at 1600 columns for the plot
const cols = 1800, wmin = [], wmax = []; for (let c = 0; c < cols; c++) { const a = Math.floor(c * N / cols), b = Math.floor((c + 1) * N / cols); let lo = 0, hi = 0; for (let i = a; i < b; i++) { const v = 0.5 * (mix[0][i] + mix[1][i]); if (v < lo) lo = v; if (v > hi) hi = v; } wmin.push(+lo.toFixed(3)); wmax.push(+hi.toFixed(3)); }
const plotData = {cols, wmin, wmax, envRate, rmsCurve, musicCurve, sfxCurve, duckCurve, duckRate: CR / 10, st: report.shortTermLufs, cues: CUES.map((c) => ({t: c.f / FPS, sfx: c.sfx, imp: c.imp})), scenes: Object.entries(SCENES).map(([k, v]) => [k, v.from / FPS]), report: {lufs: report.integratedLufs, tp: report.truePeakDbtp, sp: report.samplePeakDbfs}};
const tpl = fs.readFileSync(path.join(ROOT, 'scripts', 'audio-plot.template.html'), 'utf8');
fs.writeFileSync(path.join(ROOT, 'out', 'analysis', 'audio-plot.html'), tpl.replace('/*DATA*/null', JSON.stringify(plotData)));
console.log('wrote public/audio/mix.wav and out/analysis/audio-plot.html');
