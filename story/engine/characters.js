// Taz and Moe. Same rig for every episode: do not change their look between parts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, metalness: 0, ...o });
export function box(w, h, d, m, x = 0, y = 0, z = 0, r = .08) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m);
  mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function textPlane(w, h, px, draw) {
  const t = canvasTex(px, Math.round(px * h / w), draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8 }));
}
const shemaghTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = '#efe9df'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#a3212a'; g.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  g.fillStyle = '#a3212a'; for (let x = 8; x < 128; x += 16) for (let y = 8; y < 128; y += 16) g.fillRect(x - 2, y - 2, 4, 4);
}, [1.2, 1]);

function eye(x, skin, style) {
  const g = new THREE.Group();
  g.add(box(.27, .17, .06, mat('#f7f3ee'), 0, 0, 0, .03));
  const iris = box(.12, .13, .05, mat(style === 'taz' ? '#5a2f14' : '#241810', { roughness: .25 }), 0, -.005, .03, .03);
  iris.add(box(.035, .035, .02, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: .5 }), .025, .025, .03, .008));
  g.add(iris);
  const lid = box(.31, .07, .09, mat(skin), 0, .11, .02, .02); g.add(lid);
  g.position.x = x; g.userData = { iris, lid }; return g;
}
function arm(side, sleeve, skin) {
  const sh = new THREE.Group(); sh.position.set(side * .82, 2.58, 0);
  sh.add(box(.4, .98, .46, sleeve, side * .06, -.4, 0, .15));
  const el = new THREE.Group(); el.position.set(side * .06, -.84, 0); sh.add(el);
  el.add(box(.36, .84, .4, sleeve, 0, -.36, 0, .13));
  const hand = new THREE.Group(); hand.position.y = -.9; el.add(hand);
  hand.add(box(.36, .3, .38, skin, 0, 0, 0, .11));
  for (let i = 0; i < 3; i++) hand.add(box(.37, .03, .02, mat('#7a4a30'), 0, -.07 + i * .07, .19, .005));
  hand.add(box(.12, .18, .14, skin, -side * .18, .03, .12, .05));
  return { sh, el, hand };
}

