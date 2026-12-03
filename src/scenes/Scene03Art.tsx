// SCENE 03 — THE ART: a collage grid that breaks apart and reforms for each category;
// hero pieces enter through organic blob masks and get traced by a copper line.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {blobPath, Blob, Caption, COL, CoverImg, E, FONT, Label, rand, ramp, Vignette} from '../components/brand';
import {K, SCENES} from '../timeline';
import {useAbsFrame} from './common';

type Tile = {src: string; pos?: string};
type Rect = {x: number; y: number; w: number; h: number};
const SLOTS: Record<'A' | 'B', Rect[]> = {
  A: [
    {x: 700, y: 110, w: 690, h: 860},
    {x: 1420, y: 110, w: 404, h: 415},
    {x: 1420, y: 555, w: 404, h: 415},
  ],
  B: [
    {x: 1134, y: 110, w: 690, h: 860},
    {x: 700, y: 110, w: 404, h: 415},
    {x: 700, y: 555, w: 404, h: 415},
  ],
};
const CATS: {title: string[]; layout: 'A' | 'B'; tiles: Tile[]}[] = [
  {title: ['ILLUSTRATION'], layout: 'A', tiles: [{src: 'power-study', pos: '50% 40%'}, {src: 'sailor-and-chicks'}, {src: 'rooftop-creature', pos: '50% 28%'}]},
  {title: ['CHARACTER', 'DESIGN'], layout: 'B', tiles: [{src: 'hooded-crew', pos: '35% 50%'}, {src: 'watch-hand', pos: '50% 30%'}, {src: 'haven-character-sheet', pos: '50% 20%'}]},
  {title: ['PORTRAITS'], layout: 'A', tiles: [{src: 'portrait-in-gold', pos: '40% 50%'}, {src: 'portrait-in-blue', pos: '50% 50%'}, {src: 'mercy', pos: '50% 35%'}]},
  {title: ['COMICS'], layout: 'B', tiles: [{src: 'my-mom-is-a-legend-cover', pos: '50% 30%'}, {src: 'my-mom-is-a-legend-pages'}, {src: 'comic-page-in-progress', pos: '50% 15%'}]},
];

const CopperTrace: React.FC<{r: Rect; p: number}> = ({r, p}) => {
  const pad = 16, w = r.w + 2 * pad, h = r.h + 2 * pad, len = 2 * (w + h);
  return (
    <svg style={{position: 'absolute', left: r.x - pad - 2, top: r.y - pad - 2, overflow: 'visible'}} width={w + 4} height={h + 4}>
      <rect x={2} y={2} width={w} height={h} rx={6} fill="none" stroke={COL.copperLight} strokeWidth={2.5} strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
      {p > 0 && p < 1 ? <circle cx={2 + (p * len < w ? p * len : p * len < w + h ? w : p * len < 2 * w + h ? w - (p * len - w - h) : 0)} cy={2 + (p * len < w ? 0 : p * len < w + h ? p * len - w : p * len < 2 * w + h ? h : h - (p * len - 2 * w - h))} r={5} fill={COL.cream} /> : null}
    </svg>
  );
};

