// SCENE 01 — THE INTRO: copper dot → organic blob → geometric shapes → kinetic "PHANTOM ARTZ".
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ArchOutline, Blob, Caption, COL, CopperMoon, E, FONT, Orbit, rand, ramp, springAt, Vignette} from '../components/brand';
import {K, SCENES} from '../timeline';
import {useAbsFrame} from './common';

const TITLE = 'PHANTOM ARTZ';
const MOON = {x: 960, y: 278, r: 128};

export const Scene01Intro: React.FC = () => {
  const f = useAbsFrame('s01');
  const t = f / 30;

  // dot → blob → moon
  const dot = springAt(f, K.dotPop, 30, {damping: 9, stiffness: 180});
  const grow = ramp(f, K.blobGrow, K.blobGrow + 36, 0, 1, E.outExpo);
  const settle = ramp(f, K.shapes[0] - 2, K.shapes[3] + 16, 0, 1, E.inOutExpo);
  const blobR = f < K.blobGrow ? 9 * dot : 9 + (240 - 9) * grow + (MOON.r - 240) * settle;
  const blobX = 960 + (MOON.x - 960) * settle;
  const blobY = 540 + (MOON.y - 540) * settle;
  const wob = 0.24 * grow * (1 - settle) + 0.02;
  const moonSwap = ramp(f, K.shapes[3] + 10, K.shapes[3] + 22, 0, 1, E.inOut);

  // camera: gentle push in through the whole scene + extra push into the transition
  const cam = 1 + 0.035 * (f / SCENES.s01.to) + ramp(f, K.s02Reveal - 10, SCENES.s01.to + 24, 0, 0.12, E.in);

  // shapes
  const s = K.shapes.map((at) => springAt(f, at, 30, {damping: 13, stiffness: 90}));
  const spin = (at: number, speed: number) => (f > at ? speed * Math.pow(Math.max(0, f - at), 0.7) : 0);

  // title
  const lock = springAt(f, K.titleLock, 30, {damping: 10, stiffness: 160});
  const punch = f >= K.titleLock ? 1 + 0.045 * (1 - lock) : 1;
  const ring = ramp(f, K.titleLock, K.titleLock + 26, 0, 1, E.outExpo);

  return (
    <AbsoluteFill style={{background: COL.black, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${cam})`, transformOrigin: `${MOON.x}px ${MOON.y + 120}px`}}>
        {/* soft forest glow that breathes in once the shapes appear */}
        <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, rgba(38,58,46,${0.75 * s[0]}) 0%, rgba(23,36,28,${0.5 * s[0]}) 35%, rgba(10,10,8,0) 70%)`}} />

        {/* forest square (rotating, behind) */}
        <div
          style={{
            position: 'absolute', left: 960 - 130 + (520 - 960) * s[2], top: 540 - 130 + (600 - 540) * s[2], width: 260, height: 260,
            background: COL.forest, opacity: 0.95 * Math.min(1, s[2] * 1.4), transform: `rotate(${12 + spin(K.shapes[2], 2.2) + 0.25 * f}deg) scale(${0.3 + 0.7 * s[2]})`,
          }}
        />
        {/* copper outline square */}
        <div
          style={{
            position: 'absolute', left: 960 - 85 + (1390 - 960) * s[2], top: 540 - 85 + (380 - 540) * s[2], width: 170, height: 170,
            border: `2px solid ${COL.copperLight}`, opacity: s[2], transform: `rotate(${-20 - spin(K.shapes[2], 2.8) - 0.3 * f}deg) scale(${0.3 + 0.7 * s[2]})`,
          }}
        />
        {/* earth-brown disc + cream triangle */}
        <div style={{position: 'absolute', left: 960 - 60 + (1560 - 960) * s[3], top: 540 - 60 + (800 - 540) * s[3], width: 120, height: 120, borderRadius: '50%', background: COL.earth, opacity: 0.9 * s[3], transform: `scale(${s[3]})`}} />
        <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, opacity: s[3]}}>
          <g transform={`translate(${960 + (470 - 960) * s[3]} ${540 + (330 - 540) * s[3]}) rotate(${40 + spin(K.shapes[3], 2.4) + 0.4 * f}) scale(${0.4 + 0.6 * s[3]})`}>
            <polygon points="0,-70 61,35 -61,35" fill="none" stroke={COL.cream} strokeWidth={2} />
          </g>
        </svg>

        {/* Phantom Arch outline */}
        <div style={{position: 'absolute', inset: 0, transform: `scale(${0.7 + 0.3 * s[0]})`, transformOrigin: '960px 540px'}}>
          <ArchOutline x={960 - 270} y={120} w={540} h={820} stroke={COL.cream} sw={2} draw={ramp(f, K.shapes[0], K.shapes[0] + 40, 0, 1, E.inOut)} opacity={0.55} />
        </div>

        {/* blob → moon */}
        {f >= K.dotPop && moonSwap < 1 ? <Blob cx={blobX} cy={blobY} r={blobR} t={t * 1.6} seed={3} wob={wob} fill={COL.copper} opacity={1 - moonSwap} /> : null}
        {moonSwap > 0 ? <CopperMoon x={MOON.x} y={MOON.y + Math.sin(t * 1.2) * 4} r={MOON.r} opacity={moonSwap} /> : null}

        {/* orbit */}
        <Orbit x={MOON.x} y={MOON.y} rx={300} ry={74} rot={-12 + 0.35 * f} draw={ramp(f, K.shapes[1], K.shapes[1] + 34, 0, 1, E.inOut)} opacity={0.75} sw={1.6} dot={f * 0.06} />

        {/* impact ring when the title locks */}
        {ring > 0 && ring < 1 ? (
          <div style={{position: 'absolute', left: 960 - 900 * ring, top: 525 - 900 * ring, width: 1800 * ring, height: 1800 * ring, borderRadius: '50%', border: `2px solid rgba(217,146,108,${0.6 * (1 - ring)})`}} />
        ) : null}

        {/* kinetic title */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 440, display: 'flex', justifyContent: 'center', transform: `scale(${punch})`}}>
          {TITLE.split('').map((ch, i) => {
            const at = K.lettersStart + i * 2;
            const p = ramp(f, at, at + 24, 0, 1, E.outExpo);
            const r1 = rand(i + 1), r2 = rand(i + 17), r3 = rand(i + 33);
            const dx = (r1 - 0.5) * 1100, dy = (r2 - 0.5) * 520, rot = (r3 - 0.5) * 160;
            const blur = (1 - p) * 16;
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block', fontFamily: FONT.display, fontWeight: 800, fontSize: 108, lineHeight: 1, letterSpacing: '0.01em', color: COL.cream, whiteSpace: 'pre',
                  transform: `translate(${dx * (1 - p)}px, ${dy * (1 - p)}px) rotate(${rot * (1 - p)}deg) scale(${1 + 1.6 * (1 - p)})`,
                  opacity: p, filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>

        {/* tagline */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
          <div style={{height: 2, width: 640 * ramp(f, K.tagline - 4, K.tagline + 22, 0, 1, E.outExpo), background: COL.copper}} />
          <div style={{fontFamily: FONT.label, fontWeight: 600, fontSize: 30, letterSpacing: '0.42em', color: COL.cream, display: 'flex'}}>
            {'WHERE CREATIVITY COMES TO LIFE.'.split('').map((ch, i) => {
              const p = ramp(f, K.tagline + i * 0.8, K.tagline + i * 0.8 + 16, 0, 1, E.outExpo);
              return (
                <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', opacity: p, transform: `translateY(${(1 - p) * 18}px)`, filter: p < 0.9 ? `blur(${(1 - p) * 6}px)` : undefined}}>
                  {ch}
                </span>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>

      <Vignette strength={0.6} />
      <Caption text="Every great idea begins somewhere." from={36} to={124} />
      <Caption text="All it needs is an imagination willing to bring it to life." from={156} to={238} />
    </AbsoluteFill>
  );
};
