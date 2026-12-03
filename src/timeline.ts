// ─────────────────────────────────────────────────────────────────────────────
//  PHANTOM ARTZ intro — single source of truth for timing.
//  Scene boundaries, beat helpers and EVERY sound-effect cue live here.
//  The video (Remotion) and the audio mixer (scripts/mix.mjs) both import this
//  file, so a cue always lands on the exact frame of the motion it belongs to.
// ─────────────────────────────────────────────────────────────────────────────
import {MUSIC} from './data/music.ts';

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION = 90 * FPS; // 2700 frames

export const sec = (s: number) => Math.round(s * FPS);

/** Nearest beat / downbeat (in seconds, video time) to t. */
export const nearestBeat = (t: number) => MUSIC.beats.reduce((p, q) => (Math.abs(q - t) < Math.abs(p - t) ? q : p), MUSIC.beats[0]);
export const nearestDown = (t: number) => MUSIC.downbeats.reduce((p, q) => (Math.abs(q - t) < Math.abs(p - t) ? q : p), MUSIC.downbeats[0]);
/** Frame of the nearest beat / downbeat. */
export const bf = (t: number) => sec(nearestBeat(t));
export const df = (t: number) => sec(nearestDown(t));

// Scene boundaries: script timings snapped to the nearest musical downbeat
// (music excerpt is chosen so the song's break lands on Scene 06 and the
// drop after the break lands on the Finale).
export const SCENES = {
  s01: {from: 0, to: df(10)}, //  0:00 → ~0:09.7  THE INTRO
  s02: {from: df(10), to: df(23)}, // → ~0:22.7  THE ARTIST
  s03: {from: df(23), to: df(36)}, // → ~0:35.7  THE ART
  s04: {from: df(36), to: df(47)}, // → ~0:47.0  THE SOUND
  s05: {from: df(47), to: df(60)}, // → ~1:00.0  THE CODE
  s06: {from: df(60), to: df(73)}, // → ~1:13.0  THE STORIES
  s07: {from: df(73), to: DURATION}, // → 1:30   THE FINALE
} as const;
export type SceneId = keyof typeof SCENES;

/** Frames each scene keeps rendering after its end, underneath the next scene's entrance transition. */
export const TAIL = 24;

// ─── Key motion moments (absolute frames) — scenes read these, SFX cues hang off them ──
export const K = {
  // Scene 01
  dotPop: 18,
  blobGrow: 30,
  shapes: [62, 74, 86, 98],
  lettersStart: df(3.25),
  titleLock: df(4.85),
  tagline: df(8.11),
  s02Reveal: SCENES.s02.from - 12, // circular reveal starts slightly before the boundary
  // Scene 02
  words: [df(11.36), bf(12.17), df(12.98), bf(13.8)],
  paperIn: df(16.23),
  sketchStart: df(16.23) + 10,
  inkStart: bf(18.25),
  colourStart: df(19.47),
  zoomOut: bf(21.1),
  // Scene 03 categories (each two bars)
  cats: [SCENES.s03.from, df(25.96), df(29.19), df(32.45)],
  // Scene 04
  s04Words: [df(37.27), df(38.93), df(40.55)],
  s04Cuts: [df(37.27), df(38.93), df(40.55), df(42.18), df(43.8)],
  s04Out: df(45.42),
  // Scene 05
  lineStretch: SCENES.s05.from,
  typeStart: SCENES.s05.from + 16,
  s05Titles: [df(48.66), df(51.9), df(55.16)],
  browsers: [bf(49.6), bf(50.4), bf(51.2)],
  click: bf(53.6),
  toMobile: df(55.16),
  riser06: df(60) - 52,
  // Scene 06
  chrono: df(61.61),
  haven: df(64.86),
  flame: df(68.1),
  arrange: bf(70.4),
  riser07: df(73) - 46,
  // Scene 07
  converge: SCENES.s07.from, // on the drop after the break
  collapse: df(77.85), // everything has spiralled into the copper circle
  stamp: df(79.45), // PA rubber stamp lands
  cream: bf(80.7), // cream wipe
  endText: df(81.09), // end-card type (held to 1:30)
} as const;