export function makeChar(kind) {
  const taz = kind === 'taz';
  const skinC = taz ? '#b87a50' : '#9a623f', skin = mat(skinC);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const top = mat(taz ? '#1b1a1f' : '#e86a12', { roughness: taz ? .55 : .85 });
  const pants = mat(taz ? '#141318' : '#2f5fa8');
  const shoes = mat(taz ? '#0d0c10' : '#f1efe9', { roughness: .35 });
  const legs = [-1, 1].map(s => {
    const hip = new THREE.Group(); hip.position.set(s * .31, 2.27, 0); body.add(hip);
    hip.add(box(.52, 2.05, .56, pants, 0, -1.03, 0, .1));
    hip.add(box(.58, .26, .86, shoes, 0, -2.14, .12, .1));
    return hip;
  });
  const upper = new THREE.Group(); upper.position.y = .85; body.add(upper);
  upper.add(box(1.24, 1.42, .72, top, 0, 2.05, 0, .14));
  if (taz) {
    for (const s of [-1, 1]) upper.add(box(.55, .95, .2, top, s * .42, 1.08, .34, .06)); // coat skirt
    const v = new THREE.Shape(); v.moveTo(-.3, .72); v.lineTo(.3, .72); v.lineTo(0, -.18);
    const vm = new THREE.Mesh(new THREE.ShapeGeometry(v), mat('#6d1b2c')); vm.position.set(0, 2, .385); upper.add(vm);
    upper.add(box(.025, .7, .02, mat('#c9c9cf', { metalness: .8, roughness: .3 }), 0, 2.35, .39, .004));
    for (const s of [-1, 1]) { const l = box(.2, .98, .08, mat('#26242c', { roughness: .45 }), s * .28, 2.3, .41, .03); l.rotation.z = -s * .31; upper.add(l); }
    upper.add(box(1.4, .17, .82, mat('#232128', { roughness: .4 }), 0, 1.56, 0, .04));
    upper.add(box(.24, .19, .05, mat('#d6d8de', { metalness: .9, roughness: .25 }), 0, 1.56, .42, .02));
    upper.add(box(.13, .09, .06, mat('#1b1a1f'), 0, 1.56, .43, .01));
  } else {
    upper.add(box(1.38, .2, .8, mat('#c4540a', { roughness: .9 }), 0, 1.42, 0, .06));
    upper.add(box(.92, .4, .06, mat('#d35d0c', { roughness: .9 }), 0, 1.75, .39, .03));
    upper.add(box(1.02, .3, .9, mat('#d35d0c', { roughness: .9 }), 0, 2.76, -.04, .12));
    for (const s of [-1, 1]) upper.add(box(.055, .62, .055, mat('#f4f1ea'), s * .17, 2.42, .43, .02));
    const nyc = textPlane(.86, .34, 256, (g, w, h) => { g.font = `700 ${h * .9}px Cap`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#3a2410'; g.strokeText('NYC', w / 2, h / 2 + 4); g.fillStyle = '#fff'; g.fillText('NYC', w / 2, h / 2 + 4); });
    nyc.position.set(0, 2.16, .442); upper.add(nyc);
  }
  const armL = arm(-1, top, skin), armR = arm(1, top, skin); upper.add(armL.sh, armR.sh);

  const head = new THREE.Group(); head.position.y = 2.78; head.scale.setScalar(.88); upper.add(head);
  head.add(box(1.12, 1.04, .98, skin, 0, .56, 0, .16));
  const eyes = [eye(-.24, skinC, kind), eye(.24, skinC, kind)];
  eyes.forEach(e => { e.position.y = .66; e.position.z = .5; head.add(e); });
  const browM = mat(taz ? '#2a1a10' : '#14100e');
  const brows = [-1, 1].map(s => { const b = box(.32, .065, .06, browM, s * .24, .86, .53, .02); head.add(b); return b; });
  head.add(box(.15, .24, .15, mat(taz ? '#b0724a' : '#8d5636'), 0, .48, .54, .05));
  let mouth, wrap;
  if (taz) {
    const cloth = mat('#ffffff', { map: shemaghTex(), roughness: .95 });
    head.add(box(1.28, .42, 1.14, cloth, 0, 1.07, -.02, .18));          // crown
    head.add(box(.2, .82, 1.04, cloth, -.6, .62, -.08, .08));
    head.add(box(.2, .82, 1.04, cloth, .6, .62, -.08, .08));
    head.add(box(1.26, 1.1, .24, cloth, 0, .5, -.5, .1));               // back drape
    wrap = new THREE.Group(); head.add(wrap);
    wrap.add(box(1.2, .54, 1.08, cloth, 0, .17, .04, .2));              // face wrap under the eyes
    const fold = box(1.16, .1, .06, cloth, 0, .17, .6, .04); fold.rotation.z = .2; wrap.add(fold);
    const fold2 = box(1.1, .08, .06, cloth, 0, .3, .58, .03); fold2.rotation.z = -.07; wrap.add(fold2);
    const tail = box(.24, .62, .2, cloth, .55, -.02, .28, .07); tail.rotation.z = -.1; head.add(tail);
    const agal = mat('#0b0a0d', { roughness: .3 });
    for (const y of [1.18, 1.31]) head.add(box(1.36, .085, 1.22, agal, 0, y, -.02, .04));
  } else {
    const hair = mat('#121010', { roughness: .9 });
    head.add(box(1.2, .34, 1.08, hair, 0, 1.14, -.03, .1));
    head.add(box(1.18, .76, .3, hair, 0, .76, -.42, .1));
    for (const s of [-1, 1]) { head.add(box(.13, .5, .66, hair, s * .57, .84, -.06, .04)); head.add(box(.15, .56, .22, hair, s * .53, .34, .4, .05)); }
    head.add(box(1.14, .3, .24, hair, 0, .12, .42, .08));               // chin beard
    head.add(box(.62, .1, .08, hair, 0, .36, .53, .03));                // moustache
    mouth = new THREE.Group(); mouth.position.set(0, .26, .55);
    mouth.add(box(.4, .1, .05, mat('#4a1518'), 0, 0, 0, .025));
    const teeth = box(.34, .03, .02, mat('#f4efe6'), 0, .032, .03, .008); mouth.add(teeth); head.add(mouth);
  }
  const phone = new THREE.Group();
  phone.add(box(.34, .62, .07, mat('#15151a', { roughness: .25 }), 0, 0, 0, .05));
  phone.add(box(.28, .54, .01, mat('#8fd0ff', { emissive: '#8fd0ff', emissiveIntensity: .8 }), 0, 0, -.042, .004));
  phone.position.set(0, -.18, .2); phone.visible = false; armR.hand.add(phone);
  return { kind, legs, root, body, head, eyes, brows, mouth, wrap, armL, armR, phone };
}

// gestures: [shoulder x, shoulder z (outwards), elbow x] for left and right arm
const G = {
  idle: [[0, .06, -.1], [0, .06, -.1]],
  explain: [[-.35, .2, -1.25], [-.35, .2, -1.25]],
  point: [[0, .06, -.1], [-1.15, .08, -.45]],
  raise: [[0, .06, -.1], [-.3, 2.3, -.5]],
  cheer: [[-.3, 2.3, -.5], [-.3, 2.3, -.5]],
  shrug: [[-.2, .55, -1.5], [-.2, .55, -1.5]],
  phone: [[0, .06, -.1], [-.55, .02, -1.55]],
  facepalm: [[0, .06, -.1], [-1.3, -.38, -2.05]],
  chin: [[0, .06, -.1], [-.7, -.3, -2.1]],
};
export function animate(c, t, s) {
  // s: {gesture, prev, k (blend 0..1), talk (0..1), mood, turn}
  const a = G[s.prev] || G.idle, b = G[s.gesture] || G.idle, k = s.k;
  [[c.armL, -1, 0], [c.armR, 1, 1]].forEach(([arm, side, i]) => {
    const v = [0, 1, 2].map(j => a[i][j] + (b[i][j] - a[i][j]) * k);
    const sway = Math.sin(t * 1.7 + i * 2) * .025 + s.talk * Math.sin(t * 9 + i) * .06;
    arm.sh.rotation.set(v[0] + sway, 0, side * v[1]); arm.el.rotation.x = v[2] + sway;
  });
  c.phone.visible = s.gesture === 'phone';
  c.body.position.y = Math.sin(t * 2.1 + (c.kind === 'taz' ? 0 : 1.4)) * .012;
  const mood = s.mood || 'calm';
  c.head.rotation.set(s.talk * .07 * Math.sin(t * 11) + (mood === 'sheepish' ? .16 : 0), s.turn + Math.sin(t * .8) * .03, mood === 'confused' ? .12 : 0);
  if (c.mouth) c.mouth.scale.set(1 - s.talk * .15, .45 + s.talk * 2.3, 1);
  if (c.wrap) c.wrap.position.y = -s.talk * .035;
  const blink = ((t + (c.kind === 'taz' ? 1.3 : 0)) % 3.4) < .12;
  const lid = { calm: .1, happy: .1, shocked: .15, sheepish: .075, confused: .11, serious: .075 }[mood];
  c.eyes.forEach(e => { e.userData.lid.position.y = blink ? .01 : lid; e.userData.lid.scale.y = blink ? 2.6 : 1; });
  const tilt = { calm: 0, happy: 0, shocked: 0, sheepish: .22, confused: .18, serious: -.18 }[mood];
  c.brows.forEach((br, i) => { const side = i ? 1 : -1; br.rotation.z = -side * tilt; br.position.y = .86 + (mood === 'shocked' ? .09 : mood === 'happy' ? .03 : 0); });
}
