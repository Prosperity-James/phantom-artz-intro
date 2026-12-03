// SCENE 07 — THE FINALE: on the drop, pieces of every scene (art, waveforms, code, sites, phones,
// story panels) spiral in and overlap, collapse into the copper circle, the PA rubber stamp lands,
// a copper organic shape floods out behind it and a cream wipe settles on the end card.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Blob, Caption, COL, CopperMoon, E, FONT, Orbit, rand, ramp, springAt, StampLogo} from '../components/brand';
import {BrowserFrame, CodeView, PhoneFrame, RadialViz} from '../components/frames';
import {beatPulse} from '../components/audio';
import {K, SCENES} from '../timeline';
import {MUSIC} from '../data/music';
import {useAbsFrame} from './common';

type Item = {kind: 'img' | 'arch' | 'disc' | 'code' | 'browser' | 'phone'; src?: string; w: number; h: number; pos?: string; url?: string};
const ITEMS: Item[] = [
  {kind: 'img', src: 'assets/art/power-study.webp', w: 300, h: 300},
  {kind: 'browser', src: 'assets/web/sonora-cover.jpg', url: 'localhost:5173/sonora', w: 440, h: 256},
  {kind: 'arch', src: 'assets/art/flame-and-blade.webp', w: 220, h: 330, pos: '50% 20%'},
  {kind: 'disc', src: 'assets/covers/levels-to-this-cover.jpg', w: 230, h: 230},
  {kind: 'img', src: 'assets/img/chrono-cover.webp', w: 230, h: 300, pos: '45% 30%'},
  {kind: 'code', w: 420, h: 250},
  {kind: 'img', src: 'assets/art/portrait-in-gold.webp', w: 250, h: 250},
  {kind: 'phone', src: 'assets/mobile/dayflow-mobile.png', w: 170, h: 360},
  {kind: 'img', src: 'assets/img/haven-cover.webp', w: 240, h: 310, pos: '50% 30%'},
  {kind: 'disc', src: 'assets/covers/just-like-that-cover.jpg', w: 200, h: 200},
  {kind: 'browser', src: 'assets/web/lorekeep-cover.jpg', url: 'localhost:5173/lorekeep', w: 420, h: 246},
  {kind: 'img', src: 'assets/art/comic-page-night-office.webp', w: 230, h: 330, pos: '50% 20%'},
  {kind: 'arch', src: 'assets/art/hooded-crew.webp', w: 230, h: 320, pos: '40% 40%'},
  {kind: 'img', src: 'assets/art/burning-gaze.webp', w: 250, h: 250, pos: '50% 30%'},
];

const ItemView: React.FC<{it: Item; f: number}> = ({it, f}) => {
  const base: React.CSSProperties = {position: 'absolute', left: -it.w / 2, top: -it.h / 2, width: it.w, height: it.h, overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.6)'};
  if (it.kind === 'browser') return <BrowserFrame src={it.src!} url={it.url!} w={it.w} style={{left: -it.w / 2, top: -it.h / 2}} />;
  if (it.kind === 'phone') return <PhoneFrame src={it.src!} h={it.h} style={{left: -it.w / 2, top: -it.h / 2}} />;
  if (it.kind === 'code')
    return (
      <div style={{...base, borderRadius: 12, background: '#0f1512', padding: '14px 6px', boxSizing: 'border-box', boxShadow: '0 24px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(241,235,221,0.12)'}}>
        <div style={{transform: 'scale(0.62)', transformOrigin: '0 0', width: 700}}>
          <CodeView f={K.typeStart + 600 + f * 0} from={K.typeStart} cursor={false} />
        </div>
      </div>
    );
  if (it.kind === 'disc')
    return (
      <div style={{...base, borderRadius: '50%', transform: `rotate(${f * 4}deg)`, boxShadow: '0 0 0 5px #0A0A08, 0 24px 60px rgba(0,0,0,0.6)'}}>
        <Img src={staticFile(it.src!)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
    );
  const arch = it.kind === 'arch';
  return (
    <div style={{...base, borderRadius: arch ? `${it.w / 2}px ${it.w / 2}px 6px 6px` : 6, outline: arch ? undefined : '6px solid #F1EBDD'}}>
      <Img src={staticFile(it.src!)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: it.pos ?? 'center'}} />
    </div>
  );
};

