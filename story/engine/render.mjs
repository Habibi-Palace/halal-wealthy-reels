// node render.mjs <workdir> stills 1,5,9 | video      (env NODE_PATH -> playwright, THREE_DIR -> node_modules/three)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const here = path.dirname(fileURLToPath(import.meta.url)), [work, mode, arg] = process.argv.slice(2), three = process.env.THREE_DIR;
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  const f = u.startsWith('/three/') ? path.join(three, u.slice(7)) : u === '/episode.json' || u === '/timing.json' ? path.join(work, u) : u === '/font.ttf' ? process.env.FONT : path.join(here, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); });
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('pageerror', e => console.log('[err]', e.message)); page.on('console', m => m.type() === 'error' && console.log('[page]', m.text()));
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
const shot = async t => Buffer.from((await page.evaluate(t => { renderAt(t); return document.getElementById('out').toDataURL('image/jpeg', .93); }, t)).split(',')[1], 'base64');
if (mode === 'stills') {
  fs.mkdirSync(path.join(work, 'stills'), { recursive: true });
  for (const t of arg.split(',').map(Number)) { const t0 = Date.now(); fs.writeFileSync(path.join(work, 'stills', `s_${t.toFixed(2).padStart(6, '0')}.jpg`), await shot(t)); console.log(t, Date.now() - t0, 'ms'); }
} else {
  const dur = await page.evaluate(() => duration), n = Math.round(dur * 30);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', path.join(work, 'silent.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < n; f++) { if (!ff.stdin.write(await shot(f / 30))) await new Promise(r => ff.stdin.once('drain', r)); if (f % 150 === 0) console.log('frame', f, '/', n); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
await browser.close(); server.close();
