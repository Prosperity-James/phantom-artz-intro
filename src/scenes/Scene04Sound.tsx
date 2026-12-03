// SCENE 04 — THE SOUND: the last comic page is sliced into strips that become a live waveform;
// beat-locked hard cuts between a radial visualiser (both track covers as spinning discs),
// a step sequencer and an audio-player UI.  Every bar is driven by the real analysed spectrum.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Caption, COL, CopperMoon, E, FONT, Label, Orbit, rand, ramp, springAt, Vignette} from '../components/brand';
import {BarWave, fmtTime, RadialViz, songTime} from '../components/frames';
import {beatPulse, rms} from '../components/audio';
import {K, SCENES} from '../timeline';
import {MUSIC} from '../data/music';
import {useAbsFrame} from './common';

const WORDS = ['SOUND', 'RHYTHM', 'EXPRESSION'];
const HERO = {x: 1134, y: 110, w: 690, h: 860, src: 'assets/art/my-mom-is-a-legend-cover.webp'}; // last tile of Scene 03
const STRIPS = 36;
const WAVE = {x: 112, w: 1696};

/** Scene 03's hero tile sliced into vertical strips that fly into a centred bar waveform. */
const StripsToWave: React.FC<{f: number; start: number}> = ({f, start}) => {
  const out = [];
  const sw = HERO.w / STRIPS;
  const gap = WAVE.w / STRIPS;
  for (let i = 0; i < STRIPS; i++) {
    const d = Math.abs(i - STRIPS / 2) * 0.5 + rand(i + 40) * 3;
    const p = ramp(f, start + 2 + d, start + 30 + d, 0, 1, E.inOutExpo);
    const tint = ramp(f, start + 6 + d, start + 26 + d, 0, 1, E.inOut);
    const pos = Math.abs((i / (STRIPS - 1)) * 2 - 1);
    const bh = 40 + 300 * Math.max(0.05, 0.5 * (1 - pos) + 0.5 * rand(i + 7)) * (0.6 + 0.6 * beatPulse(f));
    const bw = gap * 0.42;
    const x = HERO.x + i * sw + (WAVE.x + i * gap + (gap - bw) / 2 - HERO.x - i * sw) * p;
    const w = sw + (bw - sw) * p;
    const h = HERO.h + (bh - HERO.h) * p;
    const y = HERO.y + (540 - bh / 2 - HERO.y) * p + Math.sin(i * 0.7 + f * 0.2) * 20 * p * (1 - p) * 4;
    out.push(
      <div key={i} style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', borderRadius: (w / 2) * p, opacity: 1 - ramp(f, start + 40, start + 47, 0, 1, E.linear)}}>
        <Img src={staticFile(HERO.src)} style={{position: 'absolute', left: -i * sw * (1 - p) + ((w - HERO.w) / 2) * p, top: 0, width: HERO.w, height: HERO.h, objectFit: 'cover', objectPosition: '50% 30%', opacity: 1 - tint * 0.9, maxWidth: 'none'}} />
        <div style={{position: 'absolute', inset: 0, background: COL.copper, opacity: tint}} />
      </div>,
    );
  }
  return <>{out}</>;
};

