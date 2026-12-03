// SCENE 02 — THE ARTIST: circular reveal → portrait in the Phantom Arch + role words →
// paper slide → sketch → ink → colour (the same piece in three real stages) amid sliding sketch cards.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {ArchMask, ArchOutline, Caption, COL, CopperMoon, CoverImg, E, FONT, Label, Orbit, ramp, springAt, Vignette} from '../components/brand';
import {K, SCENES} from '../timeline';
import {useAbsFrame} from './common';

const WORDS = ['ARTIST', 'DESIGNER', 'DEVELOPER', 'STORYTELLER'];
const REVEAL_C = {x: 960, y: 278}; // the copper moon of Scene 01

// main artwork card (sketch/ink/colour all share the same canvas proportions 1:1.416)
const CARD = {w: 600, h: 850};

/** Zig-zag "pencil" scribble path covering a w×h box; drawn progressively it reveals the art below. */
const scribble = (w: number, h: number, rows: number, flip = false) => {
  let d = '';
  for (let i = 0; i <= rows; i++) {
    const y = (i / rows) * h;
    const a = flip ? [w + 60, y - 40] : [-60, y - 40];
    const b = flip ? [-60, y + h / rows + 30] : [w + 60, y + h / rows + 30];
    d += i === 0 ? `M${a[0]},${a[1]} L${b[0]},${b[1]}` : ` L${a[0]},${a[1]} L${b[0]},${b[1]}`;
  }
  return d;
};
const scribbleLen = (w: number, h: number, rows: number) => (rows + 1) * 2 * Math.hypot(w + 120, h / rows + 70);

const SketchCard: React.FC<{f: number}> = ({f}) => {
  const rows = 9;
  const len = scribbleLen(CARD.w, CARD.h, rows);
  const pS = ramp(f, K.sketchStart, K.inkStart - 4, 0, 1, E.inOut);
  const pI = ramp(f, K.inkStart, K.colourStart - 4, 0, 1, E.inOut);
  const pC = ramp(f, K.colourStart, K.colourStart + 16, 0, 1, E.inOutExpo);
  return (
    <div style={{position: 'absolute', inset: 0, background: '#fff'}}>
      <svg width={CARD.w} height={CARD.h} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <mask id="mSketch" maskUnits="userSpaceOnUse" x={0} y={0} width={CARD.w} height={CARD.h}>
            <path d={scribble(CARD.w, CARD.h, rows)} fill="none" stroke="#fff" strokeWidth={150} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - pS)} />
          </mask>
          <mask id="mInk" maskUnits="userSpaceOnUse" x={0} y={0} width={CARD.w} height={CARD.h}>
            <path d={scribble(CARD.w, CARD.h, rows, true)} fill="none" stroke="#fff" strokeWidth={150} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - pI)} />
          </mask>
        </defs>
        <image href={staticFile('assets/seq/sketch.png')} x={0} y={0} width={CARD.w} height={CARD.h} preserveAspectRatio="xMidYMid slice" mask="url(#mSketch)" />
        <rect x={0} y={0} width={CARD.w} height={CARD.h} fill="#fff" mask="url(#mInk)" />
        <image href={staticFile('assets/seq/lineart.png')} x={0} y={0} width={CARD.w} height={CARD.h} preserveAspectRatio="xMidYMid slice" mask="url(#mInk)" />
      </svg>
      {pC > 0 ? (
        <div style={{position: 'absolute', inset: 0, clipPath: `circle(${pC * 110}% at 62% 40%)`}}>
          <CoverImg src="assets/seq/final.png" />
        </div>
      ) : null}
      {/* pencil tip following the scribble head */}
      {pS > 0 && pI < 1 && pC === 0 ? <PencilTip f={f} pS={pS} pI={pI} /> : null}
    </div>
  );
};

