// Loads the brand fonts (copied from @fontsource/* npm packages into public/fonts) before any frame renders.
import {continueRender, delayRender, staticFile} from 'remotion';

const faces: [string, string, string, string][] = [
  ['Syne', 'syne-latin-700-normal.woff2', '700', 'normal'],
  ['Syne', 'syne-latin-800-normal.woff2', '800', 'normal'],
  ['Instrument Serif', 'instrument-serif-latin-400-italic.woff2', '400', 'italic'],
  ['Instrument Serif', 'instrument-serif-latin-400-normal.woff2', '400', 'normal'],
  ['Manrope', 'manrope-latin-400-normal.woff2', '400', 'normal'],
  ['Manrope', 'manrope-latin-500-normal.woff2', '500', 'normal'],
  ['Manrope', 'manrope-latin-600-normal.woff2', '600', 'normal'],
  ['JetBrains Mono', 'jetbrains-mono-latin-400-normal.woff2', '400', 'normal'],
  ['JetBrains Mono', 'jetbrains-mono-latin-500-normal.woff2', '500', 'normal'],
];

let started = false;
export const loadFonts = () => {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('fonts');
  Promise.all(
    faces.map(([family, file, weight, style]) => {
      const ff = new FontFace(family, `url(${staticFile('fonts/' + file)}) format('woff2')`, {weight, style});
      return ff.load().then((loaded) => document.fonts.add(loaded));
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
};