/** 16-step sequencer lit by the real beat grid. */
const Sequencer: React.FC<{f: number; x: number; y: number; w: number}> = ({f, x, y, w}) => {
  const t = f / 30;
  let bi = 0;
  MUSIC.beats.forEach((b, i) => { if (b <= t) bi = i; });
  const cell = w / 16;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: 3 * cell}}>
      {[0, 1, 2].map((row) => (
        <div key={row} style={{display: 'flex', gap: 0}}>
          {Array.from({length: 16}).map((_, k) => {
            const on = row === 0 ? k % 4 === 0 : row === 1 ? k % 4 === 2 : k % 2 === 1 || rand(k + 3) > 0.7;
            const here = bi % 16 === k;
            const lit = here ? beatPulse(f) : 0;
            return (
              <div key={k} style={{width: cell - 8, height: cell - 8, margin: 4, borderRadius: 6, background: on ? (lit > 0.05 ? COL.copperLight : 'rgba(182,106,69,0.55)') : 'rgba(241,235,221,0.07)', transform: `scale(${1 + 0.18 * lit})`, boxShadow: lit > 0.2 ? `0 0 ${24 * lit}px rgba(217,146,108,${0.8 * lit})` : undefined, outline: here ? '1.5px solid rgba(241,235,221,0.6)' : undefined}} />
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** Audio-player interface card (brand-styled), real song position + RMS scrubber. */
const PlayerCard: React.FC<{f: number; x: number; y: number; p: number}> = ({f, x, y, p}) => {
  const st = songTime(f);
  const prog = st / MUSIC.songDuration;
  const bars = 54;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 620, height: 800, borderRadius: 28, background: COL.cream, boxShadow: '0 40px 100px rgba(0,0,0,0.6)', padding: 34, boxSizing: 'border-box', transform: `translateY(${(1 - p) * 120}px) rotate(${(1 - p) * 4}deg)`, opacity: Math.min(1, p * 2)}}>
      <div style={{display: 'flex', justifyContent: 'space-between'}}>
        <Label size={13} color={COL.forest}>Now playing</Label>
        <Label size={13} color="rgba(23,36,28,0.45)">Phantom</Label>
      </div>
      <div style={{marginTop: 22, width: 552, height: 330, borderRadius: 16, overflow: 'hidden', position: 'relative'}}>
        <Img src={staticFile('assets/covers/levels-to-this-cover.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 62%', transform: `scale(${1.06 - 0.04 * p})`}} />
      </div>
      <div style={{marginTop: 24, fontFamily: FONT.display, fontWeight: 800, fontSize: 40, color: COL.forestDeep}}>Levels To This</div>
      <div style={{fontFamily: FONT.label, fontWeight: 500, fontSize: 19, color: 'rgba(23,36,28,0.6)', marginTop: 2}}>Phantom · Single</div>
      <svg width={552} height={64} style={{marginTop: 18, display: 'block'}}>
        {Array.from({length: bars}).map((_, k) => {
          const v = rms(Math.min(2699, k * 50 + 25));
          const h = 8 + 52 * v;
          const played = k / bars < prog;
          return <rect key={k} x={k * (552 / bars)} y={32 - h / 2} width={552 / bars - 4} height={h} rx={2} fill={played ? COL.copper : 'rgba(23,36,28,0.2)'} />;
        })}
      </svg>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT.mono, fontSize: 15, color: 'rgba(23,36,28,0.6)', marginTop: 6}}>
        <span>{fmtTime(st)}</span>
        <span>{fmtTime(MUSIC.songDuration)}</span>
      </div>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 56, marginTop: 14}}>
        <svg width={30} height={30}><path d="M26 5 L10 15 L26 25 Z M6 5 V25" stroke={COL.forestDeep} strokeWidth={3} fill={COL.forestDeep} /></svg>
        <div style={{width: 82, height: 82, borderRadius: '50%', background: COL.copper, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + 0.06 * beatPulse(f)})`, boxShadow: `0 0 0 ${10 * beatPulse(f)}px rgba(182,106,69,0.18)`}}>
          <svg width={30} height={30}><rect x={6} y={4} width={6} height={22} rx={2} fill={COL.cream} /><rect x={18} y={4} width={6} height={22} rx={2} fill={COL.cream} /></svg>
        </div>
        <svg width={30} height={30}><path d="M4 5 L20 15 L4 25 Z M24 5 V25" stroke={COL.forestDeep} strokeWidth={3} fill={COL.forestDeep} /></svg>
      </div>
    </div>
  );
};

const UpNext: React.FC<{f: number; x: number; y: number; p: number}> = ({x, y, p}) => (
  <div style={{position: 'absolute', left: x, top: y, width: 440, height: 120, borderRadius: 20, background: COL.forestDeep, boxShadow: '0 30px 70px rgba(0,0,0,0.5), 0 0 0 1px rgba(241,235,221,0.12)', display: 'flex', alignItems: 'center', gap: 20, padding: 16, boxSizing: 'border-box', transform: `translateX(${(1 - p) * 300}px)`, opacity: p}}>
    <Img src={staticFile('assets/covers/just-like-that-cover.jpg')} style={{width: 88, height: 88, borderRadius: 12, objectFit: 'cover'}} />
    <div>
      <Label size={12} color={COL.copperLight}>Up next</Label>
      <div style={{fontFamily: FONT.display, fontWeight: 700, fontSize: 28, color: COL.cream, marginTop: 6}}>Just Like That</div>
    </div>
  </div>
);

export const Scene04Sound: React.FC = () => {
  const f = useAbsFrame('s04');
  const t = f / 30;
  const start = SCENES.s04.from;
  const cuts = K.s04Cuts;
  const shot = cuts.reduce((a, c, i) => (f >= c ? i + 1 : a), 0); // 0 = transition, 1..5 = beat-cut shots
  const cutAt = shot === 0 ? start : cuts[shot - 1];
  const since = f - cutAt;
  const punch = shot > 0 ? 1 + 0.05 * Math.exp(-since / 4) : 1; // tiny zoom kick on every cut
  const flash = shot > 0 ? Math.exp(-since / 2.5) * 0.25 : 0;
  const bgIn = ramp(f, start, start + 14, 0, 1, E.inOut);
  const out = ramp(f, K.s04Out, K.s04Out + 34, 0, 1, E.inOutExpo); // waveform flattens into the copper line
  const outFade = ramp(f, K.s04Out - 4, K.s04Out + 14, 0, 1, E.inOut);
  const pulse = beatPulse(f);

  // bottom waveform: centred during the transition, then a low band, then back to centre and flat
  const waveY = shot === 0 ? 540 : 540 + (870 - 540) * (1 - out);
  const waveAmp = shot === 0 ? 360 : (shot === 2 ? 0 : 110) * (1 - out) + 300 * out * (1 - out) * 2;
  const waveIn = shot === 0 ? ramp(f, start + 34, start + 44, 0, 1, E.linear) : 1;

  // camera per shot (hard cuts)
  const cam = [
    {s: 1, x: 0, y: 0},
    {s: 1, x: 0, y: 0},
    {s: 1.22, x: 0, y: -30},
    {s: 1, x: 0, y: 0},
    {s: 1, x: 0, y: 0},
    {s: 1, x: 0, y: 0},
  ][shot];
  const drift = since * 0.0016;

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{opacity: bgIn, background: `radial-gradient(circle at 72% 48%, #1f3127 0%, ${COL.forestDeep} 38%, ${COL.black} 100%)`}} />
      {shot === 0 ? <StripsToWave f={f} start={start} /> : null}

      {/* waveform band (also the shot-0 waveform the strips became, and the exit line) */}
      {shot > 0 || f >= start + 34 ? <BarWave f={f} x={WAVE.x} y={waveY} w={WAVE.w} amp={waveAmp} n={shot === 0 ? 36 : 72} colour={COL.copper} flatten={out} opacity={waveIn * (shot === 0 || out > 0 ? 1 : 0.7)} /> : null}
      <AbsoluteFill style={{transform: `scale(${(cam.s + drift) * punch}) translate(${cam.x}px, ${cam.y}px)`, transformOrigin: '1440px 520px', opacity: 1 - outFade}}>
        {/* soft blob + orbit behind the visualiser */}
        {shot >= 1 && shot <= 3 ? (
          <>
            <CopperMoon x={1440 + 330} y={520 - 300} r={46 + 6 * pulse} opacity={0.9} glow={0.4} />
            <Orbit x={1440} y={520} rx={430} ry={120} rot={-14 + 0.4 * (f - start)} opacity={0.45} dot={f * 0.07} />
            <RadialViz f={f} cx={1440} cy={520} r={shot === 3 ? 190 : 170} len={140} colour={shot === 3 ? COL.cream : COL.copper} sw={shot === 2 ? 6 : 5} cover={shot === 3 ? 'assets/covers/just-like-that-cover.jpg' : 'assets/covers/levels-to-this-cover.jpg'} spin={t * 24} />
          </>
        ) : null}
        {shot === 2 ? <Sequencer f={f} x={1040} y={800} w={800} /> : null}

        {shot === 4 ? (
          <>
            <RadialViz f={f} cx={1640} cy={300} r={0} len={170} n={72} colour="rgba(182,106,69,0.55)" sw={4} />
            <PlayerCard f={f} x={1184} y={140} p={springAt(f, cuts[3], 30, {damping: 15, stiffness: 140})} />
            <UpNext f={f} x={700} y={690} p={ramp(f, cuts[3] + 8, cuts[3] + 26, 0, 1, E.outExpo)} />
          </>
        ) : null}

        {shot === 5 ? (
          <>
            <Orbit x={1500} y={520} rx={420} ry={150} rot={-8 + 0.3 * (f - start)} opacity={0.5} dot={f * 0.08} />
            <RadialViz f={f} cx={1350} cy={430} r={120} len={80} n={72} colour={COL.copper} sw={4} cover="assets/covers/levels-to-this-cover.jpg" spin={t * 30} />
            <RadialViz f={f + 7} cx={1665} cy={610} r={95} len={60} n={64} colour={COL.cream} sw={3.5} cover="assets/covers/just-like-that-cover.jpg" spin={-t * 26} />
            <div style={{position: 'absolute', left: 1350 - 150, top: 430 + 225, width: 300, textAlign: 'center'}}>
              <Label size={15} color={COL.copperLight}>Levels To This</Label>
            </div>
            <div style={{position: 'absolute', left: 1665 - 150, top: 610 + 180, width: 300, textAlign: 'center'}}>
              <Label size={15} color={COL.cream}>Just Like That</Label>
            </div>
          </>
        ) : null}
      </AbsoluteFill>


      {/* section label */}
      <div style={{position: 'absolute', left: 112, top: 118, opacity: ramp(f, start + 10, start + 26) * (1 - outFade)}}>
        <Label color={COL.copperLight}>03 — The Sound</Label>
      </div>

      {/* words */}
      <div style={{position: 'absolute', left: 104, top: 300, opacity: 1 - outFade}}>
        {WORDS.map((w, i) => {
          const at = K.s04Words[i];
          const p = ramp(f, at, at + 16, 0, 1, E.outExpo);
          const active = shot <= 3 ? i === shot - 1 : true;
          const dot = at <= f ? 1 + 0.5 * Math.exp(-(f - at) / 5) : 1;
          return (
            <div key={w} style={{overflow: 'hidden', height: 122}}>
              <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 92, lineHeight: '122px', color: active ? COL.cream : 'rgba(241,235,221,0.42)', transform: `translateY(${(1 - p) * 110}%)`, whiteSpace: 'nowrap'}}>
                {w}
                <span style={{color: COL.copperLight, display: 'inline-block', transform: `scale(${dot})`}}>.</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* cut flash */}
      {flash > 0.01 ? <AbsoluteFill style={{background: COL.copperLight, opacity: flash * (1 - out), mixBlendMode: 'screen'}} /> : null}
      <Vignette strength={0.5} />
      <Caption text="Beyond the canvas, there's sound. Another creative language." from={cuts[0] + 10} to={cuts[2] + 36} y={990} />
    </AbsoluteFill>
  );
};