const PencilTip: React.FC<{f: number; pS: number; pI: number}> = ({pS, pI}) => {
  const rows = 9;
  const p = pI > 0 ? pI : pS;
  const flip = pI > 0;
  const seg = Math.min(rows * 2 + 1, Math.floor(p * (rows + 1) * 2));
  const u = p * (rows + 1) * 2 - seg;
  const i = Math.floor(seg / 2);
  const yA = (i / rows) * CARD.h - 40, yB = (i / rows) * CARD.h + CARD.h / rows + 30;
  const going = seg % 2 === 0; // a→b
  const xa = flip ? CARD.w + 60 : -60, xb = flip ? -60 : CARD.w + 60;
  const x = going ? xa + (xb - xa) * u : xb + (xa - xb) * u;
  const y = going ? yA + (yB - yA) * u : yB + ((i + 1) / rows * CARD.h - 40 - yB) * u;
  return <div style={{position: 'absolute', left: Math.max(-10, Math.min(CARD.w - 10, x)) - 7, top: Math.max(0, Math.min(CARD.h, y)) - 7, width: 14, height: 14, borderRadius: '50%', background: pI > 0 ? COL.black : '#c0392b', boxShadow: '0 0 18px 6px rgba(182,106,69,0.55)'}} />;
};

const SIDE_CARDS = [
  {src: 'assets/seq/layout-a.png', x: 80, y: 120, w: 360, h: 558, rot: -7, from: [-700, -80], d: 0},
  {src: 'assets/art/sketch-studies.webp', x: 230, y: 560, w: 330, h: 475, rot: 5, from: [-600, 500], d: 4},
  {src: 'assets/art/full-body-pose.webp', x: 1400, y: 90, w: 360, h: 483, rot: 6, from: [700, -200], d: 2},
  {src: 'assets/art/watch-hand.webp', x: 1500, y: 520, w: 330, h: 475, rot: -5, from: [600, 400], d: 6},
  {src: 'assets/seq/layout-b.png', x: 1290, y: 600, w: 260, h: 403, rot: 9, from: [400, 700], d: 8},
];

