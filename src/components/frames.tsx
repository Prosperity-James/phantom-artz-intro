// Device frames, code view and audio visualisers shared by Scenes 04–07.
import React from 'react';
import {Img, staticFile} from 'remotion';
import {COL, FONT} from './brand';
import {beatPulse, rms, spectrumAt} from './audio';
import {CODE_LINES, typedChars} from '../timeline';
import {MUSIC} from '../data/music';

// ── Browser window (screenshots are 2:1, the content box keeps 2:1 so nothing is distorted) ──
export const BAR_H = 36;
export const BrowserFrame: React.FC<{src: string; url: string; w: number; style?: React.CSSProperties; children?: React.ReactNode; dark?: boolean; contentH?: number; pos?: string}> = ({src, url, w, style, children, dark = true, contentH, pos = 'left top'}) => {
  const ch = contentH ?? w / 2;
  return (
    <div style={{position: 'absolute', width: w, height: ch + BAR_H, borderRadius: 12, overflow: 'hidden', background: dark ? '#151a17' : '#ece6d8', boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(241,235,221,0.10)', ...style}}>
      <div style={{height: BAR_H, display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px', background: dark ? '#1c2420' : '#e2dccd'}}>
        {['#B66A45', '#79543A', '#4a5a4f'].map((c) => (
          <div key={c} style={{width: 11, height: 11, borderRadius: '50%', background: c}} />
        ))}
        <div style={{marginLeft: 14, flex: 1, height: 22, borderRadius: 11, background: dark ? 'rgba(241,235,221,0.08)' : 'rgba(23,36,28,0.08)', display: 'flex', alignItems: 'center', paddingLeft: 12, fontFamily: FONT.label, fontSize: 12, fontWeight: 500, color: dark ? 'rgba(241,235,221,0.6)' : 'rgba(23,36,28,0.6)', letterSpacing: '0.02em'}}>
          {url}
        </div>
      </div>
      <div style={{position: 'relative', width: w, height: ch, overflow: 'hidden'}}>
        <Img src={staticFile(src)} style={{width: w, height: ch, objectFit: 'cover', objectPosition: pos, display: 'block'}} />
        {children}
      </div>
    </div>
  );
};

// ── Phone (screenshots are 390x844) ──
export const PHONE_AR = 844 / 390;
export const PhoneFrame: React.FC<{src: string; h: number; style?: React.CSSProperties}> = ({src, h, style}) => {
  const bez = Math.round(h * 0.022);
  const sw = (h - 2 * bez) / PHONE_AR;
  return (
    <div style={{position: 'absolute', width: sw + 2 * bez, height: h, borderRadius: h * 0.075, background: '#0d0f0e', padding: bez, boxSizing: 'border-box', boxShadow: '0 40px 90px rgba(0,0,0,0.6), 0 0 0 1.5px rgba(241,235,221,0.16)', ...style}}>
      <div style={{width: sw, height: h - 2 * bez, borderRadius: h * 0.06, overflow: 'hidden', position: 'relative', background: '#000'}}>
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} />
        <div style={{position: 'absolute', top: h * 0.012, left: '50%', width: sw * 0.3, height: h * 0.032, marginLeft: -sw * 0.15, borderRadius: 99, background: '#000'}} />
      </div>
    </div>
  );
};

// ── Code view with light syntax highlighting ──
const KW = new Set(['import', 'from', 'export', 'function', 'const', 'return', 'type']);
const tokenColour = (tok: string, prev: string) => {
  if (/^['"]/.test(tok)) return '#b9c98f';
  if (KW.has(tok)) return COL.copperLight;
  if (/^[A-Z]/.test(tok)) return '#8fc1a5';
  if (/^\d/.test(tok)) return '#e6c46a';
  if (prev === '<' || prev === '</') return '#8fc1a5';
  if (/^[a-z]\w*$/.test(tok)) return COL.cream;
  return 'rgba(241,235,221,0.55)';
};
const tokenize = (s: string) => s.match(/'[^']*'?|"[^"]*"?|<\/|=>|\w+|\s+|./g) ?? [];

export const CodeView: React.FC<{f: number; from: number; fontSize?: number; lineH?: number; cursor?: boolean}> = ({f, from, fontSize = 21, lineH = 31, cursor = true}) => {
  let lastLine = 0;
  CODE_LINES.forEach((_, i) => { if (typedChars(f, from, i) > 0 || (i > 0 && f >= from && typedChars(f, from, i - 1) === CODE_LINES[i - 1].length && CODE_LINES[i] === '')) lastLine = i; });
  return (
    <div style={{fontFamily: FONT.mono, fontSize, lineHeight: `${lineH}px`, whiteSpace: 'pre', fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0'}}>
      {CODE_LINES.map((line, i) => {
        const n = typedChars(f, from, i);
        const vis = line.slice(0, n);
        const toks = tokenize(vis);
        const isCur = i === lastLine;
        return (
          <div key={i} style={{display: 'flex', height: lineH, background: isCur ? 'rgba(241,235,221,0.04)' : undefined}}>
            <span style={{width: 46, textAlign: 'right', paddingRight: 22, color: isCur ? 'rgba(241,235,221,0.7)' : 'rgba(241,235,221,0.22)', flexShrink: 0}}>{i + 1}</span>
            <span>
              {toks.map((tk, k) => (
                <span key={k} style={{color: tokenColour(tk, toks[k - 1] ?? '')}}>{tk}</span>
              ))}
              {cursor && isCur && Math.floor(f / 8) % 2 === 0 ? <span style={{display: 'inline-block', width: 2, height: lineH * 0.7, background: COL.copperLight, verticalAlign: 'middle', marginLeft: 1}} /> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// ── Radial spectrum visualiser (real analysed spectrum) ──
export const RadialViz: React.FC<{f: number; cx: number; cy: number; r: number; len: number; n?: number; colour?: string; sw?: number; cover?: string; spin?: number; opacity?: number}> = ({f, cx, cy, r, len, n = 96, colour = COL.copper, sw = 5, cover, spin = 0, opacity = 1}) => {
  const pulse = beatPulse(f);
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const pos = 1 - Math.abs((i / n) * 2 - 1); // mirrored: bass at the top, highs at the bottom
    const v = spectrumAt(f, 0.04 + 0.86 * (1 - pos));
    const l = 6 + len * Math.pow(v, 1.3);
    const r0 = r + 10 + pulse * 6;
    lines.push(<line key={i} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={cx + Math.cos(a) * (r0 + l)} y2={cy + Math.sin(a) * (r0 + l)} stroke={colour} strokeWidth={sw} strokeLinecap="round" />);
  }
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity}}>
      <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <circle cx={cx} cy={cy} r={r + 2 + pulse * 10} fill="none" stroke={COL.copperLight} strokeOpacity={0.35 + 0.4 * pulse} strokeWidth={1.5} />
        <circle cx={cx} cy={cy} r={r + len + 26} fill="none" stroke={COL.cream} strokeOpacity={0.1} strokeWidth={1} strokeDasharray="2 8" />
        {lines}
      </svg>
      {cover ? (
        <div style={{position: 'absolute', left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: '50%', overflow: 'hidden', transform: `rotate(${spin}deg) scale(${1 + 0.02 * pulse})`, boxShadow: '0 0 0 6px rgba(10,10,8,0.9), 0 20px 60px rgba(0,0,0,0.6)'}}>
          <Img src={staticFile(cover)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'repeating-radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 5px, rgba(0,0,0,0.07) 6px)'}} />
          <div style={{position: 'absolute', left: r - 10, top: r - 10, width: 20, height: 20, borderRadius: '50%', background: COL.black, boxShadow: `0 0 0 4px ${COL.cream}`}} />
        </div>
      ) : null}
    </div>
  );
};

// ── Linear bar waveform (spectrum across x) ──
export const BarWave: React.FC<{f: number; x: number; y: number; w: number; amp: number; n?: number; colour?: string; flatten?: number; opacity?: number}> = ({f, x, y, w, amp, n = 64, colour = COL.copper, flatten = 0, opacity = 1}) => {
  const gap = w / n;
  const bw = gap * (0.45 + 0.55 * flatten);
  const bars = [];
  for (let i = 0; i < n; i++) {
    const pos = Math.abs((i / (n - 1)) * 2 - 1);
    const v = spectrumAt(f, 0.03 + 0.8 * pos) * (0.65 + 0.35 * rms(f));
    const h = Math.max(3, (6 + amp * v) * (1 - flatten) + 3 * flatten);
    bars.push(<rect key={i} x={x + i * gap + (gap - bw) / 2} y={y - h / 2} width={bw + flatten * 1.2} height={h} rx={Math.min(bw / 2, h / 2) * (1 - flatten)} fill={colour} />);
  }
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, opacity, overflow: 'visible'}}>
      {bars}
    </svg>
  );
};

/** Music time (seconds into the song) at a film frame. */
export const songTime = (f: number) => MUSIC.excerptStart + f / 30;
export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
