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
  if (shot === 'two') { pos = [0, 2.9, 14.4 - .9 * e]; look = [0, 3.15, 0]; }
  else if (shot === 'close') { pos = [x * .62, 3.95, 5.6 - .4 * e]; look = [x, 4.12, 0]; }
  else if (shot === 'push') { pos = [x * .7, 3.9, 7.4 - 1.9 * e]; look = [x, 4.05, 0]; }
  else if (shot === 'low') { pos = [x * .3, 1.7, 8.0 - .5 * e]; look = [x, 3.55, 0]; }
  else { pos = [x * .45, 3.0, 9.4 - .6 * e]; look = [x * .92, 3.45, 0]; }
  if (shot !== 'two') chars[who === 'taz' ? 'moe' : 'taz'].root.visible = shot === 'medium';
  camera.position.set(...pos); camera.position.x += Math.sin(info.t * .9) * .025; camera.position.y += Math.sin(info.t * 1.3) * .015; camera.lookAt(...look);
}
const ease = u => u * u * (3 - 2 * u), seg = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
const V = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
function intro(t) {
  const I = T.intro;
  chars.taz.root.visible = chars.moe.root.visible = true;
  let pos, look, fov = 35;
  if (t < 2.6) { const u = seg(t, 0, 2.6); pos = V([-10, 15, 27], [-2.5, 7.5, 20], u); look = V([1, 7, -10], [0, 4.6, -5], u); fov = 40; }
  else if (t < 4.3) { const u = seg(t, 2.6, 4.3); pos = V([-5.2, .55, 11.2], [-2.6, .7, 9.6], u); look = V([0, 2.0, 0], [0, 2.3, 0], u); fov = 38; }
  else { const u = seg(t, 4.3, I); pos = V([3.2, 1.5, 9.5], [0, 2.8, 13.4], u); look = V([0, 3.6, 0], [0, 3.15, 0], u); }
  camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(...pos); camera.lookAt(...look);
  // both walk up into frame, then stand
  const w = 1 - seg(t, 2.2, 4.6);
  for (const k in chars) {
    const c = chars[k], side = k === 'taz' ? -1 : 1;
    animate(c, t, { gesture: 'idle', prev: 'idle', mood: 'calm', k: 1, talk: 0, turn: -side * .2 });
    c.root.position.z = w * 3.2; c.root.rotation.y = -side * .12;
    const step = Math.sin(t * 6.5 + (side > 0 ? Math.PI : 0)) * (w > .02 ? .34 : 0);
    c.armL.sh.rotation.x = step; c.armR.sh.rotation.x = -step; c.body.position.y = Math.abs(Math.sin(t * 6.5)) * (w > .02 ? .08 : 0);
    c.legs.forEach((l, i) => l.rotation.x = (i ? 1 : -1) * step);
  }
}
function introOverlay(t) {
  const I = T.intro, bar = 120 * (1 - seg(t, I - .45, I));
  g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
  const txt = (s, y, size, color, a, spread = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `700 ${size}px Cap`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = spread + 'px'; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 22; g.fillStyle = color; g.fillText(s, 360 + spread / 2, y); g.restore(); };
  const out = 1 - seg(t, 2.2, 2.6);
  txt('HALAL & WEALTHY', 250, 30, '#e3bc63', seg(t, .4, 1.1) * out, 10 - 4 * seg(t, .4, 2.6));
  txt('PRESENTS', 296, 18, '#ffffff', seg(t, .8, 1.5) * out, 8);
  const a = seg(t, 4.4, 4.9) * (1 - seg(t, I - .35, I)), z = 1 + .06 * seg(t, 4.4, I);
  if (a > 0) { const sh = g.createLinearGradient(0, 760, 0, H); sh.addColorStop(0, 'rgba(6,4,18,0)'); sh.addColorStop(.3, `rgba(6,4,18,${.78 * a})`); sh.addColorStop(1, `rgba(6,4,18,${.85 * a})`); g.fillStyle = sh; g.fillRect(0, 760, W, H - 760 - bar); }
  g.save(); g.translate(360, 990); g.scale(z, z); g.translate(-360, -990);
  txt(ep.season, 890, 24, '#ffffff', a, 8); txt(ep.titleTop, 956, 64, '#ffffff', a, 2); txt(ep.titleBottom, 1038, 82, '#ffd35a', a, 2); txt(ep.part, 1112, 24, '#ffffff', a, 8);
  g.restore();
  const fade = Math.max(1 - seg(t, 0, .7), t > 2.45 && t < 2.75 ? 1 - Math.abs(t - 2.6) / .15 : 0);
  if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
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
  if (t < T.intro) { intro(t); draw(t); introOverlay(t); return; }
  camera.fov = 35; camera.updateProjectionMatrix();
  for (const k in chars) { chars[k].root.position.z = 0; chars[k].legs.forEach(l => l.rotation.x = 0); }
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
  draw(t);
  if (t < T.endStart) captions(L, info, t); else endCard(t);
};
function draw(t) {
  snow(t); renderer.render(scene, camera);
  g.drawImage(renderer.domElement, 0, 0);
  sg.filter = 'brightness(.62) contrast(2.4) blur(3px)'; sg.drawImage(renderer.domElement, 0, 0, W / 4, H / 4);
  g.globalCompositeOperation = 'screen'; g.globalAlpha = .5; g.drawImage(small, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const v = g.createRadialGradient(360, 660, 330, 360, 640, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(6,4,18,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
window.ready = true;
