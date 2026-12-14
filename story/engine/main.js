// Plays an episode: /episode.json + /timing.json. window.renderAt(t) draws one frame.
import * as THREE from 'three';
import { makeChar, animate } from './characters.js';
import { makeWorld } from './world.js';
const W = 720, H = 1280;
await document.fonts.load('700 40px Cap');
const ep = await (await fetch('/episode.json')).json(), T = await (await fetch('/timing.json')).json();

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#10122a'); scene.fog = new THREE.Fog('#141530', 16, 36);
const camera = new THREE.PerspectiveCamera(35, W / H, .1, 80);
const snow = makeWorld(scene, ep.sign);
const X = { taz: -1.15, moe: 1.15 };
const chars = { taz: makeChar('taz'), moe: makeChar('moe') };
for (const k in chars) { chars[k].root.position.x = X[k]; scene.add(chars[k].root); }

const out = document.getElementById('out'), g = out.getContext('2d');
const small = document.createElement('canvas'); small.width = W / 4; small.height = H / 4; const sg = small.getContext('2d');

function state(who, i, t) {
  // what this character is doing during line i (gesture/mood persist from their last own line)
  let gesture = 'idle', prev = 'idle', mood = 'calm', since = 0;
  for (let j = 0; j <= i; j++) {
    const L = ep.lines[j];
    const d = L.who === who ? { gesture: L.gesture || 'idle', mood: L.mood || 'calm' } : (L.other || { gesture: 'idle', mood: 'calm' });
    prev = gesture; gesture = d.gesture || 'idle'; mood = d.mood || 'calm'; since = T.lines[j].cut;
  }
  return { gesture, prev, mood, k: THREE.MathUtils.smoothstep(t - since, 0, .28) };
}
function frameCamera(L, info, u) {
  const who = L.who, x = X[who], e = u * u * (3 - 2 * u);
  const shot = L.shot || 'medium';
  chars.taz.root.visible = chars.moe.root.visible = true;
  let pos, look;
  if (shot === 'two') { pos = [0, 3.1, 12.6 - .7 * e]; look = [0, 2.75, 0]; }
  else if (shot === 'close') { pos = [x * .62, 3.5, 5.2 - .45 * e]; look = [x, 3.52, 0]; }
  else if (shot === 'push') { pos = [x * .7, 3.55, 6.6 - 1.7 * e]; look = [x, 3.45, 0]; }
  else if (shot === 'low') { pos = [x * .3, 2.0, 6.6 - .4 * e]; look = [x, 3.1, 0]; }
  else { pos = [x * .45, 3.3, 8.0 - .5 * e]; look = [x * .92, 3.0, 0]; }
  if (shot !== 'two') chars[who === 'taz' ? 'moe' : 'taz'].root.visible = shot === 'medium';
  camera.position.set(...pos); camera.position.x += Math.sin(info.t * .9) * .025; camera.position.y += Math.sin(info.t * 1.3) * .015; camera.lookAt(...look);
}
function rr(x, y, w, h, r, fill) { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function words(text, size, y, color) {
  g.font = `700 ${size}px Cap`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width; rr(360 - w / 2 - 18, y - size * .72, w + 36, size * 1.44, 12, 'rgba(12,10,22,.66)');
  g.fillStyle = color; g.fillText(text, 360, y + 2);
}
function wrap(text, size, max) {
  g.font = `700 ${size}px Cap`; const rows = ['']; for (const w of text.split(' ')) { const t = (rows.at(-1) + ' ' + w).trim(); if (g.measureText(t).width > max && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = t; } return rows;
}
function captions(L, info, t) {
  const c = info.chunks.find(c => t >= c.s && t < c.e); if (!c) return;
  g.font = '700 22px Cap'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 8;
  g.fillText(L.who.toUpperCase().split('').join(' '), 360, 118); g.shadowBlur = 0;
  words(c.text, c.text.length > 24 ? 36 : 42, 168, L.who === 'taz' ? '#ffd35a' : '#ffffff');
}
function endCard(t) {
  const a = Math.min(1, (t - T.endStart) / .35); g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(8,32,24,.88)'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#e3bc63'; g.font = '700 58px Cap'; g.fillText('HALAL & WEALTHY', 360, 500);
  g.fillStyle = '#fff'; g.font = '700 36px Cap'; wrap(ep.takeaway, 36, 460).forEach((r, i) => g.fillText(r, 360, 590 + i * 50));
  g.fillStyle = '#ffd35a'; g.font = '700 32px Cap'; g.fillText(ep.next, 360, 740);
  g.fillStyle = '#cfe3d8'; g.font = '700 24px Cap'; g.fillText('@halalandwealthy', 360, 806); g.fillText('not financial advice', 360, 846);
  g.restore();
}
window.duration = T.duration;
window.renderAt = t => {
  let i = 0; while (i < T.lines.length - 1 && t >= T.lines[i + 1].cut) i++;
  const L = ep.lines[i], info = T.lines[i]; const end = i < T.lines.length - 1 ? T.lines[i + 1].cut : T.endStart;
  const talking = t >= info.start && t < info.start + info.dur;
  const amp = talking ? (info.amp[Math.floor((t - info.start) * 30)] || 0) : 0;
  frameCamera(L, { t }, Math.min(1, (t - info.cut) / (end - info.cut)));
  for (const k in chars) {
    const s = state(k, i, t); s.talk = L.who === k ? amp : 0; s.turn = (k === 'taz' ? 1 : -1) * ((L.shot === 'close' || L.shot === 'push') && L.who === k ? .06 : .3);
    chars[k].root.rotation.y = (k === 'taz' ? 1 : -1) * (L.shot === 'close' || L.shot === 'push' ? .06 : .18);
    animate(chars[k], t, s);
  }
  snow(t); renderer.render(scene, camera);
  g.drawImage(renderer.domElement, 0, 0);
  sg.filter = 'brightness(.62) contrast(2.4) blur(3px)'; sg.drawImage(renderer.domElement, 0, 0, W / 4, H / 4);
  g.globalCompositeOperation = 'screen'; g.globalAlpha = .5; g.drawImage(small, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const v = g.createRadialGradient(360, 660, 330, 360, 640, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(6,4,18,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (ep.tag && t < 2.6) words(ep.tag, 26, 1085, '#ffd35a');
  if (t < T.endStart) captions(L, info, t); else endCard(t);
};
window.ready = true;