export const Scene02Artist: React.FC = () => {
  const f = useAbsFrame('s02');
  const t = f / 30;
  const start = SCENES.s02.from;
  const reveal = ramp(f, K.s02Reveal, K.s02Reveal + 30, 0, 1, E.inOutExpo);
  const radius = reveal * 2300;

  // Part A — portrait + words
  const arch = ramp(f, start + 6, start + 40, 0, 1, E.outExpo);
  const portraitScale = 1.18 - 0.12 * ramp(f, start, K.paperIn, 0, 1, E.out);
  const moonIn = springAt(f, start + 10, 30, {damping: 14});
  // Part B — paper sheet slides over
  const paper = ramp(f, K.paperIn - 6, K.paperIn + 12, 0, 1, E.inOutExpo);
  const zoom = ramp(f, K.zoomOut, K.zoomOut + 20, 0, 1, E.inOutExpo);
  const exit = ramp(f, SCENES.s02.to - 10, SCENES.s02.to + 10, 0, 1, E.inExpo);

  const stage = f < K.inkStart ? 0 : f < K.colourStart ? 1 : 2;
  const stageNames = ['SKETCH', 'INK', 'COLOUR'];

  return (
    <AbsoluteFill style={{clipPath: `circle(${radius}px at ${REVEAL_C.x}px ${REVEAL_C.y}px)`, overflow: 'hidden'}}>
      {/* ── Part A ── */}
      <AbsoluteFill style={{background: `radial-gradient(circle at 70% 40%, #33503f 0%, ${COL.forest} 45%, ${COL.forestDeep} 100%)`, transform: `scale(${1 + 0.2 * (1 - reveal)})`}}>
        <CopperMoon x={1215 - 30 * t / 5} y={300} r={230 * moonIn} glow={0.25} />
        <Orbit x={1450} y={560} rx={470} ry={120} rot={-18 + 0.25 * (f - start)} draw={ramp(f, start + 14, start + 50, 0, 1, E.inOut)} opacity={0.6} dot={f * 0.05} />
        <ArchMask x={1150} y={150} w={600} h={840} reveal={arch}>
          <div style={{position: 'absolute', inset: 0, transform: `scale(${portraitScale}) translateY(${(1 - arch) * 60}px)`}}>
            <CoverImg src="assets/img/portrait.jpg" pos="50% 30%" />
          </div>
        </ArchMask>
        <ArchOutline x={1130} y={130} w={640} h={880} stroke={COL.copperLight} sw={1.5} draw={ramp(f, start + 20, start + 60, 0, 1, E.inOut)} opacity={0.8} />

        <div style={{position: 'absolute', left: 112, top: 250, opacity: ramp(f, start + 20, start + 34)}}>
          <Label color={COL.copperLight}>01 — The Artist</Label>
        </div>
        <div style={{position: 'absolute', left: 104, top: 300}}>
          {WORDS.map((w, i) => {
            const at = K.words[i];
            const p = ramp(f, at, at + 20, 0, 1, E.outExpo);
            return (
              <div key={w} style={{overflow: 'hidden', height: 118}}>
                <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 104, lineHeight: '118px', color: COL.cream, transform: `translateY(${(1 - p) * 110}%) skewY(${(1 - p) * 6}deg)`, whiteSpace: 'nowrap'}}>
                  {w}
                  <span style={{color: COL.copperLight}}>.</span>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* ── Part B: paper ── */}
      {paper > 0 ? (
        <AbsoluteFill style={{transform: `translateX(${(1 - paper) * 2100}px) rotate(${(1 - paper) * -6}deg)`, transformOrigin: '0 100%'}}>
          <AbsoluteFill style={{background: COL.cream, boxShadow: '-30px 0 60px rgba(0,0,0,0.45)'}} />
          <AbsoluteFill style={{transform: `scale(${1 + 0.55 * zoom + 0.3 * exit})`, transformOrigin: '1000px 420px'}}>
            {SIDE_CARDS.map((c, i) => {
              const p = ramp(f, K.paperIn + 4 + c.d, K.paperIn + 30 + c.d, 0, 1, E.outExpo);
              const drift = Math.sin(t * 0.6 + i) * 8;
              const out = zoom;
              return (
                <div
                  key={c.src}
                  style={{
                    position: 'absolute', left: c.x + c.from[0] * (1 - p) + (c.x < 900 ? -500 : 500) * out, top: c.y + c.from[1] * (1 - p) + drift, width: c.w, height: c.h,
                    transform: `rotate(${c.rot + (1 - p) * c.rot * 3}deg)`, background: '#fff', padding: 10, boxShadow: '0 18px 40px rgba(23,36,28,0.28)',
                  }}
                >
                  <CoverImg src={c.src} fit="cover" />
                </div>
              );
            })}
            {/* main card */}
            <div
              style={{
                position: 'absolute', left: 960 - CARD.w / 2, top: 540 - CARD.h / 2 + 6, width: CARD.w, height: CARD.h,
                transform: `translateY(${(1 - ramp(f, K.paperIn, K.paperIn + 22, 0, 1, E.outExpo)) * 900}px) rotate(${(1 - ramp(f, K.paperIn, K.paperIn + 26, 0, 1, E.outExpo)) * 8}deg) scale(${f >= K.colourStart ? 1 + 0.05 * (1 - springAt(f, K.colourStart, 30, {damping: 9, stiffness: 200})) : 1})`,
                boxShadow: '0 30px 70px rgba(23,36,28,0.35)', outline: `10px solid #fff`,
              }}
            >
              <SketchCard f={f} />
            </div>
          </AbsoluteFill>
          {/* stage indicator */}
          <div style={{position: 'absolute', left: 112, top: 70, display: 'flex', gap: 34, opacity: ramp(f, K.sketchStart, K.sketchStart + 12) * (1 - zoom)}}>
            {stageNames.map((n, i) => (
              <div key={n} style={{display: 'flex', flexDirection: 'column', gap: 10}}>
                <Label size={17} color={i <= stage ? COL.forestDeep : 'rgba(23,36,28,0.35)'}>
                  {`0${i + 1}  ${n}`}
                </Label>
                <div style={{height: 3, width: 150, background: 'rgba(23,36,28,0.15)'}}>
                  <div style={{height: 3, background: COL.copper, width: `${100 * (i < stage ? 1 : i === stage ? ramp(f, [K.sketchStart, K.inkStart, K.colourStart][i], [K.inkStart, K.colourStart, K.colourStart + 20][i], 0, 1, E.linear) : 0)}%`}} />
                </div>
              </div>
            ))}
          </div>
        </AbsoluteFill>
      ) : null}

      {/* preload the stage images so the SVG <image> elements never flash empty */}
      <div style={{position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden'}}>
        <Img src={staticFile('assets/seq/sketch.png')} />
        <Img src={staticFile('assets/seq/lineart.png')} />
      </div>
      <Vignette strength={0.35} />
      <Caption text="I'm Phantom, a creative exploring the intersection of art, technology, music and storytelling." from={K.words[3] + 18} to={K.words[3] + 18 + 128} />
    </AbsoluteFill>
  );
};
