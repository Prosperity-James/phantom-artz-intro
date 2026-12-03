// Screenshot a local HTML file with headless Edge.  node scripts/shot.mjs <html> <out.png> <w> <h>
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const [html, out, w = '1600', h = '1000'] = process.argv.slice(2);
const userDir = path.resolve('out/tmp/edge-profile');
fs.mkdirSync(userDir, {recursive: true});
const r = spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${userDir}`,
  '--virtual-time-budget=8000', `--screenshot=${path.resolve(out)}`, `--window-size=${w},${h}`, 'file:///' + path.resolve(html).replace(/\\/g, '/')], {encoding: 'utf8', timeout: 120000});
console.log(r.status, fs.existsSync(out) ? 'ok ' + out : 'missing', (r.stderr || '').split('\n').filter((l) => /error/i.test(l) && !/gpu|GLES|dbus/i.test(l)).slice(0, 3).join('\n'));
