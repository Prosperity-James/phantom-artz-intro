// SCENE 05 — THE CODE: the copper line from Scene 04 stretches across and opens into a code editor;
// real React/TypeScript types itself while a live preview builds the gallery it describes; real site
// screenshots slide in as browser windows (design grid, cursor + button press); desktop → three phones.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Caption, COL, E, FONT, Label, rand, ramp, springAt, Vignette} from '../components/brand';
import {BAR_H, BrowserFrame, CodeView, PhoneFrame} from '../components/frames';
import {beatPulse} from '../components/audio';
import {codeLineStarts, K, SCENES} from '../timeline';
import {useAbsFrame} from './common';

const EDIT = {x: 112, y: 168, w: 740, h: 640};
const PREVIEW = {x: 948, y: 196, w: 860};
const GALLERY = ['power-study', 'portrait-in-gold', 'hooded-crew', 'mercy', 'rooftop-creature', 'sailor-and-chicks', 'burning-gaze', 'watch-hand'];
const BROWSERS = [
  {src: 'assets/web/art-vault-cover.jpg', url: 'localhost:5173/art-vault', x: 960, y: 140},
  {src: 'assets/web/lorekeep-cover.jpg', url: 'localhost:5173/lorekeep', x: 1000, y: 236},
  {src: 'assets/web/sonora-cover.jpg', url: 'localhost:5173/sonora', x: 1040, y: 332},
];
const BW = 780;
const TITLES = ['FRONTEND DEVELOPMENT', 'WEB DESIGN', 'DIGITAL EXPERIENCES'];
const PHONES = [
  {src: 'assets/mobile/dayflow-mobile.png', cx: 640, at: K.toMobile + 20, rot: -6},
  {src: 'assets/mobile/sonora-mobile.png', cx: 960, at: K.toMobile + 2, rot: 0},
  {src: 'assets/mobile/sonora-player.png', cx: 1280, at: K.toMobile + 30, rot: 6},
];

const Cursor: React.FC<{x: number; y: number; press: number}> = ({x, y, press}) => (
  <svg width={40} height={46} style={{position: 'absolute', left: x - 4, top: y - 2, transform: `scale(${1 - 0.15 * press})`, transformOrigin: '4px 2px', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))'}}>
    <path d="M4 2 L4 34 L13 26 L19 40 L25 37 L19 24 L31 24 Z" fill={COL.cream} stroke={COL.black} strokeWidth={2} strokeLinejoin="round" />
  </svg>
);

