// Verifies the final MP4:
//  1. parses the MP4 boxes: duration, timescale, tracks (video/audio), codec, frame count, size, fps
//  2. decode check: loads the file in headless Edge <video>, seeks to timestamps, draws the decoded
//     frames into a 4x4 contact sheet (proves the H.264 stream decodes) and reports duration/size and
//     whether audio was decoded (webkitAudioDecodedByteCount after a short muted playback).
//   node scripts/verify.mjs [file.mp4] [contact-sheet.jpg]
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const file = path.resolve(process.argv[2] || '../../videos/phantom-artz-intro-16x9.mp4');
const sheet = path.resolve(process.argv[3] || '../../videos/review/contact-sheet.jpg');
const buf = fs.readFileSync(file);

// ── 1. box parse ──
const boxes = (b, s, e) => { const out = []; let o = s; while (o + 8 <= e) { let size = b.readUInt32BE(o); const type = b.toString('ascii', o + 4, o + 8); let h = 8; if (size === 1) { size = Number(b.readBigUInt64BE(o + 8)); h = 16; } if (size === 0) size = e - o; out.push({type, s: o + h, e: o + size}); o += size; } return out; };
const find = (b, s, e, type) => boxes(b, s, e).find((x) => x.type === type);
const moov = find(buf, 0, buf.length, 'moov');
const mvhd = find(buf, moov.s, moov.e, 'mvhd');
const v = buf[mvhd.s];
const mvTs = v ? buf.readUInt32BE(mvhd.s + 20) : buf.readUInt32BE(mvhd.s + 12);
const mvDur = v ? Number(buf.readBigUInt64BE(mvhd.s + 24)) : buf.readUInt32BE(mvhd.s + 16);
const tracks = boxes(buf, moov.s, moov.e).filter((x) => x.type === 'trak').map((trak) => {
  const mdia = find(buf, trak.s, trak.e, 'mdia');
  const mdhd = find(buf, mdia.s, mdia.e, 'mdhd');
  const mv = buf[mdhd.s];
  const ts = mv ? buf.readUInt32BE(mdhd.s + 20) : buf.readUInt32BE(mdhd.s + 12);
  const dur = mv ? Number(buf.readBigUInt64BE(mdhd.s + 24)) : buf.readUInt32BE(mdhd.s + 16);
  const hdlr = find(buf, mdia.s, mdia.e, 'hdlr');
  const handler = buf.toString('ascii', hdlr.s + 8, hdlr.s + 12);
  const stbl = find(buf, find(buf, mdia.s, mdia.e, 'minf').s, find(buf, mdia.s, mdia.e, 'minf').e, 'stbl');
  const stsd = find(buf, stbl.s, stbl.e, 'stsd');
  const codec = buf.toString('ascii', stsd.s + 12, stsd.s + 16);
  const stsz = find(buf, stbl.s, stbl.e, 'stsz');
  const samples = buf.readUInt32BE(stsz.s + 8);
  const info = {handler, codec, timescale: ts, durationSec: +(dur / ts).toFixed(3), samples};
  if (handler === 'vide') { const e = stsd.s + 8 + 8; info.width = buf.readUInt16BE(e + 24); info.height = buf.readUInt16BE(e + 26); info.fps = +(samples / (dur / ts)).toFixed(3); }
  if (handler === 'soun') { const e = stsd.s + 8 + 8; info.channels = buf.readUInt16BE(e + 16); info.sampleRate = buf.readUInt32BE(e + 24) >>> 16; }
  return info;
});
const report = {file, sizeMB: +(buf.length / 1e6).toFixed(2), movieDurationSec: +(mvDur / mvTs).toFixed(3), tracks};
console.log(JSON.stringify(report, null, 1));