export const Scene03Art: React.FC = () => {
  const f = useAbsFrame('s03');
  const t = f / 30;
  const start = SCENES.s03.from;
  // page-turn entrance: diagonal wipe with a fold shadow, from the right
  const turn = ramp(f, start - 8, start + 12, 0, 1, E.inOutExpo);
  const edge = 2300 * (1 - turn) - 200;

  const ci = K.cats.reduce((acc, at, i) => (f >= at - 2 ? i : acc), 0);
  const cat = CATS[ci];
  const catStart = K.cats[ci];
  const nextAt = ci < 3 ? K.cats[ci + 1] : SCENES.s03.to + 40;
  const breakP = ramp(f, nextAt - 8, nextAt + 2, 0, 1, E.inExpo); // tiles explode out before the next category

  const slots = SLOTS[cat.layout];

  return (
    <AbsoluteFill style={{clipPath: `polygon(${edge}px 0, 2100px 0, 2100px 1080px, ${edge - 400}px 1080px)`}}>
      <AbsoluteFill style={{background: `radial-gradient(circle at 30% 70%, #22362a 0%, ${COL.forestDeep} 55%, #101a14 100%)`}} />
      {/* slow organic shapes for depth */}
      <Blob cx={330 + 40 * Math.sin(t * 0.4)} cy={820} r={300} t={t} seed={7} wob={0.2} fill={COL.earth} opacity={0.22} />
      <Blob cx={1600} cy={180 + 30 * Math.cos(t * 0.5)} r={220} t={t * 0.8} seed={2} wob={0.22} fill={COL.forest} opacity={0.6} />

      {/* tiles */}
      {cat.tiles.map((tile, i) => {
        const r = slots[i];
        const at = catStart + 2 + i * 3;
        const pIn = ramp(f, at, at + 22, 0, 1, E.outExpo);
        const seed = ci * 10 + i;
        const fromX = (rand(seed) - 0.5) * 900 + (r.x > 1100 ? 500 : -300);
        const fromY = (rand(seed + 3) - 0.5) * 700;
        const rotIn = (rand(seed + 5) - 0.5) * 30;
        // break-apart direction: away from collage centre
        const cx = r.x + r.w / 2 - 1260, cy = r.y + r.h / 2 - 540;
        const bx = cx * 1.6 * breakP + (rand(seed + 9) - 0.5) * 300 * breakP;
        const by = cy * 1.6 * breakP + (rand(seed + 11) - 0.5) * 300 * breakP;
        const drift = Math.sin(t * 0.7 + i * 1.3) * 6;
        const isHero = i === 0;
        // hero: organic blob mask that grows until it no longer clips
        const blobR = ramp(f, at, at + 26, 0, Math.hypot(r.w, r.h) * 0.62, E.out);
        const clip = isHero && blobR < Math.hypot(r.w, r.h) * 0.6 ? `path('${blobPath(r.w / 2, r.h / 2, blobR, t * 2, seed, 0.22)}')` : undefined;
        return (
          <div
            key={`${ci}-${i}`}
            style={{
              position: 'absolute', left: r.x, top: r.y + drift, width: r.w, height: r.h,
              transform: isHero
                ? `translate(${bx}px, ${by}px) rotate(${breakP * 12}deg) scale(${(1.08 - 0.08 * pIn) * (1 - 0.3 * breakP)})`
                : `translate(${fromX * (1 - pIn) + bx}px, ${fromY * (1 - pIn) + by}px) rotate(${rotIn * (1 - pIn) + breakP * (i % 2 ? -14 : 14)}deg) scale(${(0.7 + 0.3 * pIn) * (1 - 0.3 * breakP)})`,
              opacity: (isHero ? 1 : Math.min(1, pIn * 1.5)) * (1 - breakP),
              clipPath: clip, boxShadow: isHero ? 'none' : '0 20px 50px rgba(0,0,0,0.45)', overflow: 'hidden', borderRadius: 4,
            }}
          >
            <div style={{position: 'absolute', inset: 0, transform: `scale(${1.12 - 0.08 * ramp(f, at, nextAt, 0, 1, E.linear)})`}}>
              <CoverImg src={`assets/art/${tile.src}.webp`} pos={tile.pos} />
            </div>
          </div>
        );
      })}
      <div style={{position: 'absolute', inset: 0, opacity: 1 - breakP}}>
        <CopperTrace r={slots[0]} p={ramp(f, catStart + 18, catStart + 50, 0, 1, E.inOut)} />
      </div>

      {/* left text column */}
      <div style={{position: 'absolute', left: 112, top: 118, opacity: ramp(f, start, start + 16)}}>
        <Label color={COL.copperLight}>02 — The Art</Label>
      </div>
      <div style={{position: 'absolute', left: 112, top: 168, display: 'flex', gap: 12, alignItems: 'baseline', opacity: ramp(f, start, start + 16)}}>
        <span style={{fontFamily: FONT.display, fontWeight: 700, fontSize: 44, color: COL.cream}}>{`0${ci + 1}`}</span>
        <span style={{fontFamily: FONT.label, fontWeight: 500, fontSize: 20, color: 'rgba(241,235,221,0.55)', letterSpacing: '0.2em'}}>/ 04</span>
      </div>
      {/* progress ticks */}
      <div style={{position: 'absolute', left: 112, top: 232, display: 'flex', gap: 8}}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{width: 110, height: 3, background: 'rgba(241,235,221,0.18)'}}>
            <div style={{height: 3, background: COL.copper, width: `${100 * (i < ci ? 1 : i === ci ? ramp(f, K.cats[i], i < 3 ? K.cats[i + 1] : SCENES.s03.to, 0, 1, E.linear) : 0)}%`}} />
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 104, top: 600, width: 560}}>
        {cat.title.map((line, li) => {
          const at = catStart + 8 + li * 4;
          const p = ramp(f, at, at + 20, 0, 1, E.outExpo);
          const outP = ramp(f, nextAt - 10, nextAt, 0, 1, E.in);
          // Syne 800 caps run ~1.0 em per letter: size the longest line to the 560 px column
          const em = (l: string) => l.split('').reduce((a, c) => a + (c === 'I' ? 0.5 : 1.16), 0);
          const fs = Math.min(78, Math.floor(560 / Math.max(...cat.title.map(em))));
          return (
            <div key={line} style={{clipPath: 'inset(0 -800px 0 -40px)', height: fs * 1.2}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: fs, lineHeight: `${fs * 1.2}px`, color: COL.cream, whiteSpace: 'nowrap', transform: `translateY(${(1 - p) * 105 - outP * 105}%)`}}>{line}</div>
            </div>
          );
        })}
        <div style={{height: 2, marginTop: 18, background: COL.copper, width: 300 * ramp(f, catStart + 14, catStart + 34, 0, 1, E.outExpo) * (1 - ramp(f, nextAt - 10, nextAt, 0, 1, E.in))}} />
      </div>

      {/* fold shadow on the turning page edge */}
      {turn < 1 ? <div style={{position: 'absolute', left: edge - 400, top: 0, width: 520, height: 1080, background: 'linear-gradient(100deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.0) 60%, rgba(0,0,0,0.5) 100%)'}} /> : null}
      <Vignette strength={0.4} />
      <Caption text="Every piece is an opportunity to turn imagination into something tangible." from={K.cats[2] + 20} to={K.cats[3] + 70} />
    </AbsoluteFill>
  );
};