export const Scene05Code: React.FC = () => {
  const f = useAbsFrame('s05');
  const t = f / 30;
  const start = SCENES.s05.from;
  const lines = codeLineStarts(K.typeStart);

  // copper line → editor
  const stretch = ramp(f, start, start + 10, 0, 1, E.outExpo);
  const toEdit = ramp(f, start + 8, start + 20, 0, 1, E.inOutExpo);
  const open = ramp(f, start + 16, start + 32, 0, 1, E.outExpo);
  const lineX0 = (112 - 112 * stretch) * (1 - toEdit) + EDIT.x * toEdit;
  const lineX1 = (1808 + 112 * stretch) * (1 - toEdit) + (EDIT.x + EDIT.w) * toEdit;
  const lineY = 540 + (EDIT.y - 540) * toEdit;

  // phases
  const mob = ramp(f, K.toMobile - 6, K.toMobile + 16, 0, 1, E.inOutExpo); // desktop → mobile
  const editOut = ramp(f, K.toMobile - 6, K.toMobile + 14, 0, 1, E.inExpo);
  const previewOut = ramp(f, K.browsers[0] - 2, K.browsers[0] + 14, 0, 1, E.inOut);
  const dark = ramp(f, K.riser06 + 10, SCENES.s05.to - 2, 0, 1, E.in);
  const push = 1 + 0.06 * ramp(f, K.toMobile, SCENES.s05.to, 0, 1, E.inOut);

  // design grid & click
  const grid = ramp(f, K.s05Titles[1] + 4, K.s05Titles[1] + 18, 0, 1, E.out) * (1 - ramp(f, K.click - 22, K.click - 10, 0, 1, E.inOut));
  const front = BROWSERS[2];
  const btn = {x: front.x + 73 * (BW / 1600) * 2, y: front.y + BAR_H + 331 * (BW / 1600) * 2 - 34};
  // button "Play Ember Hours" sits at (40..254, 562..618) in the 1600x800 capture
  const sc = BW / 1600;
  const bRect = {x: front.x + 40 * sc, y: front.y + BAR_H + 562 * sc, w: 214 * sc, h: 56 * sc};
  const cur = ramp(f, K.click - 26, K.click - 2, 0, 1, E.inOutExpo);
  const curX = 1640 + (bRect.x + bRect.w * 0.55 - 1640) * cur;
  const curY = 960 + (bRect.y + bRect.h * 0.5 - 960) * cur;
  const press = f >= K.click ? Math.exp(-(f - K.click) / 4) : 0;
  const ripple = ramp(f, K.click, K.click + 20, 0, 1, E.outExpo);
  void btn;

  return (
    <AbsoluteFill style={{overflow: 'hidden', background: `radial-gradient(circle at 72% 48%, #1f3127 0%, ${COL.forestDeep} 38%, ${COL.black} 100%)`}}>
      {/* faint dot grid backdrop */}
      <AbsoluteFill style={{opacity: 0.18 * open, backgroundImage: 'radial-gradient(rgba(241,235,221,0.5) 1px, transparent 1.4px)', backgroundSize: '32px 32px', backgroundPosition: `${-t * 6}px ${-t * 3}px`}} />

      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '960px 500px'}}>
        {/* ── editor ── */}
        {open > 0 ? (
          <div style={{position: 'absolute', left: EDIT.x - 260 * editOut, top: EDIT.y, width: EDIT.w, height: EDIT.h * open, overflow: 'hidden', borderRadius: 14, background: '#0f1512', boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(241,235,221,0.10)', opacity: 1 - editOut}}>
            <div style={{height: 40, display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px', background: '#16201b', borderBottom: '1px solid rgba(241,235,221,0.06)'}}>
              {['#B66A45', '#79543A', '#4a5a4f'].map((c) => <div key={c} style={{width: 11, height: 11, borderRadius: '50%', background: c}} />)}
              <div style={{marginLeft: 18, padding: '6px 14px', borderRadius: 8, background: 'rgba(241,235,221,0.07)', fontFamily: FONT.mono, fontSize: 14, color: COL.cream}}>Gallery.tsx</div>
              <div style={{fontFamily: FONT.mono, fontSize: 14, color: 'rgba(241,235,221,0.35)', marginLeft: 6}}>ArtCard.tsx</div>
            </div>
            <div style={{padding: '18px 8px'}}>
              <CodeView f={f} from={K.typeStart} />
            </div>
          </div>
        ) : null}
        {/* the copper line itself */}
        {open < 1 ? <div style={{position: 'absolute', left: lineX0, top: lineY - 1.5, width: lineX1 - lineX0, height: 3, background: COL.copper, boxShadow: '0 0 18px rgba(217,146,108,0.7)', opacity: 1 - open}} /> : null}

        {/* ── live preview of the component being written ── */}
        {f >= lines[2] && previewOut < 1 ? (
          <div style={{position: 'absolute', left: PREVIEW.x + 120 * previewOut, top: PREVIEW.y, opacity: (1 - previewOut) * ramp(f, lines[2], lines[2] + 12), transform: `translateY(${(1 - ramp(f, lines[2], lines[2] + 18, 0, 1, E.outExpo)) * 50}px)`}}>
            <div style={{position: 'relative'}}>
              <div style={{position: 'absolute', left: 0, top: 0, width: PREVIEW.w, height: PREVIEW.w / 2 + BAR_H, borderRadius: 12, overflow: 'hidden', background: '#121815', boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(241,235,221,0.10)'}}>
                <div style={{height: BAR_H, display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px', background: '#1c2420'}}>
                  {['#B66A45', '#79543A', '#4a5a4f'].map((c) => <div key={c} style={{width: 11, height: 11, borderRadius: '50%', background: c}} />)}
                  <div style={{marginLeft: 14, flex: 1, height: 22, borderRadius: 11, background: 'rgba(241,235,221,0.08)', display: 'flex', alignItems: 'center', paddingLeft: 12, fontFamily: FONT.label, fontSize: 12, color: 'rgba(241,235,221,0.6)'}}>localhost:5173/gallery</div>
                </div>
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, padding: 22}}>
                  {GALLERY.map((g, i) => {
                    const at = lines[2] + 8 + i * 3;
                    const p = springAt(f, at, 30, {damping: 13, stiffness: 150});
                    const activeIdx = Math.floor(Math.max(0, f - lines[3]) / 6) % 8;
                    const isActive = f >= lines[3] && i === activeIdx;
                    return (
                      <div key={g} style={{height: 168, borderRadius: 10, overflow: 'hidden', transform: `scale(${(0.6 + 0.4 * p) * (isActive ? 1.05 : 1)})`, opacity: Math.min(1, p * 1.4), outline: isActive ? `3px solid ${COL.copper}` : '1px solid rgba(241,235,221,0.08)', outlineOffset: isActive ? 3 : 0}}>
                        <Img src={staticFile(`assets/art/${g}.webp`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 30%'}} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* ── real sites in browser windows ── */}
        {BROWSERS.map((b, i) => {
          const at = K.browsers[i];
          if (f < at - 2) return null;
          const p = ramp(f, at, at + 20, 0, 1, E.outExpo);
          const outP = mob;
          const fly = i === 2 ? 0 : 1;
          const par = Math.sin(t * 0.8 + i) * 5;
          return (
            <div key={b.src} style={{position: 'absolute', left: 0, top: 0, transform: `translate(${(1 - p) * 1100 + outP * (fly ? 900 : 0)}px, ${par - outP * (fly ? 200 : 0)}px) rotate(${(1 - p) * 6}deg)`, opacity: i === 2 ? 1 - ramp(f, K.toMobile - 2, K.toMobile + 10, 0, 1, E.linear) : 1 - outP}}>
              <BrowserFrame src={b.src} url={b.url} w={BW} style={{left: b.x, top: b.y, transform: i === 2 ? `scale(${1 - 0.5 * mob})` : undefined, transformOrigin: '50% 50%'}}>
                {i === 2 && grid > 0 ? (
                  <div style={{position: 'absolute', inset: 0, opacity: grid}}>
                    {Array.from({length: 12}).map((_, k) => (
                      <div key={k} style={{position: 'absolute', top: 0, bottom: 0, left: 20 + k * ((BW - 40) / 12), width: (BW - 40) / 12 - 12, background: 'rgba(217,146,108,0.14)', borderLeft: '1px solid rgba(217,146,108,0.5)', borderRight: '1px solid rgba(217,146,108,0.5)', transform: `scaleY(${ramp(f, K.s05Titles[1] + 4 + k, K.s05Titles[1] + 16 + k, 0, 1, E.outExpo)})`, transformOrigin: 'top'}} />
                    ))}
                  </div>
                ) : null}
              </BrowserFrame>
            </div>
          );
        })}

        {/* button press: ripple + glow on the real "Play" button */}
        {f >= K.click - 30 && mob < 0.2 ? (
          <>
            {press > 0.01 || ripple < 1 ? (
              <div style={{position: 'absolute', left: bRect.x, top: bRect.y, width: bRect.w, height: bRect.h, borderRadius: bRect.h / 2, background: `rgba(10,10,8,${0.35 * press})`, boxShadow: f >= K.click ? `0 0 0 ${14 * ripple}px rgba(217,146,108,${0.6 * (1 - ripple)})` : undefined}} />
            ) : null}
            <Cursor x={curX} y={curY} press={press} />
          </>
        ) : null}

        {/* ── phones ── */}
        {PHONES.map((ph, i) => {
          if (f < ph.at - 4) return null;
          const p = springAt(f, ph.at, 30, {damping: 15, stiffness: 110});
          const h = 640;
          const w = (h - 2 * Math.round(h * 0.022)) / (844 / 390) + 2 * Math.round(h * 0.022);
          const float = Math.sin(t * 1.1 + i * 2) * 8;
          const fromX = i === 1 ? front.x + BW / 2 - ph.cx : (i === 0 ? -700 : 700);
          const fromY = i === 1 ? front.y + (BW / 2 + BAR_H) / 2 - 470 : 300;
          return (
            <PhoneFrame key={ph.src} src={ph.src} h={h} style={{left: ph.cx - w / 2, top: 150 + float, transform: `translate(${fromX * (1 - p)}px, ${fromY * (1 - p)}px) rotate(${ph.rot * p + (1 - p) * (i === 1 ? 0 : ph.rot * 3)}deg) scale(${0.7 + 0.3 * p})`, opacity: Math.min(1, p * 2)}} />
          );
        })}
        {/* beat-synced accent dots under the phones */}
        {mob > 0.5
          ? [0, 1, 2].map((i) => (
              <div key={i} style={{position: 'absolute', left: PHONES[i].cx - 5, top: 820, width: 10, height: 10, borderRadius: 5, background: COL.copperLight, opacity: (0.3 + 0.7 * beatPulse(f)) * ramp(f, PHONES[i].at + 6, PHONES[i].at + 16)}} />
            ))
          : null}
      </AbsoluteFill>

      {/* section label */}
      <div style={{position: 'absolute', left: 112, top: 104, opacity: ramp(f, start + 18, start + 34) * (1 - dark)}}>
        <Label color={COL.copperLight}>04 — The Code</Label>
      </div>
      {/* titles */}
      <div style={{position: 'absolute', left: 104, top: 846}}>
        {TITLES.map((ti, i) => {
          const at = K.s05Titles[i];
          const next = i < 2 ? K.s05Titles[i + 1] : SCENES.s05.to + 60;
          if (f < at - 1 || f > next + 2) return null;
          const p = ramp(f, at, at + 18, 0, 1, E.outExpo);
          const o = ramp(f, next - 8, next, 0, 1, E.in);
          return (
            <div key={ti} style={{position: 'absolute', left: 0, top: 0, overflow: 'hidden', height: 92}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 70, lineHeight: '92px', color: COL.cream, whiteSpace: 'nowrap', transform: `translateY(${(1 - p) * 105 - o * 105}%)`}}>
                {ti}
                <span style={{color: COL.copperLight}}>.</span>
              </div>
            </div>
          );
        })}
        <div style={{position: 'absolute', top: 96, left: 8, height: 2, background: COL.copper, width: 260 * ramp(f, K.s05Titles[0] + 8, K.s05Titles[0] + 30, 0, 1, E.outExpo) * (1 - dark)}} />
      </div>

      <Vignette strength={0.45} />
      <Caption text="With code, creativity takes another form." from={K.typeStart + 8} to={K.browsers[1] + 8} y={990} />
      {/* screen darkens into Scene 06 */}
      <AbsoluteFill style={{background: COL.black, opacity: dark}} />
      {rand(1) < 0 ? null : null}
    </AbsoluteFill>
  );
};
