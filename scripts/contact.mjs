// Contact sheet of all JPG/PNG stills in a folder (labelled with frame + timecode), via headless Edge.
//   node scripts/contact.mjs <dir> <out.png|jpg> [cols=4] [width=1920]
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const [dir, out, cols = '4', width = '1920'] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
const W = Number(width), C = Number(cols), cellW = Math.floor((W - 8 * (C + 1)) / C), cellH = Math.round(cellW * 9 / 16) + 22;
const rows = Math.ceil(files.length / C), H = rows * (cellH + 8) + 8;
const tc = (f) => { const m = f.match(/(\d{3,4})/); if (!m) return f; const n = Number(m[1]); return `${f.replace(/\.(jpe?g|png)$/i, '')}  ·  ${Math.floor(n / 1800)}:${String(Math.floor(n / 30) % 60).padStart(2, '0')}.${String(n % 30).padStart(2, '0')}`; };
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${C},${cellW}px);gap:8px;padding:8px;font:13px Segoe UI,Arial">` +
  files.map((f) => `<div><img src="file:///${path.resolve(dir, f).replace(/\\/g, '/')}" style="width:${cellW}px;height:${Math.round(cellW * 9 / 16)}px;object-fit:cover;display:block"><div style="color:#ddd;padding:3px 2px">${tc(f)}</div></div>`).join('') + '</body>';
const tmp = path.resolve('out/tmp/contact.html');
fs.mkdirSync(path.dirname(tmp), {recursive: true});
fs.writeFileSync(tmp, html);
const userDir = path.resolve('out/tmp/edge-profile');
const png = out.replace(/\.jpe?g$/i, '.png');
const r = spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${userDir}`, '--virtual-time-budget=10000', `--screenshot=${path.resolve(png)}`, `--window-size=${W},${H}`, 'file:///' + tmp.replace(/\\/g, '/')], {encoding: 'utf8', timeout: 180000});
if (png !== out) {
  // convert to JPEG with Remotion's bundled ffmpeg
  const ff = path.resolve('node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
  spawnSync(ff, ['-v', 'error', '-y', '-i', png, '-q:v', '3', out]);
  fs.rmSync(png, {force: true});
}
console.log(r.status, fs.existsSync(out) ? 'ok ' + out : 'missing', files.length, 'stills');
