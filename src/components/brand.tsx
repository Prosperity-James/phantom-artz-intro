// Shared brand components: arch mask, copper moon, orbit, organic blob, paper grain, stamp logo,
// captions/labels and easing helpers.  Everything is a pure function of the frame number.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig, spring} from 'remotion';

export const COL = {
  forest: '#263A2E',
  forestDeep: '#17241C',
  earth: '#79543A',
  copper: '#B66A45',
  copperLight: '#D9926C',
  cream: '#F1EBDD',
  black: '#0A0A08',
};

export const FONT = {
  display: "'Syne', sans-serif",
  serif: "'Instrument Serif', serif",
  label: "'Manrope', sans-serif",
  mono: "'JetBrains Mono', monospace",
};

// ── easing helpers ─────────────────────────────────────────────────────────
export const E = {
  outExpo: Easing.bezier(0.16, 1, 0.3, 1),
  inOutExpo: Easing.bezier(0.87, 0, 0.13, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  out: Easing.bezier(0.22, 1, 0.36, 1),
  in: Easing.bezier(0.55, 0, 1, 0.45),
  inExpo: Easing.bezier(0.7, 0, 0.84, 0),
  linear: (t: number) => t,
};
/** Clamped interpolate between two frames with an easing curve. */
export const ramp = (f: number, f0: number, f1: number, a = 0, b = 1, ease: (t: number) => number = E.outExpo) =>
  interpolate(f, [f0, f1], [a, b], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
/** Spring that starts at frame `at`. */
export const springAt = (f: number, at: number, fps = 30, config: Partial<{damping: number; stiffness: number; mass: number}> = {}) =>
  spring({frame: f - at, fps, config: {damping: 16, stiffness: 120, mass: 0.9, ...config}});
/** Deterministic pseudo-random in [0,1) from an integer seed. */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ── Arch geometry ──────────────────────────────────────────────────────────
/** SVG path of a tall round-topped arch (the "Phantom Arch") in a w×h box. */
export const archPath = (w: number, h: number, x = 0, y = 0) =>
  `M${x},${y + h} L${x},${y + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w},${y + w / 2} L${x + w},${y + h} Z`;

/** Children clipped to an arch shape. `reveal` 0..1 grows the arch from the bottom. */
export const ArchMask: React.FC<{w: number; h: number; x: number; y: number; reveal?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({w, h, x, y, reveal = 1, children, style}) => {
  const hh = Math.max(0.001, h * reveal);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, clipPath: `path('${archPath(w, Math.max(hh, w / 2 + 0.01), 0, h - Math.max(hh, w / 2 + 0.01))}')`, overflow: 'hidden', ...style}}>
      {children}
    </div>
  );
};

export const ArchOutline: React.FC<{w: number; h: number; x: number; y: number; stroke?: string; sw?: number; draw?: number; opacity?: number}> = ({w, h, x, y, stroke = COL.cream, sw = 2, draw = 1, opacity = 1}) => {
  const len = 2 * (h - w / 2) + Math.PI * w / 2 + w;
  return (
    <svg style={{position: 'absolute', left: x - sw, top: y - sw, overflow: 'visible', opacity}} width={w + 2 * sw} height={h + 2 * sw}>
      <path d={archPath(w, h, sw, sw)} fill="none" stroke={stroke} strokeWidth={sw} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
    </svg>
  );
};

// ── Copper moon & orbit ───────────────────────────────────────────────────
export const CopperMoon: React.FC<{x: number; y: number; r: number; opacity?: number; glow?: number}> = ({x, y, r, opacity = 1, glow = 0.35}) => (
  <div
    style={{
      position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', opacity,
      background: `radial-gradient(circle at 35% 30%, ${COL.copperLight} 0%, ${COL.copper} 55%, #9a5636 100%)`,
      boxShadow: `0 0 ${r * 0.9}px ${r * 0.15}px rgba(182,106,69,${glow})`,
    }}
  />
);

export const Orbit: React.FC<{x: number; y: number; rx: number; ry: number; rot: number; stroke?: string; sw?: number; opacity?: number; draw?: number; dot?: number}> = ({x, y, rx, ry, rot, stroke = COL.cream, sw = 1.5, opacity = 0.7, draw = 1, dot}) => {
  const len = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  return (
    <svg style={{position: 'absolute', left: x - rx - 10, top: y - rx - 10, overflow: 'visible', opacity}} width={2 * rx + 20} height={2 * rx + 20}>
      <g transform={`rotate(${rot} ${rx + 10} ${rx + 10})`}>
        <ellipse cx={rx + 10} cy={rx + 10} rx={rx} ry={ry} fill="none" stroke={stroke} strokeWidth={sw} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
        {dot !== undefined ? <circle cx={rx + 10 + rx * Math.cos(dot)} cy={rx + 10 + ry * Math.sin(dot)} r={sw * 3} fill={COL.copperLight} /> : null}
      </g>
    </svg>
  );
};