// ─── Code typed in Scene 05 (React/TypeScript). Indentation appears instantly (auto-indent),
//     the rest types at 5 characters every 2 frames; one keyboard tick per 5 characters.
export const CODE_LINES = [
  "import { useState } from 'react';",
  '',
  'export function Gallery({ works }: Props) {',
  '  const [active, setActive] = useState(0);',
  '',
  '  return (',
  '    <section className="gallery">',
  '      {works.map((work, i) => (',
  '        <ArtCard',
  '          key={work.slug}',
  '          art={work}',
  '          active={i === active}',
  '          onSelect={() => setActive(i)}',
  '        />',
  '      ))}',
  '    </section>',
  '  );',
  '}',
];
const indentOf = (l: string) => l.length - l.trimStart().length;
/** Frame each code line starts typing on (same schedule as the typing SFX cues). */
export const codeLineStarts = (from: number) => {
  const out: number[] = [];
  let f = from;
  for (const l of CODE_LINES) {
    out.push(f);
    f += Math.ceil((l.length - indentOf(l)) / 5) * 2 + 3;
  }
  return out;
};
/** Number of visible characters of line i at frame f (indent included once the line starts). */
export const typedChars = (f: number, from: number, i: number) => {
  const st = codeLineStarts(from)[i], l = CODE_LINES[i], ind = indentOf(l);
  if (f < st) return 0;
  return Math.min(l.length, ind + (Math.floor((f - st) / 2) + 1) * 5);
};

// ─── Sound effects ───────────────────────────────────────────────────────────
//  imp (importance) sets how deep the music ducks under the effect.
export type Importance = 'tick' | 'paper' | 'chime' | 'pop' | 'woosh' | 'riser' | 'impact' | 'stamp';
export const DUCK_DB: Record<Importance, number> = {
  tick: -2,
  paper: -3,
  chime: -3,
  pop: -3,
  woosh: -4,
  riser: -7,
  impact: -8,
  stamp: -9,
};
/** Ducking dynamics (seconds). */
export const DUCK = {attack: 0.045, lookahead: 0.02, release: 0.38, smoothing: 0.012, maxHold: 1.6};

export interface Cue {
  f: number; // frame the effect starts on
  sfx: string; // file in public/sfx without extension
  imp: Importance;
  db?: number; // per-cue gain trim
  note?: string;
}

const C = (f: number, sfx: string, imp: Importance, db = 0, note = ''): Cue => ({f, sfx, imp, db, note});

/** Typing cues for the code editor: one keyboard tick every few characters, deterministic variation. */
const typing = (from: number, chars: number[], step = 2): Cue[] => {
  const out: Cue[] = [];
  let f = from;
  chars.forEach((n, line) => {
    for (let i = 0; i < n; i += 5) {
      out.push(C(f + Math.floor(i / 5) * step, `key-${((line * 7 + i) % 4) + 1}`, 'tick', -6, 'typing'));
    }
    f += Math.ceil(n / 5) * step + 3;
  });
  return out;
};

export const CODE_LINE_CHARS = (): number[] => CODE_LINES.map((l) => l.trimStart().length);