export const Scene07Finale: React.FC = () => {
  const f = useAbsFrame('s07');
  const t = f / 30;
  const start = SCENES.s07.from;
  const pulse = beatPulse(f);

  const bgIn = ramp(f, start, start + 14, 0, 1, E.inOut);
  const swirl = Math.max(0, f - start);
  const collapse = ramp(f, K.collapse - 16, K.collapse, 0, 1, E.inExpo);
  const moonR = (70 * ramp(f, start + 4, start + 40, 0, 1, E.outExpo) + 8 * pulse) * (1 + 0.5 * Math.exp(-Math.max(0, f - K.collapse) / 6) * (f >= K.collapse ? 1 : 0));
  const preStamp = ramp(f, K.stamp - 14, K.stamp - 2, 0, 1, E.inOut);
  const stampP = ramp(f, K.stamp - 7, K.stamp, 0, 1, E.inExpo);
  const stamped = f >= K.stamp;
  const settle = stamped ? springAt(f, K.stamp, 30, {damping: 9, stiffness: 260}) : 0;
  const blobGrow = ramp(f, K.stamp + 3, K.cream + 2, 0, 1, E.outExpo);
  const wipe = ramp(f, K.cream - 2, K.cream + 20, 0, 1, E.inOutExpo);
  const lift = ramp(f, K.endText - 10, K.endText + 18, 0, 1, E.inOutExpo);
  const endPush = 1 + 0.025 * ramp(f, K.endText, SCENES.s07.to, 0, 1, E.linear);
  const shk = stamped && f < K.stamp + 14 ? 16 * Math.exp(-(f - K.stamp) / 3) : 0;
  const sx = (rand(f * 1.7) - 0.5) * shk, sy = (rand(f * 3.3 + 2) - 0.5) * shk;

  // logo position: centre on the stamp → lifted on the end card
  const logoH = 300 - 90 * lift;
  const logoY = 540 - 230 * lift;
  const logoScale = stamped ? 1 + 0.06 * (1 - settle) : 1.9 - 0.9 * stampP;

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{opacity: bgIn, background: `radial-gradient(circle at 50% 50%, #22362a 0%, ${COL.forestDeep} 40%, ${COL.black} 100%)`}} />

      <AbsoluteFill style={{transform: `translate(${sx}px, ${sy}px)`}}>
        {/* waveform ring around the centre while everything converges */}
        {f < K.collapse + 4 ? <RadialViz f={f} cx={960} cy={540} r={moonR + 30} len={150 * (1 - collapse)} n={110} colour={COL.copper} sw={4} opacity={ramp(f, start + 6, start + 24) * (1 - collapse)} /> : null}
        {f < K.stamp + 40 ? <Orbit x={960} y={540} rx={520 * (1 - 0.6 * collapse)} ry={140 * (1 - 0.6 * collapse)} rot={-12 + 1.2 * swirl} opacity={0.5 * ramp(f, start + 10, start + 30) * (1 - blobGrow)} dot={f * 0.1} /> : null}

        {/* converging pieces of every scene */}
        {f < K.collapse + 1
          ? ITEMS.map((it, i) => {
              const n = ITEMS.length;
              const inP = ramp(f, start + i * 1.5, start + 26 + i * 1.5, 0, 1, E.outExpo);
              const r1 = 360 + (i % 3) * 110 + rand(i + 2) * 40;
              const r = (1500 * (1 - inP) + r1 * inP) * (1 - 0.22 * ramp(f, start + 30, K.collapse - 16, 0, 1, E.inOut)) * (1 - collapse);
              const a = (i / n) * Math.PI * 2 + rand(i) * 0.3 + 0.0009 * swirl * swirl * 0.5 + swirl * 0.012;
              const x = 960 + Math.cos(a) * r * 1.35, y = 540 + Math.sin(a) * r * 0.78;
              const depth = 0.75 + 0.35 * ((i * 5) % 3) / 2;
              const s = depth * (1 - 0.85 * collapse) * (0.9 + 0.1 * inP);
              return (
                <div key={i} style={{position: 'absolute', left: x, top: y, transform: `rotate(${(rand(i + 7) - 0.5) * 24 + Math.sin(t + i) * 3}deg) scale(${s})`, zIndex: Math.round(depth * 10), opacity: Math.min(1, inP * 2) * (1 - ramp(f, K.collapse - 3, K.collapse, 0, 1, E.linear))}}>
                  <ItemView it={it} f={f} />
                </div>
              );
            })
          : null}

        {/* the copper circle everything collapses into */}
        {f < K.cream + 4 ? <CopperMoon x={960} y={540} r={moonR * (1 - 0.25 * preStamp)} glow={0.5} /> : null}
        {/* collapse shockwave */}
        {f >= K.collapse && f < K.collapse + 30 ? (
          <div style={{position: 'absolute', left: 960 - 900 * ramp(f, K.collapse, K.collapse + 28, 0, 1, E.outExpo), top: 540 - 900 * ramp(f, K.collapse, K.collapse + 28, 0, 1, E.outExpo), width: 1800 * ramp(f, K.collapse, K.collapse + 28, 0, 1, E.outExpo), height: 1800 * ramp(f, K.collapse, K.collapse + 28, 0, 1, E.outExpo), borderRadius: '50%', border: `3px solid rgba(217,146,108,${0.8 * (1 - ramp(f, K.collapse, K.collapse + 28))})`}} />
        ) : null}

        {/* beat ripples while the circle waits for the stamp */}
        {f >= K.collapse + 8 && f < K.stamp
          ? MUSIC.beats.filter((b) => b * 30 <= f && f - b * 30 < 24).map((b) => {
              const d = (f - b * 30) / 24;
              const rr = 80 + 420 * E.outExpo(d);
              return <div key={b} style={{position: 'absolute', left: 960 - rr, top: 540 - rr, width: 2 * rr, height: 2 * rr, borderRadius: '50%', border: `1.5px solid rgba(217,146,108,${0.55 * (1 - d)})`}} />;
            })
          : null}
        {/* copper organic shape expanding behind the stamp */}
        {blobGrow > 0 && wipe < 1 ? <Blob cx={960} cy={540} r={80 + 1250 * blobGrow} t={t * 1.4} seed={5} wob={0.22 * (1 - 0.6 * blobGrow)} fill={COL.copper} /> : null}
        {/* ink ring when the stamp lands */}
        {stamped && f < K.stamp + 22 ? <div style={{position: 'absolute', left: 960 - 230 * settle - 20, top: 540 - 230 * settle - 20, width: 460 * settle + 40, height: 460 * settle + 40, borderRadius: '50%', border: `2px solid rgba(241,235,221,${0.6 * (1 - ramp(f, K.stamp, K.stamp + 22))})`}} /> : null}
        {/* stamp logo (cream on dark / copper) */}
        {f >= K.stamp - 7 && wipe < 1 ? <StampLogo x={960} y={logoY} h={logoH} color={COL.cream} style={{transform: `scale(${logoScale})`, opacity: Math.min(1, stampP * 2.5), filter: stamped ? undefined : `blur(${(1 - stampP) * 6}px)`}} /> : null}
      </AbsoluteFill>

      {/* ── end card: cream wipe ── */}
      {wipe > 0 ? (
        <AbsoluteFill style={{clipPath: `circle(${wipe * 1200}px at 960px 540px)`, background: COL.cream}}>
          <AbsoluteFill style={{transform: `scale(${endPush})`, transformOrigin: '960px 500px'}}>
            <Orbit x={960} y={logoY} rx={250 - 30 * lift} ry={58} rot={-10 + 5 * Math.sin(f * 0.02)} stroke={COL.copper} sw={1.5} opacity={0.55 * lift} dot={f * 0.05} />
            <StampLogo x={960} y={logoY} h={logoH} color={COL.forest} />
            {/* type */}
            <div style={{position: 'absolute', left: 0, right: 0, top: 482, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
              <div style={{overflow: 'hidden', paddingBottom: 6}}>
                <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 104, lineHeight: '112px', color: COL.forest, letterSpacing: '0.01em', transform: `translateY(${(1 - ramp(f, K.endText, K.endText + 20, 0, 1, E.outExpo)) * 110}%)`}}>PHANTOM ARTZ</div>
              </div>
              <div style={{display: 'flex', marginTop: 20, fontFamily: FONT.label, fontWeight: 600, fontSize: 27, letterSpacing: '0.42em', color: COL.forestDeep, paddingLeft: '0.42em'}}>
                {'WHERE CREATIVITY COMES TO LIFE.'.split('').map((ch, i) => {
                  const p = ramp(f, K.endText + 10 + i * 0.7, K.endText + 26 + i * 0.7, 0, 1, E.outExpo);
                  return <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', opacity: p, transform: `translateY(${(1 - p) * 14}px)`}}>{ch}</span>;
                })}
              </div>
              <div style={{height: 2, marginTop: 30, background: COL.copper, width: 220 * ramp(f, K.endText + 22, K.endText + 44, 0, 1, E.outExpo)}} />
              <div style={{marginTop: 30, fontFamily: FONT.label, fontWeight: 600, fontSize: 23, letterSpacing: '0.36em', color: COL.forest, paddingLeft: '0.36em', display: 'flex', alignItems: 'center', gap: 26}}>
                {['ART', 'SOUND', 'CODE', 'STORIES'].map((w, i) => {
                  const p = ramp(f, K.endText + 28 + i * 6, K.endText + 44 + i * 6, 0, 1, E.outExpo);
                  return (
                    <React.Fragment key={w}>
                      {i > 0 ? <span style={{color: COL.copper, letterSpacing: 0, opacity: p, fontSize: 26}}>•</span> : null}
                      <span style={{opacity: p, transform: `translateY(${(1 - p) * 12}px)`, display: 'inline-block', marginRight: '-0.36em'}}>{w}</span>
                    </React.Fragment>
                  );
                })}
              </div>
              <div style={{marginTop: 34, fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 42, color: COL.forest, opacity: ramp(f, K.endText + 52, K.endText + 70), transform: `translateY(${(1 - ramp(f, K.endText + 52, K.endText + 72, 0, 1, E.outExpo)) * 14}px)`}}>
                Instagram: <span style={{color: COL.earth}}>@phantom__artz1</span>
              </div>
            </div>
          </AbsoluteFill>
          {/* soft paper vignette */}
          <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(121,84,58,0.16) 100%)'}} />
        </AbsoluteFill>
      ) : null}

      <Caption text="Different mediums. Different possibilities. One creative vision." from={start + 12} to={K.collapse - 14} y={1000} />
    </AbsoluteFill>
  );
};