// ── Organic blob ──────────────────────────────────────────────────────────
/** Closed smooth organic path around (cx,cy), radius r, wobbling with time t. */
export const blobPath = (cx: number, cy: number, r: number, t: number, seed = 1, wob = 0.18, n = 9) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wob * (0.55 * Math.sin(t * 1.3 + i * 1.7 + seed) + 0.3 * Math.sin(t * 0.7 + i * 2.9 + seed * 2.1) + 0.15 * Math.sin(t * 2.1 + i * 0.6 + seed * 3.7));
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]);
  }
  // Catmull-Rom → cubic Bézier
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + 'Z';
};

export const Blob: React.FC<{cx: number; cy: number; r: number; t: number; seed?: number; wob?: number; fill?: string; opacity?: number; style?: React.CSSProperties}> = ({cx, cy, r, t, seed = 1, wob = 0.18, fill = COL.copper, opacity = 1, style}) => (
  <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity, ...style}}>
    <path d={blobPath(cx, cy, r, t, seed, wob)} fill={fill} />
  </svg>
);

// ── Paper grain overlay ───────────────────────────────────────────────────
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.09}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity}}>
      <svg width={1920} height={1080} viewBox="0 0 960 540" preserveAspectRatio="none">
        <filter id={`grain${f % 4}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={(f % 4) + 1} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="960" height="540" filter={`url(#grain${f % 4})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Soft vignette. */
export const Vignette: React.FC<{strength?: number}> = ({strength = 0.55}) => (
  <AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength}) 100%)`}} />
);

// ── Stamp logo (white-on-transparent mask tinted with CSS) ─────────────────
export const StampLogo: React.FC<{x: number; y: number; h: number; color?: string; style?: React.CSSProperties}> = ({x, y, h, color = COL.cream, style}) => {
  const w = (h * 359) / 640;
  const url = `url(${staticFile('assets/img/logo-mask.png')})`;
  return (
    <div
      style={{
        position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, background: color,
        WebkitMaskImage: url, maskImage: url, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
        ...style,
      }}
    />
  );
};

// ── Typography helpers ────────────────────────────────────────────────────
export const Label: React.FC<{children: React.ReactNode; style?: React.CSSProperties; size?: number; color?: string}> = ({children, style, size = 18, color = COL.cream}) => (
  <div style={{fontFamily: FONT.label, fontWeight: 600, fontSize: size, letterSpacing: '0.32em', textTransform: 'uppercase', color, whiteSpace: 'nowrap', ...style}}>{children}</div>
);

/** Short VO caption: bottom-centre, Instrument Serif italic, cream on a soft dark backing. */
export const Caption: React.FC<{text: string; from: number; to: number; y?: number; dark?: boolean}> = ({text, from, to, y = 960, dark = false}) => {
  const f = useCurrentFrame();
  if (f < from - 1 || f > to + 1) return null;
  const a = Math.min(ramp(f, from, from + 12, 0, 1, E.out), ramp(f, to - 10, to, 1, 0, E.inOut));
  const rise = ramp(f, from, from + 18, 14, 0, E.outExpo);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y - 60, height: 120, display: 'flex', justifyContent: 'center', alignItems: 'center', opacity: a, pointerEvents: 'none'}}>
      <div
        style={{
          transform: `translateY(${rise}px)`, fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 38, lineHeight: 1.15, color: dark ? COL.forestDeep : COL.cream, maxWidth: 1500, textAlign: 'center',
          padding: '10px 34px 12px', borderRadius: 40,
          background: dark ? 'rgba(241,235,221,0.0)' : 'rgba(10,10,8,0.62)', backdropFilter: dark ? undefined : 'blur(6px)',
          textShadow: dark ? 'none' : '0 1px 12px rgba(0,0,0,0.6)',
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** Per-letter kinetic reveal: letters rise from a mask with a stagger. */
export const SplitReveal: React.FC<{text: string; start: number; stagger?: number; dur?: number; style?: React.CSSProperties; from?: 'below' | 'above'}> = ({text, start, stagger = 2, dur = 18, style, from = 'below'}) => {
  const f = useCurrentFrame();
  return (
    <span style={{display: 'inline-flex', overflow: 'hidden', paddingBottom: '0.08em', ...style}}>
      {text.split('').map((ch, i) => {
        const p = ramp(f, start + i * stagger, start + i * stagger + dur, 0, 1, E.outExpo);
        return (
          <span key={i} style={{display: 'inline-block', transform: `translateY(${(1 - p) * (from === 'below' ? 105 : -105)}%)`, opacity: p > 0 ? 1 : 0, whiteSpace: 'pre'}}>
            {ch}
          </span>
        );
      })}
    </span>
  );
};

/** Image that fills a box with object-fit cover (crop/scale only). */
export const CoverImg: React.FC<{src: string; style?: React.CSSProperties; pos?: string; fit?: 'cover' | 'contain'}> = ({src, style, pos = 'center', fit = 'cover'}) => (
  <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: fit, objectPosition: pos, display: 'block', ...style}} />
);

export const useFps = () => useVideoConfig().fps;