// ── 2. decode check in headless Edge ──
const times = [0.5, 3, 5.5, 9, 13, 19.8, 25, 31, 38, 43, 50.5, 56, 63, 69.5, 76, 88];
const url = 'file:///' + file.replace(/\\/g, '/');
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111">
<canvas id="c" width="1920" height="1140"></canvas>
<video id="v" src="${url}" muted preload="auto" style="display:none"></video>
<script>
const T = ${JSON.stringify(times)};
const v = document.getElementById('v'), c = document.getElementById('c'), g = c.getContext('2d');
g.fillStyle = '#111'; g.fillRect(0, 0, 1920, 1140); g.font = '15px Segoe UI'; g.fillStyle = '#ddd';
const seek = (t) => new Promise((r) => { const to = setTimeout(r, 4000); v.onseeked = () => { clearTimeout(to); r(); }; v.currentTime = Math.min(t, v.duration - 0.05); });
v.addEventListener('loadedmetadata', async () => {
  for (let i = 0; i < T.length; i++) {
    await seek(T[i]);
    await new Promise((r) => requestAnimationFrame(() => r()));
    const x = (i % 4) * 480, y = Math.floor(i / 4) * 280;
    g.drawImage(v, x + 2, y + 2, 476, 268);
    const d = g.getImageData(x + 240, y + 134, 1, 1).data;
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 2, y + 248, 120, 22); g.fillStyle = '#fff';
    g.fillText(Math.floor(T[i] / 60) + ':' + String((T[i] % 60).toFixed(1)).padStart(4, '0'), x + 8, y + 265);
  }
  v.currentTime = 40; await v.play().catch(() => {}); await new Promise((r) => setTimeout(r, 1500)); v.pause();
  g.fillStyle = '#ddd';
  g.fillText('decoded in Edge <video>: duration ' + v.duration.toFixed(3) + ' s, ' + v.videoWidth + 'x' + v.videoHeight + ', audio bytes decoded: ' + (v.webkitAudioDecodedByteCount ?? 'n/a') + ', video bytes decoded: ' + (v.webkitVideoDecodedByteCount ?? 'n/a') + ', error: ' + (v.error ? v.error.code : 'none'), 10, 1130);
  document.title = 'DONE';
});
v.addEventListener('error', () => { g.fillStyle = '#f66'; g.fillText('VIDEO ERROR ' + (v.error && v.error.code), 10, 1130); });
</script>`;
const tmp = path.resolve('out/tmp/verify.html');
fs.writeFileSync(tmp, html);
// Real-time headless Edge driven over the DevTools protocol (virtual time stalls <video> seeks).
const PORT = 9337;
const edge = spawn(EDGE, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.resolve('out/tmp/edge-profile-verify')}`, '--window-size=1920,1140', 'file:///' + tmp.replace(/\\/g, '/')], {stdio: 'ignore'});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 60 && !wsUrl; i++) {
  await sleep(500);
  try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsUrl = list.find((p) => p.type === 'page' && p.url.includes('verify.html'))?.webSocketDebuggerUrl; } catch {}
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
const evaluate = (expression) => new Promise((r) => { const n = ++id; pending.set(n, (res) => r(res?.result?.value)); ws.send(JSON.stringify({id: n, method: 'Runtime.evaluate', params: {expression, returnByValue: true}})); });
let done = false;
for (let i = 0; i < 240 && !done; i++) { await sleep(500); done = (await evaluate('document.title')) === 'DONE'; }
const shot = await new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({id: n, method: 'Page.captureScreenshot', params: {format: 'jpeg', quality: 88, clip: {x: 0, y: 0, width: 1920, height: 1140, scale: 1}, captureBeyondViewport: true}})); });
const dataUrl = shot?.data ? 'data:image/jpeg;base64,' + shot.data : null;
const stats = await evaluate("JSON.stringify({duration: v.duration, w: v.videoWidth, h: v.videoHeight, audioBytes: v.webkitAudioDecodedByteCount, videoBytes: v.webkitVideoDecodedByteCount, decodedFrames: v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality().totalVideoFrames : null, error: v.error && v.error.code})");
ws.close(); edge.kill();
if (dataUrl) { fs.mkdirSync(path.dirname(sheet), {recursive: true}); fs.writeFileSync(sheet, Buffer.from(dataUrl.split(',')[1], 'base64')); }
report.edgeDecode = {completed: done, ...(stats ? JSON.parse(stats) : {})};
console.log('edge decode', JSON.stringify(report.edgeDecode), fs.existsSync(sheet) ? 'contact sheet ' + sheet : 'no sheet');
fs.mkdirSync(path.resolve('out/analysis'), {recursive: true});
fs.writeFileSync(path.resolve('out/analysis/verify-report.json'), JSON.stringify(report, null, 1));
process.exit(0);
