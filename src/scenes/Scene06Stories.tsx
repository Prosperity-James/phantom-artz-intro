// SCENE 06 — THE STORIES: the screen darkens; comic panels drift in the dark; three dramatic reveals
// on the song's break — CHRONO, HAVEN, FLAMEBOUND — then the three titles arrange around the frame.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {ArchMask, ArchOutline, Caption, COL, E, FONT, Label, rand, ramp, springAt, Vignette} from '../components/brand';
import {K, SCENES} from '../timeline';
import {useAbsFrame} from './common';

const A = (n: string) => `assets/art/${n}.webp`;
const I = (n: string) => `assets/img/${n}.webp`;

const shake = (f: number, at: number, amp = 14) => {
  if (f < at || f > at + 18) return [0, 0];
  const k = amp * Math.exp(-(f - at) / 4);
  return [(rand(f * 3.1) - 0.5) * k, (rand(f * 7.7 + 1) - 0.5) * k];
};

/** Bordered comic panel holding a cropped image. */
const Panel: React.FC<{src: string; x: number; y: number; w: number; h: number; pos?: string; style?: React.CSSProperties; dim?: number; zoom?: number}> = ({src, x, y, w, h, pos = 'center', style, dim = 0, zoom = 1}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', background: '#000', boxShadow: '0 0 0 5px #0A0A08, 0 0 0 7px rgba(241,235,221,0.85), 0 30px 70px rgba(0,0,0,0.7)', ...style}}>
    <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${zoom})`, display: 'block'}} />
    {dim > 0 ? <div style={{position: 'absolute', inset: 0, background: '#0A0A08', opacity: dim}} /> : null}
  </div>
);

const BigTitle: React.FC<{text: string; f: number; at: number; size: number; out?: number; color?: string; stagger?: number}> = ({text, f, at, size, out = 0, color = COL.cream, stagger = 2}) => (
  <div style={{display: 'flex', justifyContent: 'center', fontFamily: FONT.display, fontWeight: 800, fontSize: size, lineHeight: 1, color, letterSpacing: '0.02em', textShadow: '0 10px 40px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)'}}>
    {text.split('').map((ch, i) => {
      const p = ramp(f, at - 6 + i * stagger, at + 8 + i * stagger, 0, 1, E.outExpo);
      const o = ramp(f, 0, 1, 0, 0) + out;
      const dy = (1 - p) * -220 * (i % 2 ? 1 : -1) * 0.6 + o * (i % 2 ? 160 : -160);
      return (
        <span key={i} style={{display: 'inline-block', transform: `translateY(${dy}px) scale(${1 + (1 - p) * 0.8})`, opacity: p * (1 - o), filter: p < 0.95 ? `blur(${(1 - p) * 14}px)` : undefined}}>
          {ch}
        </span>
      );
    })}
  </div>
);

const Hourglass: React.FC<{x: number; y: number; s: number; rot: number; opacity: number}> = ({x, y, s, rot, opacity}) => (
  <svg width={s} height={s * 1.3} style={{position: 'absolute', left: x - s / 2, top: y - s * 0.65, transform: `rotate(${rot}deg)`, opacity, overflow: 'visible'}}>
    <path d={`M${s * 0.1},2 L${s * 0.9},2 L${s * 0.5},${s * 0.65} L${s * 0.9},${s * 1.3 - 2} L${s * 0.1},${s * 1.3 - 2} L${s * 0.5},${s * 0.65} Z`} fill="none" stroke={COL.copperLight} strokeWidth={3} strokeLinejoin="round" />
    <path d={`M${s * 0.32},${s * 1.3 - 4} L${s * 0.68},${s * 1.3 - 4} L${s * 0.5},${s * 1.0} Z`} fill={COL.copper} />
  </svg>
);

const Embers: React.FC<{f: number; opacity: number}> = ({f, opacity}) => (
  <AbsoluteFill style={{opacity}}>
    {Array.from({length: 46}).map((_, i) => {
      const sp = 2 + rand(i + 5) * 4;
      const y = 1120 - ((f * sp + rand(i + 9) * 1200) % 1250);
      const x = 260 + rand(i + 1) * 1400 + Math.sin(f * 0.05 + i) * 30;
      const s = 2 + rand(i + 3) * 5;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: '50%', background: i % 3 ? COL.copperLight : '#ffcf8a', opacity: 0.4 + 0.6 * Math.abs(Math.sin(f * 0.3 + i)), boxShadow: `0 0 ${s * 3}px rgba(217,146,108,0.9)`}} />;
    })}
  </AbsoluteFill>
);

export const Scene06Stories: React.FC = () => {
  const f = useAbsFrame('s06');
  const t = f / 30;
  const start = SCENES.s06.from;

  // phase windows
  const chronoOut = ramp(f, K.haven - 10, K.haven, 0, 1, E.in);
  const havenOut = ramp(f, K.flame - 10, K.flame, 0, 1, E.in);
  const flameToArr = ramp(f, K.arrange - 4, K.arrange + 22, 0, 1, E.inOutExpo);
  const introOut = ramp(f, K.chrono - 8, K.chrono, 0, 1, E.in);
  const flash = (at: number) => (f >= at ? Math.exp(-(f - at) / 3) : 0);
  const fl = Math.max(flash(K.chrono), flash(K.haven), flash(K.flame));
  const sh = [shake(f, K.chrono), shake(f, K.haven), shake(f, K.flame, 18)].reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const inChrono = f >= K.chrono - 8 && f < K.haven + 2;
  const inHaven = f >= K.haven - 8 && f < K.flame + 2;
  const inFlame = f >= K.flame - 8;
  const warm = ramp(f, K.flame - 6, K.flame + 10, 0, 1, E.out);

  return (
    <AbsoluteFill style={{background: COL.black, overflow: 'hidden'}}>
      {/* background: dim drifting comic pages */}
      <AbsoluteFill style={{opacity: 0.13 * ramp(f, start, start + 30), filter: 'grayscale(1)'}}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{position: 'absolute', left: -80 + i * 420, top: -300 + ((t * (14 + i * 4) + i * 260) % 700) - 200, width: 380, height: 580, transform: `rotate(${(rand(i) - 0.5) * 10}deg)`}}>
            <Img src={staticFile(A(i % 2 ? 'comic-page-in-progress' : 'comic-page-night-office'))} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: `50% ${20 + i * 15}%`}} />
          </div>
        ))}
      </AbsoluteFill>
      {/* warm flame glow */}
      <AbsoluteFill style={{opacity: warm * (0.75 + 0.25 * Math.sin(f * 0.37) * Math.sin(f * 0.13)), background: `radial-gradient(ellipse at 50% 70%, rgba(182,106,69,0.55) 0%, rgba(121,84,58,0.25) 35%, rgba(10,10,8,0) 70%)`}} />

      <AbsoluteFill style={{transform: `translate(${sh[0]}px, ${sh[1]}px)`}}>
        {/* ── intro: letterbox panel opens on the night-office page ── */}
        {f < K.chrono + 2 ? (
          <div style={{position: 'absolute', left: 260, right: 260, top: 540 - 200 * ramp(f, start + 6, start + 26, 0, 1, E.inOutExpo), height: 400 * ramp(f, start + 6, start + 26, 0, 1, E.inOutExpo), overflow: 'hidden', opacity: 1 - introOut, boxShadow: '0 0 0 2px rgba(217,146,108,0.7)'}}>
            <Img src={staticFile(A('comic-page-night-office'))} style={{position: 'absolute', left: 0, width: '100%', top: -260 - (f - start) * 4, objectFit: 'cover', filter: 'brightness(0.75)'}} />
          </div>
        ) : null}
        {f < K.chrono + 2 ? <div style={{position: 'absolute', left: 260 + 1400 * ramp(f, start, start + 12, 0, 1, E.outExpo) * 0, top: 539, width: 1400 * ramp(f, start, start + 10, 0, 1, E.outExpo), height: 2, background: COL.copper, opacity: 1 - ramp(f, start + 8, start + 20)}} /> : null}

        {/* ── CHRONO ── */}
        {inChrono ? (
          <>
            <ArchMask x={140} y={150} w={470} h={800} reveal={ramp(f, K.chrono - 6, K.chrono + 16, 0, 1, E.outExpo)} style={{transform: `translateY(${-chronoOut * 1100}px)`}}>
              <div style={{position: 'absolute', inset: 0, transform: `scale(${1.15 - 0.1 * ramp(f, K.chrono, K.haven, 0, 1, E.linear)})`}}>
                <Img src={staticFile(I('chrono-cover'))} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '45% 30%'}} />
              </div>
            </ArchMask>
            <ArchOutline x={120} y={130} w={510} h={840} stroke={COL.copperLight} sw={2} draw={ramp(f, K.chrono, K.chrono + 30, 0, 1, E.inOut)} opacity={0.8 * (1 - chronoOut)} />
            <Panel src={A('chrono-character-sheet')} x={1300} y={150} w={500} h={500} pos="70% 40%" style={{transform: `translateX(${(1 - ramp(f, K.chrono + 2, K.chrono + 22, 0, 1, E.outExpo)) * 700 + chronoOut * 800}px) rotate(2deg)`}} zoom={1.0 + 0.06 * ramp(f, K.chrono, K.haven, 0, 1, E.linear)} />
            <Panel src={A('chrono-character-sheet')} x={1300} y={690} w={500} h={260} pos="30% 92%" style={{transform: `translateX(${(1 - ramp(f, K.chrono + 7, K.chrono + 27, 0, 1, E.outExpo)) * 700 + chronoOut * 900}px) rotate(2deg)`}} />
            <div style={{position: 'absolute', left: 0, right: 0, top: 400, height: 300, background: 'linear-gradient(180deg, rgba(10,10,8,0) 0%, rgba(10,10,8,0.78) 28%, rgba(10,10,8,0.78) 72%, rgba(10,10,8,0) 100%)', opacity: ramp(f, K.chrono - 4, K.chrono + 6) * (1 - chronoOut)}} />
            <Hourglass x={960} y={300} s={70} rot={180 * ramp(f, K.chrono + 10, K.chrono + 34, 0, 1, E.inOutExpo)} opacity={ramp(f, K.chrono + 4, K.chrono + 14) * (1 - chronoOut)} />
            <div style={{position: 'absolute', left: 0, right: 0, top: 440}}>
              <BigTitle text="CHRONO" f={f} at={K.chrono} size={190} out={chronoOut} />
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 660, display: 'flex', justifyContent: 'center', opacity: ramp(f, K.chrono + 14, K.chrono + 28) * (1 - chronoOut)}}>
              <Label size={18} color={COL.copperLight}>Story 01 / 03</Label>
            </div>
          </>
        ) : null}

        {/* ── HAVEN ── */}
        {inHaven ? (
          <>
            {[
              {src: A('comic-page-night-office'), x: 140, pos: '50% 18%', d: 0, dir: -1},
              {src: I('haven-cover'), x: 730, pos: '50% 35%', d: 4, dir: 1},
              {src: A('comic-page-in-progress'), x: 1320, pos: '50% 60%', d: 8, dir: -1},
            ].map((pn, i) => {
              const p = ramp(f, K.haven - 6 + pn.d, K.haven + 16 + pn.d, 0, 1, E.outExpo);
              const dim = 0.25 + 0.35 * ramp(f, K.haven + 10, K.haven + 30, 0, 1, E.inOut);
              const scroll = (f - K.haven) * 0.5 * pn.dir;
              return (
                <Panel key={i} src={pn.src} x={pn.x} y={130} w={460} h={820} pos={pn.pos} dim={dim} zoom={1.08}
                  style={{transform: `translateY(${(1 - p) * 1000 * pn.dir + scroll + havenOut * -1100 * pn.dir}px) rotate(${-2 + i * 2}deg)`}} />
              );
            })}
            <div style={{position: 'absolute', left: 0, right: 0, top: 380, height: 320, background: 'linear-gradient(180deg, rgba(10,10,8,0) 0%, rgba(10,10,8,0.82) 30%, rgba(10,10,8,0.82) 70%, rgba(10,10,8,0) 100%)', opacity: ramp(f, K.haven - 4, K.haven + 6) * (1 - havenOut)}} />
            {(() => {
              const s = springAt(f, K.haven, 30, {damping: 11, stiffness: 170});
              const w = 980;
              return (
                <div style={{position: 'absolute', left: 960 - w / 2, top: 540 - (w * 212 / 670) / 2, width: w, height: (w * 212) / 670, transform: `scale(${(1.35 - 0.35 * s) * (1 - 0.3 * havenOut)})`, opacity: Math.min(1, s * 3) * (1 - havenOut), filter: 'drop-shadow(0 10px 30px rgba(0,0,0,0.9))'}}>
                  <Img src={staticFile(I('haven-logo'))} style={{width: '100%', height: '100%'}} />
                </div>
              );
            })()}
            <div style={{position: 'absolute', left: 0, right: 0, top: 740, display: 'flex', justifyContent: 'center', opacity: ramp(f, K.haven + 14, K.haven + 28) * (1 - havenOut)}}>
              <Label size={18} color={COL.copperLight}>Story 02 / 03</Label>
            </div>
          </>
        ) : null}

        {/* ── FLAMEBOUND → arrangement ── */}
        {inFlame ? (
          <>
            {[
              {src: A('burning-gaze'), name: 'Soul Flame', cx: 520, pos: '50% 30%', d: 6, ax: 1395, ay: 330},
              {src: A('flame-and-blade'), name: 'Soul King', cx: 960, pos: '50% 22%', d: 0, ax: 960, ay: 300},
              {src: A('oros-character-sheet'), name: 'Oros', cx: 1400, pos: '35% 40%', d: 10, ax: 525, ay: 330},
            ].map((a, i) => {
              const p = ramp(f, K.flame - 6 + a.d, K.flame + 18 + a.d, 0, 1, E.outExpo);
              const w = 380 - 120 * flameToArr, h = 600 - 210 * flameToArr;
              const cx = a.cx + (a.ax - a.cx) * flameToArr;
              const top = 140 + (a.ay - h / 2 - 140 + 60) * flameToArr;
              const bob = Math.sin(t * 1.2 + i) * 6;
              return (
                <React.Fragment key={a.name}>
                  <ArchMask x={cx - w / 2} y={top + bob + (1 - p) * 700} w={w} h={h}>
                    <div style={{position: 'absolute', inset: 0, transform: `scale(${1.12 - 0.08 * ramp(f, K.flame, SCENES.s06.to, 0, 1, E.linear)})`}}>
                      <Img src={staticFile(a.src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.pos}} />
                    </div>
                  </ArchMask>
                  <ArchOutline x={cx - w / 2 - 12} y={top + bob + (1 - p) * 700 - 12} w={w + 24} h={h + 24} stroke={COL.copperLight} sw={1.5} draw={ramp(f, K.flame + a.d, K.flame + a.d + 26, 0, 1, E.inOut)} opacity={0.75} />
                  <div style={{position: 'absolute', left: cx - 200, width: 400, top: top + h + 26 + bob, textAlign: 'center', opacity: ramp(f, K.flame + 14 + a.d, K.flame + 26 + a.d) * (1 - flameToArr)}}>
                    <Label size={17} color={COL.cream}>{a.name}</Label>
                  </div>
                </React.Fragment>
              );
            })}
            {/* FLAMEBOUND title: centre-bottom, then moves to the bottom of the arrangement */}
            <div style={{position: 'absolute', left: 0, right: 0, top: 836 + 20 * flameToArr, transform: `scale(${1 - 0.25 * flameToArr})`, transformOrigin: '960px 60px'}}>
              <BigTitle text="FLAMEBOUND" f={f} at={K.flame} size={124} stagger={1.5} color={COL.cream} />
            </div>
            {/* CHRONO + HAVEN return to frame the arrangement */}
            {flameToArr > 0 ? (
              <>
                <div style={{position: 'absolute', left: 112 - (1 - flameToArr) * 700, top: 104, fontFamily: FONT.display, fontWeight: 800, fontSize: 92, color: COL.cream, textShadow: '0 8px 30px rgba(0,0,0,0.8)'}}>
                  CHRONO
                  <div style={{height: 3, width: 120, background: COL.copper, marginTop: 8}} />
                </div>
                <div style={{position: 'absolute', left: 1808 - 480 + (1 - flameToArr) * 800, top: 104, width: 480, height: 480 * 212 / 670}}>
                  <Img src={staticFile(I('haven-logo'))} style={{width: '100%', height: '100%'}} />
                </div>
              </>
            ) : null}
          </>
        ) : null}
        <Embers f={f} opacity={warm} />
      </AbsoluteFill>

      {/* section label */}
      <div style={{position: 'absolute', left: 112, top: 118, opacity: ramp(f, start + 10, start + 26) * (1 - ramp(f, K.chrono - 4, K.chrono + 4))}}>
        <Label color={COL.copperLight}>05 — The Stories</Label>
      </div>
      {fl > 0.01 ? <AbsoluteFill style={{background: COL.copperLight, opacity: fl * 0.45, mixBlendMode: 'screen'}} /> : null}
      <Vignette strength={0.7} />
      <Caption text="Worlds, characters and ideas that exist beyond the ordinary." from={start + 6} to={K.chrono + 40} y={1000} />
    </AbsoluteFill>
  );
};
