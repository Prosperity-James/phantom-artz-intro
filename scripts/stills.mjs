// Render review stills with headless Edge.
//   node scripts/stills.mjs <frames comma-separated> [--scale 0.5] [--out out/stills] [--comp PhantomIntro] [--prefix f]
// Frames are absolute film frames (0..2699) for PhantomIntro.
import path from 'node:path';
import fs from 'node:fs';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const frames = (args[0] || '0').split(',').filter(Boolean).flatMap((s) => {
  if (s.includes('-')) { const [a, b, st = '30'] = s.split(/[-:]/).map(Number); const o = []; for (let f = a; f <= b; f += st) o.push(f); return o; }
  return [Number(s)];
});
const scale = Number(opt('scale', '0.5'));
const outDir = path.resolve(opt('out', 'out/stills'));
const comp = opt('comp', 'PhantomIntro');
const prefix = opt('prefix', 'f');
const fmt = opt('format', 'jpeg');
fs.mkdirSync(outDir, {recursive: true});

const t0 = Date.now();
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const browser = await openBrowser('chrome', {browserExecutable: EDGE, chromiumOptions: {gl: 'swiftshader'}});
const composition = await selectComposition({serveUrl, id: comp, inputProps: {withAudio: false}, browserExecutable: EDGE, puppeteerInstance: browser});
for (const frame of frames) {
  const output = path.join(outDir, `${prefix}${String(frame).padStart(4, '0')}.${fmt === 'png' ? 'png' : 'jpg'}`);
  await renderStill({composition, serveUrl, output, frame, scale, imageFormat: fmt, jpegQuality: 88, inputProps: {withAudio: false}, puppeteerInstance: browser, browserExecutable: EDGE, overwrite: true});
  console.log('still', frame, path.relative(process.cwd(), output));
}
await browser.close({silent: true});
console.log('done in', ((Date.now() - t0) / 1000).toFixed(1), 's');
