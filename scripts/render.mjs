// Full render of the film: 1920x1080, 30 fps, H.264 (CRF 18) + AAC 320k, soundtrack = public/audio/mix.wav.
//   node scripts/mix.mjs        (rebuild the soundtrack first whenever timeline/SFX change)
//   node scripts/render.mjs [--out ../../videos/phantom-artz-intro-16x9.mp4] [--frames 0-2699] [--concurrency 4]
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const out = path.resolve(opt('out', '../../videos/phantom-artz-intro-16x9.mp4'));
const range = opt('frames', null);
const concurrency = Number(opt('concurrency', String(Math.max(1, Math.min(6, Math.floor(os.cpus().length / 2))))));
fs.mkdirSync(path.dirname(out), {recursive: true});

const t0 = Date.now();
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const inputProps = {withAudio: true};
const composition = await selectComposition({serveUrl, id: 'PhantomIntro', inputProps, browserExecutable: EDGE});
let last = -1;
await renderMedia({
  composition, serveUrl, outputLocation: out, inputProps, browserExecutable: EDGE,
  codec: 'h264', crf: 18, pixelFormat: 'yuv420p', audioCodec: 'aac', audioBitrate: '320k',
  concurrency, chromiumOptions: {gl: 'swiftshader'}, timeoutInMilliseconds: 120000,
  frameRange: range ? range.split('-').map(Number) : null,
  overwrite: true,
  onProgress: ({progress, renderedFrames, encodedFrames}) => {
    const p = Math.floor(progress * 100);
    if (p !== last && p % 2 === 0) { last = p; console.log(`${p}%  rendered ${renderedFrames}  encoded ${encodedFrames}  ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  },
});
console.log('wrote', out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB in', ((Date.now() - t0) / 1000).toFixed(0), 's');