export const CUES: Cue[] = [
  // ── Scene 01
  C(K.dotPop, 'pop-dot', 'pop', -2, 'copper dot appears'),
  C(K.blobGrow, 'swell-1', 'woosh', -4, 'dot expands into organic blob'),
  C(K.shapes[0], 'chime-1', 'chime', -6, 'arch outline emerges'),
  C(K.shapes[1], 'chime-3', 'chime', -7, 'orbit emerges'),
  C(K.shapes[2], 'chime-2', 'chime', -7, 'square emerges'),
  C(K.shapes[3], 'pop-2', 'pop', -6, 'moon settles'),
  C(K.lettersStart - 4, 'woosh-short-lr-1', 'woosh', -5, 'letters fly in'),
  C(K.lettersStart + 14, 'click-1', 'tick', -8, 'letter'),
  C(K.lettersStart + 22, 'click-2', 'tick', -8, 'letter'),
  C(K.lettersStart + 30, 'click-3', 'tick', -8, 'letter'),
  C(K.titleLock, 'impact-1', 'impact', -4, 'PHANTOM ARTZ locks'),
  C(K.tagline, 'woosh-short-rl-2', 'woosh', -8, 'tagline wipe'),
  C(K.tagline + 6, 'chime-5', 'chime', -9, 'tagline sparkle'),
  C(K.s02Reveal - 4, 'woosh-long-lr-1', 'woosh', -3, 'circular mask reveal'),
  // ── Scene 02
  C(K.words[0], 'click-4', 'tick', -4, 'ARTIST.'),
  C(K.words[1], 'click-2', 'tick', -4, 'DESIGNER.'),
  C(K.words[2], 'click-3', 'tick', -4, 'DEVELOPER.'),
  C(K.words[3], 'click-1', 'tick', -4, 'STORYTELLER.'),
  C(K.words[3] + 2, 'chime-4', 'chime', -10, 'storyteller accent'),
  C(K.paperIn - 6, 'paper-slide-1', 'paper', -2, 'paper sheet slides in'),
  C(K.paperIn + 6, 'paper-flutter-1', 'paper', -6, 'cards flutter in'),
  C(K.sketchStart, 'scribble-1', 'paper', -6, 'pencil strokes'),
  C(K.inkStart, 'scribble-2', 'paper', -7, 'ink strokes'),
  C(K.colourStart - 3, 'woosh-medium-lr-2', 'woosh', -5, 'colour wipe'),
  C(K.colourStart + 2, 'chime-2', 'chime', -6, 'colour lands'),
  C(K.zoomOut, 'woosh-medium-rl-1', 'woosh', -6, 'quick zoom'),
  C(SCENES.s03.from - 8, 'page-flip-1', 'paper', -2, 'page flip into Scene 03'),
  // ── Scene 03
  C(K.cats[0] + 4, 'woosh-short-rl-1', 'woosh', -6, 'grid forms'),
  C(K.cats[0] + 14, 'click-2', 'tick', -7, 'ILLUSTRATION'),
  C(K.cats[1] - 4, 'woosh-medium-lr-1', 'woosh', -5, 'grid breaks/reforms'),
  C(K.cats[1] + 14, 'click-3', 'tick', -7, 'CHARACTER DESIGN'),
  C(K.cats[2] - 4, 'woosh-medium-rl-2', 'woosh', -5, 'grid breaks/reforms'),
  C(K.cats[2] + 14, 'click-1', 'tick', -7, 'PORTRAITS'),
  C(K.cats[3] - 4, 'page-flip-2', 'paper', -4, 'comics page flip'),
  C(K.cats[3] + 14, 'click-4', 'tick', -7, 'COMICS'),
  C(K.cats[0] + 24, 'chime-1', 'chime', -10, 'copper trace'),
  C(K.cats[1] + 24, 'chime-3', 'chime', -10, 'copper trace'),
  C(K.cats[2] + 24, 'chime-5', 'chime', -10, 'copper trace'),
  C(K.cats[3] + 24, 'chime-2', 'chime', -10, 'copper trace'),
  // ── Scene 04
  C(SCENES.s04.from - 2, 'woosh-medium-lr-1', 'woosh', -4, 'art → waveform'),
  ...K.s04Cuts.map((f, i) => C(f, `click-${(i % 4) + 1}`, 'tick', -5, 'beat cut')),
  C(K.s04Words[0] + 1, 'pop-1', 'pop', -8, 'SOUND.'),
  C(K.s04Words[1] + 1, 'pop-2', 'pop', -8, 'RHYTHM.'),
  C(K.s04Words[2] + 1, 'pop-3', 'pop', -8, 'EXPRESSION.'),
  C(K.s04Out, 'woosh-long-rl-1', 'woosh', -4, 'waveform flattens to a line'),
  // ── Scene 05
  C(K.lineStretch, 'woosh-short-lr-2', 'woosh', -4, 'copper line stretches'),
  ...typing(K.typeStart, CODE_LINE_CHARS()),
  C(K.s05Titles[0], 'click-1', 'tick', -5, 'FRONTEND DEVELOPMENT'),
  C(K.browsers[0], 'woosh-short-rl-1', 'woosh', -7, 'browser 1 slides in'),
  C(K.browsers[1], 'woosh-short-rl-2', 'woosh', -8, 'browser 2 slides in'),
  C(K.browsers[2], 'woosh-short-rl-1', 'woosh', -9, 'browser 3 slides in'),
  C(K.s05Titles[1], 'click-2', 'tick', -5, 'WEB DESIGN'),
  C(K.click, 'click-ui', 'tick', -2, 'button click'),
  C(K.click + 1, 'pop-3', 'pop', -10, 'button press'),
  C(K.toMobile - 3, 'woosh-medium-lr-1', 'woosh', -5, 'desktop → mobile'),
  C(K.s05Titles[2], 'click-3', 'tick', -5, 'DIGITAL EXPERIENCES'),
  C(K.toMobile + 20, 'click-4', 'tick', -8, 'phone 2'),
  C(K.toMobile + 30, 'click-2', 'tick', -8, 'phone 3'),
  C(K.riser06, 'riser-1', 'riser', -3, 'riser into Scene 06'),
  // ── Scene 06
  C(K.chrono, 'impact-2', 'impact', -5, 'CHRONO'),
  C(K.chrono + 10, 'chime-1', 'chime', -10, 'hourglass'),
  C(K.haven - 4, 'paper-slide-2', 'paper', -6, 'HAVEN panels'),
  C(K.haven, 'impact-3', 'impact', -5, 'HAVEN'),
  C(K.flame - 4, 'woosh-medium-rl-2', 'woosh', -7, 'flame panels'),
  C(K.flame, 'impact-1', 'impact', -4, 'FLAMEBOUND'),
  C(K.arrange, 'woosh-medium-lr-2', 'woosh', -6, 'titles arrange'),
  C(K.riser07, 'riser-2', 'riser', -2, 'riser into finale'),
  // ── Scene 07
  C(K.converge, 'impact-2', 'impact', -4, 'drop: elements converge'),
  C(K.converge + 4, 'woosh-long-lr-2', 'woosh', -6, 'converge swirl'),
  C(K.collapse - 14, 'woosh-long-rl-1', 'woosh', -5, 'collapse inward'),
  C(K.collapse, 'impact-3', 'impact', -3, 'collapse hit'),
  C(K.stamp, 'stamp', 'stamp', 0, 'PA stamp lands'),
  C(K.cream - 4, 'woosh-medium-lr-1', 'woosh', -7, 'cream wipe'),
  C(K.endText, 'chime-1', 'chime', -8, 'end text'),
  C(K.endText + 14, 'chime-3', 'chime', -10, 'end text'),
  C(K.endText + 28, 'chime-5', 'chime', -11, 'end text'),
];

/** Music excerpt (seconds into the song) — change via scripts/analyze-music.mjs --start <sec>. */
export const MUSIC_START = MUSIC.excerptStart;
/** Music bed gain (dB) before master loudness normalisation; fades in/out (seconds). */
export const MUSIC_MIX = {gainDb: -4, fadeIn: 1.5, fadeOut: 3.0};
/** Gain (dB) applied to the whole SFX bus on top of each cue's own trim. */
export const SFX_MIX = {gainDb: 3};
