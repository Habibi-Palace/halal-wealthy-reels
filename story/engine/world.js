// Big Apple Auto on a snowy New York night. Fixed set for every episode.
import * as THREE from 'three';
import { box, mat, canvasTex, textPlane } from './characters.js';
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
const glow = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });

function label(w, h, px, bg, lines) {
  return textPlane(w, h, px, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [txt, y, size, col] of lines) { let f = H * size; g.font = `700 ${f}px Cap`; while (g.measureText(txt).width > W * .92) g.font = `700 ${f -= 2}px Cap`; g.fillStyle = col; g.fillText(txt, W / 2, H * y); }
  });
}
function car(color, x, z, ry) {
  const g = new THREE.Group(), paint = mat(color, { roughness: .2, metalness: .35 });
  g.add(box(3.4, .8, 1.6, paint, 0, .72, 0, .3));
  g.add(box(1.9, .7, 1.5, paint, -.15, 1.38, 0, .28));
  g.add(box(1.6, .46, 1.54, mat('#1c2c40', { roughness: .08, metalness: .6 }), -.15, 1.42, 0, .14));
  for (const sx of [-1.15, 1.15]) for (const sz of [-.8, .8]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 20), mat('#111114')); w.rotation.x = Math.PI / 2; w.position.set(sx, .42, sz); g.add(w);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .32, 12), mat('#c9ccd2', { metalness: .8, roughness: .3 })); h.rotation.x = Math.PI / 2; h.position.set(sx, .42, sz); g.add(h);
  }
  for (const sz of [-.5, .5]) g.add(box(.08, .2, .3, glow('#fff3c4', 1.6), 1.72, .8, sz, .03));
  g.position.set(x, 0, z); g.rotation.y = ry; return g;
}
export function makeWorld(scene, sign) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat('#23222f', { roughness: .45, metalness: .1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  for (let i = 0; i < 90; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(.1 + rnd() * .5, 7), mat('#cfd6e8')); p.rotation.x = -Math.PI / 2; p.position.set((rnd() - .5) * 22, .004 + i * .00002, -6 + rnd() * 12); p.receiveShadow = true; scene.add(p); }
  // showroom
  scene.add(box(17, 4.4, .6, mat('#2a2630'), 0, 2.2, -6.2));
  for (let i = -3; i <= 3; i++) {
    scene.add(box(2.1, 2.9, .1, glow('#f3dcc0', .42), i * 2.35, 1.75, -5.86, .03));
    scene.add(box(.1, 2.9, .12, mat('#4a4450'), i * 2.35, 1.75, -5.8, .02));
  }
  scene.add(box(17.2, 1.5, .8, mat('#123d31'), 0, 6.0, -6.05));
  scene.add(box(17, 1.3, .6, mat('#2a2630'), 0, 4.85, -6.2));
  const name = label(8.2, .86, 1024, '#123d31', [['BIG APPLE AUTO', .54, .78, '#f1e3b5']]); name.position.set(0, 6.1, -5.62); scene.add(name);
  // string flags
  const fc = ['#d8343b', '#e9b43a', '#2f66c9', '#c9b8e8'];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 40; i++) {
    const x = -10 + i * .52, y = 5.15 + row * 1.9 - Math.sin((i % 10) / 10 * Math.PI) * .2;
    const s = new THREE.Shape(); s.moveTo(-.17, 0); s.lineTo(.17, 0); s.lineTo(0, -.38);
    const f = new THREE.Mesh(new THREE.ShapeGeometry(s), mat(fc[(i + row) % 4], { side: THREE.DoubleSide })); f.position.set(x, y, -5.3 - row * .1); scene.add(f);
  }
  // skyline
  for (let i = 0; i < 16; i++) {
    const w = 2.2 + rnd() * 2, h = 7 + rnd() * 10;
    const t = canvasTex(64, 160, (g) => { g.fillStyle = ['#191c33', '#221d35', '#152136'][i % 3]; g.fillRect(0, 0, 64, 160); for (let y = 6; y < 156; y += 11) for (let x = 5; x < 60; x += 12) { g.fillStyle = rnd() < .45 ? '#ffd98a' : '#2b3050'; g.fillRect(x, y, 6, 6); } });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1), new THREE.MeshBasicMaterial({ map: t })); b.position.set(-18 + i * 2.4, h / 2, -12 - rnd() * 3); scene.add(b);
  }
  const bill = (x, y, w, h, bg, a, b) => { const p = label(w, h, 512, bg, [[a, .36, .26, '#fff'], [b, .7, .3, '#ffe28a']]); p.material.emissive = new THREE.Color('#ffffff'); p.material.emissiveMap = p.material.map; p.material.emissiveIntensity = .5; p.position.set(x, y, -10); scene.add(p); };
  bill(-4.4, 7.2, 4.2, 2.6, '#6a2f96', 'WINTER', 'IN THE CITY'); bill(3.9, 6.8, 4.6, 2.8, '#b3202c', 'HOLIDAY SALE', 'UP TO 50% OFF');
  // cars, price sign, balloons
  scene.add(car('#b7212c', -4.6, -3.4, .25), car('#2459b8', 4.6, -3.6, -.3), car('#e9e9ee', 8.4, -4.2, -.3));
  const board = new THREE.Group();
  board.add(box(1.9, 1.15, .1, mat('#f0c93c'), 0, 0, 0, .05));
  const face = label(1.76, 1.02, 512, '#f6d857', sign); face.position.z = .056; board.add(face);
  board.add(box(.09, 5.2, .09, mat('#55535c'), 0, -3.1, 0, .03));
  board.position.set(0, 4.7, -2.8); board.scale.setScalar(.82); scene.add(board);
  for (const [x, y, c] of [[-1.3, 2.9, '#e9b43a'], [-1.65, 2.6, '#d8343b'], [6, 3.2, '#2f66c9'], [6.35, 2.9, '#d8343b']]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(.24, 20, 16), mat(c, { roughness: .15 })); b.scale.y = 1.2; b.position.set(x, y, -2.9); b.castShadow = true; scene.add(b);
    scene.add(box(.015, y - .3, .015, mat('#999999'), x, (y - .3) / 2, -2.9, .004));
  }
  // street, lamp posts and side towers (seen in the opening crane shot)
  for (let i = -12; i <= 12; i++) { const m = box(1.1, .02, .16, glow('#d9c98a', .5), i * 2, .012, 8.6, .004); scene.add(m); }
  scene.add(box(52, .14, .35, mat('#8b8fa6'), 0, .05, 7.2, .03));
  for (const x of [-9.5, -5.8, 5.8, 9.5]) { scene.add(box(.12, 5.4, .12, mat('#2b2b33'), x, 2.7, 6.6, .04)); scene.add(box(.5, .22, .5, glow('#ffe0a0', 2.2), x, 5.45, 6.6, .08)); const l = new THREE.PointLight('#ffc870', 9, 9, 1.8); l.position.set(x, 5.1, 6.6); if (Math.abs(x) < 7) scene.add(l); }
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const h = 6 + rnd() * 8, t = canvasTex(64, 128, g => { g.fillStyle = '#1b1c34'; g.fillRect(0, 0, 64, 128); for (let y = 6; y < 124; y += 11) for (let x = 5; x < 60; x += 12) { g.fillStyle = rnd() < .4 ? '#ffd98a' : '#2b3050'; g.fillRect(x, y, 6, 6); } });
    const b = new THREE.Mesh(new THREE.BoxGeometry(3, h, 3), new THREE.MeshBasicMaterial({ map: t })); b.position.set(side * (13.5 + rnd() * 2), h / 2, -9 + i * 4.2); scene.add(b);
  }
  // lights
  scene.add(new THREE.HemisphereLight('#a9b8ff', '#4a2c3a', 1.25));
  const key = new THREE.DirectionalLight('#ffe2c2', 2.3); key.position.set(3.5, 7, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -2 }); key.shadow.bias = -.001; key.shadow.normalBias = .02; scene.add(key);
  const rim = new THREE.DirectionalLight('#ff5fc4', 1.4); rim.position.set(-6, 4, -3); scene.add(rim);
  // falling snow
  const N = 420, base = new Float32Array(N * 3); for (let i = 0; i < N; i++) base.set([(rnd() - .5) * 18, rnd() * 9, -8 + rnd() * 13], i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const dot = canvasTex(32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const snow = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, size: .07, transparent: true, depthWrite: false, opacity: .85 })); scene.add(snow);
  return t => { const p = geo.attributes.position.array; for (let i = 0; i < N; i++) { p[i * 3] = base[i * 3] + Math.sin(t * .7 + i) * .15; p[i * 3 + 1] = ((base[i * 3 + 1] - t * (.45 + (i % 7) * .05)) % 9 + 9) % 9; } geo.attributes.position.needsUpdate = true; };
}
