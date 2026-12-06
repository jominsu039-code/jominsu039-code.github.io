import * as THREE from 'three';

const G = {};
const M = {};
const geo = (k, f) => (G[k] || (G[k] = f()));
const boxG = (w, h, d) => geo(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
const cylG = (rt, rb, h, s = 8) => geo(`c${rt}_${rb}_${h}_${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const sphG = (r, s = 10) => geo(`s${r}_${s}`, () => new THREE.SphereGeometry(r, s, Math.max(6, s - 2)));
const icoG = (r, d = 0) => geo(`i${r}_${d}`, () => new THREE.IcosahedronGeometry(r, d));
const coneG = (r, h, s = 8) => geo(`k${r}_${h}_${s}`, () => new THREE.ConeGeometry(r, h, s));
const planeG = (w, h) => geo(`p${w}_${h}`, () => new THREE.PlaneGeometry(w, h));
const capsuleG = (r, l, s = 6) => geo(`q${r}_${l}_${s}`, () => new THREE.CapsuleGeometry(r, l, 3, s));

function mat(color, o = {}) {
  const key = `${color}_${o.e || 0}_${o.ei || 0}_${o.op || 1}_${o.metal || 0}_${o.rough || 0.62}_${o.side || 0}`;
  if (M[key]) return M[key];
  const m = new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0.18, flatShading: true,
    emissive: o.e || 0x000000, emissiveIntensity: o.ei || 0,
    transparent: (o.op ?? 1) < 1, opacity: o.op ?? 1, side: o.side === 2 ? THREE.DoubleSide : THREE.FrontSide,
  });
  M[key] = m; return m;
}
const basic = (color, op = 1) => {
  const key = `b_${color}_${op}`;
  if (M[key]) return M[key];
  const m = new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op, toneMapped: false });
  M[key] = m; return m;
};

function mesh(g, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(g, material);
  m.position.set(x, y, z);
  return m;
}
function pivot(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function addGlow(parent, color, size, x, y, z, op = 0.75) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size);
  s.position.set(x, y, z);
  parent.add(s);
  return s;
}
let _glowTex = null;
function glowTex() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(.35, 'rgba(255,255,255,.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  _glowTex.colorSpace = THREE.SRGBColorSpace;
  return _glowTex;
}

function limb(parent, w, h, d, color, material) {
  const p = new THREE.Group();
  const m = mesh(boxG(w, h, d), material || mat(color), 0, -h / 2, 0);
  p.add(m);
  parent.add(p);
  return p;
}

// ── 플레이어 ───────────────────────────────────────────────
export function buildPilgrim() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const cloth = mat(0x242238, { rough: .86 });
  const cloth2 = mat(0x191725, { rough: .9 });
  const leather = mat(0x3a2e22, { rough: .7, metal: .15 });
  const goldM = mat(0xa8823e, { metal: .9, rough: .32, e: 0x4a3008, ei: .18 });

  // 다리
  const hipL = pivot(body, -0.13, 0.82, 0);
  const legL = limb(hipL, 0.15, 0.44, 0.16, 0x242238, cloth);
  const shinL = limb(legL, 0.13, 0.4, 0.15, 0x1c1a28, cloth2);
  shinL.position.set(0, -0.44, 0);
  shinL.add(mesh(boxG(0.16, 0.1, 0.26), leather, 0, -0.42, 0.04));
  const hipR = pivot(body, 0.13, 0.82, 0);
  const legR = limb(hipR, 0.15, 0.44, 0.16, 0x242238, cloth);
  const shinR = limb(legR, 0.13, 0.4, 0.15, 0x1c1a28, cloth2);
  shinR.position.set(0, -0.44, 0);
  shinR.add(mesh(boxG(0.16, 0.1, 0.26), leather, 0, -0.42, 0.04));

  // 몸통
  const torso = mesh(boxG(0.46, 0.56, 0.28), mat(0x33304a, { metal: .3, rough: .55 }), 0, 1.2, 0);
  body.add(torso);
  const belt = mesh(boxG(0.5, 0.08, 0.3), leather, 0, 0.93, 0);
  body.add(belt);
  const buckle = mesh(boxG(0.1, 0.1, 0.04), goldM, 0, 0.93, 0.17);
  body.add(buckle);
  const sigil = mesh(icoG(0.07, 0), basic(0xf2d9a4), 0, 1.32, 0.16);
  body.add(sigil);
  addGlow(body, 0xffd98a, 0.55, 0, 1.32, 0.18, 0.45);

  // 코트 자락
  const coat = [];
  [[-0.16, 0.06], [0.16, 0.06], [0, -0.14]].forEach(([x, z], i) => {
    const p = pivot(body, x, 0.94, z);
    const m = mesh(boxG(0.2, 0.62, 0.04), cloth2, 0, -0.3, 0);
    m.rotation.x = i === 2 ? -0.18 : 0;
    p.add(m);
    const hem = mesh(boxG(0.21, 0.03, 0.045), goldM, 0, -0.61, 0);
    p.add(hem);
    p.rotation.z = i === 0 ? 0.1 : i === 1 ? -0.1 : 0;
    coat.push(p);
  });

  // 어깨
  const shL = pivot(body, -0.28, 1.42, 0);
  shL.add(mesh(boxG(0.2, 0.13, 0.26), mat(0x3c3856, { metal: .45, rough: .45 }), 0, 0.02, 0));
  shL.add(mesh(boxG(0.22, 0.03, 0.28), goldM, 0, -0.05, 0));
  const armL = limb(shL, 0.105, 0.4, 0.11, 0x242238, cloth);
  armL.position.set(-0.01, -0.05, 0);
  const foreL = limb(armL, 0.095, 0.36, 0.1, 0x1c1a28, cloth2);
  foreL.position.set(0, -0.4, 0);
  foreL.add(mesh(boxG(0.11, 0.12, 0.11), leather, 0, -0.38, 0));

  const shR = pivot(body, 0.28, 1.42, 0);
  shR.add(mesh(boxG(0.2, 0.13, 0.26), mat(0x3c3856, { metal: .45, rough: .45 }), 0, 0.02, 0));
  shR.add(mesh(boxG(0.22, 0.03, 0.28), goldM, 0, -0.05, 0));
  const armR = limb(shR, 0.105, 0.4, 0.11, 0x242238, cloth);
  const foreR = limb(armR, 0.095, 0.36, 0.1, 0x1c1a28, cloth2);
  foreR.position.set(0, -0.4, 0);
  const hand = pivot(foreR, 0, -0.38, 0);
  hand.add(mesh(boxG(0.11, 0.12, 0.11), leather, 0, 0, 0));

  // 목 + 머리
  body.add(mesh(cylG(0.07, 0.08, 0.12, 6), mat(0x1c1a28), 0, 1.52, 0));
  const head = new THREE.Group(); head.position.set(0, 1.7, 0.01); body.add(head);
  head.add(mesh(sphG(0.17, 10), mat(0x14121c), 0, 0, 0));
  const face = mesh(boxG(0.19, 0.21, 0.04), mat(0x9a907c, { rough: .6 }), 0, -0.01, 0.15);
  head.add(face);
  const eyeMat = basic(0xffd98a);
  head.add(mesh(boxG(0.045, 0.016, 0.02), eyeMat, -0.05, 0.03, 0.175));
  head.add(mesh(boxG(0.045, 0.016, 0.02), eyeMat, 0.05, 0.03, 0.175));
  // 두건
  const hood = mesh(coneG(0.26, 0.42, 8), cloth, 0, 0.14, -0.05);
  hood.rotation.x = -0.18;
  head.add(hood);
  const hoodRim = mesh(cylG(0.255, 0.24, 0.03, 8), leather, 0, 0.02, -0.02);
  head.add(hoodRim);

  // 목도리 자락
  const scarf = pivot(body, 0.02, 1.45, -0.12);
  scarf.add(mesh(boxG(0.16, 0.05, 0.16), mat(0x6a2a2a, { rough: .9 }), 0, 0, 0));
  const tail1 = mesh(boxG(0.09, 0.55, 0.02), mat(0x6a2a2a, { rough: .9, side: 2 }), 0.06, -0.28, -0.03);
  tail1.rotation.z = 0.06; scarf.add(tail1);
  const tail2 = mesh(boxG(0.07, 0.4, 0.02), mat(0x5a2424, { rough: .9, side: 2 }), -0.05, -0.2, -0.02);
  tail2.rotation.z = -0.08; scarf.add(tail2);

  // 검
  const sword = new THREE.Group();
  hand.add(sword);
  const bladeMat = mat(0xc8d0e4, { metal: .95, rough: .3, e: 0x6a86c0, ei: .3 });
  const blade = mesh(boxG(0.045, 0.92, 0.1), bladeMat, 0, -0.44, 0.03);
  sword.add(blade);
  const edge = mesh(boxG(0.012, 0.9, 0.105), basic(0xa8c4ff), 0, -0.44, 0.03);
  sword.add(edge);
  sword.add(mesh(boxG(0.24, 0.045, 0.09), goldM, 0, 0.05, 0.03));
  sword.add(mesh(boxG(0.045, 0.18, 0.045), leather, 0, 0.15, 0.03));
  sword.rotation.x = 0.55; sword.rotation.z = -0.15;

  const aura = addGlow(root, 0xffd28a, 1.9, 0, 1.1, 0, 0.1);
  const mark = new THREE.Group();
  mark.position.set(0, 2.45, 0);
  const mGeo = new THREE.OctahedronGeometry(0.075, 0);
  const mMesh = new THREE.Mesh(mGeo, basic(0xf4dfae));
  mark.add(mMesh);
  addGlow(mark, 0xffd98a, 0.45, 0, 0, 0, .3);
  root.add(mark);

  return {
    group: root, height: 1.9, headY: 1.7,
    update(dt, time, s) {
      const mv = s.moving || 0;
      const atk = s.atk || 0;
      const cast = s.cast || 0;
      const hurt = s.hurt || 0;
      const walk = Math.sin(time * 11) * mv;
      hipL.rotation.x = walk * 0.72;
      hipR.rotation.x = -walk * 0.72;
      shL.rotation.x = -walk * 0.5;
      shR.rotation.x = walk * 0.42;
      shR.rotation.z = -0.06;
      shL.rotation.z = 0.06;
      body.position.y = Math.abs(Math.sin(time * 11)) * 0.03 * mv;
      body.rotation.x = mv * 0.05 + hurt * 0.16;
      body.rotation.z = -hurt * 0.1;
      if (atk > 0) {
        const a = 1 - atk;
        const swing = Math.sin(a * Math.PI);
        shR.rotation.x = -1.8 * swing;
        shR.rotation.z = -0.45 + 0.9 * swing;
        foreR.rotation.x = 0.45 * swing;
        body.rotation.y = 0.45 * swing;
      } else body.rotation.y = 0;
      if (cast > 0) {
        shL.rotation.x = -1.2; shL.rotation.z = 0.4; foreL.rotation.x = 0.7;
      } else { shL.rotation.x = -walk * 0.5; foreL.rotation.x = 0; }
      scarf.rotation.x = -0.1 - mv * 0.35 - Math.sin(time * 5) * 0.05;
      tail1.rotation.x = Math.sin(time * 6) * 0.08;
      tail2.rotation.x = Math.sin(time * 5 + 1) * 0.1;
      coat.forEach((c, i) => { c.rotation.x = -mv * 0.28 - Math.sin(time * 5 + i) * 0.05; });
      aura.material.opacity = 0.03 + Math.sin(time * 2.2) * 0.012 + (s.ult ? 0.1 : 0);
      mark.position.y = 2.45 + Math.sin(time * 2.4) * 0.08;
      mark.rotation.y = time * 1.4;
    },
  };
}

// ── 일반 적 ────────────────────────────────────────────────
const WEAPONS = {
  spear: (color) => { const g = new THREE.Group(); g.add(mesh(cylG(0.025, 0.025, 1.7, 5), mat(0x6b5636), 0, 0.6, 0)); g.add(mesh(coneG(0.07, 0.24, 5), mat(0xa8a8b0, { metal: .9 }), 0, 1.5, 0)); return g; },
  club: (color) => { const g = new THREE.Group(); g.add(mesh(cylG(0.05, 0.08, 0.9, 6), mat(0x5a4632), 0, 0.35, 0)); g.add(mesh(icoG(0.17, 0), mat(0x6a5a48), 0, 0.85, 0)); return g; },
  blade: (color) => { const g = new THREE.Group(); g.add(mesh(boxG(0.06, 0.9, 0.05), mat(0xb8bcc8, { metal: .9 }), 0, 0.45, 0)); return g; },
};

export function buildHumanoid(def, opt = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const scale = def.scale || 1;
  body.scale.setScalar(scale * (opt.bulk || 1));
  const col = def.color || 0x666666;
  const eyeCol = def.eye || 0xffaa66;

  const torso = mesh(boxG(0.52, 0.62, 0.3), mat(col, { metal: opt.metal ?? .25, rough: .6 }), 0, 1.24, 0);
  body.add(torso);
  const belt = mesh(boxG(0.56, 0.09, 0.33), mat(0x221f1c, { metal: .3 }), 0, 0.95, 0);
  body.add(belt);
  // 아래 자락
  const skirtMat = mat(new THREE.Color(col).multiplyScalar(0.72).getHex(), { rough: .88 });
  body.add(mesh(cylG(0.3, 0.42, 0.52, 8), skirtMat, 0, 0.63, 0));
  const headShape = opt.head || 'round';
  const head = new THREE.Group(); head.position.set(0, 1.72, 0.02); body.add(head);
  if (headShape === 'round') head.add(mesh(sphG(0.2, 8), mat(col, { rough: .7 }), 0, 0, 0));
  else if (headShape === 'horned') {
    head.add(mesh(boxG(0.3, 0.3, 0.32), mat(col, { rough: .7 }), 0, 0, 0));
    head.add(mesh(coneG(0.06, 0.26, 5), mat(0xd8cba8, { metal: .6 }), -0.14, 0.18, 0));
    head.add(mesh(coneG(0.06, 0.26, 5), mat(0xd8cba8, { metal: .6 }), 0.14, 0.18, 0));
  } else if (headShape === 'skull') {
    head.add(mesh(boxG(0.26, 0.28, 0.3), mat(0xcfc3a4, { rough: .8 }), 0, 0, 0));
    head.add(mesh(boxG(0.18, 0.08, 0.06), mat(0x2a241c), 0, -0.09, 0.16));
  } else if (headShape === 'beast') {
    head.add(mesh(boxG(0.28, 0.26, 0.4), mat(col), 0, 0, 0));
  } else if (headShape === 'hood') {
    head.add(mesh(coneG(0.24, 0.4, 8), mat(new THREE.Color(col).multiplyScalar(0.6).getHex(), { rough: .9 }), 0, 0.06, -0.02));
    head.add(mesh(sphG(0.15, 8), mat(0x0c0b10), 0, 0, 0.05));
  } else if (headShape === 'helm') {
    head.add(mesh(sphG(0.19, 8), mat(col, { metal: .6, rough: .35 }), 0, 0, 0));
    head.add(mesh(boxG(0.26, 0.06, 0.26), mat(0xb09a6a, { metal: .7 }), 0, 0.14, 0));
    head.add(mesh(coneG(0.05, 0.2, 4), mat(0xb09a6a, { metal: .7 }), 0, 0.26, 0));
  } else if (headShape === 'oni') {
    head.add(mesh(boxG(0.3, 0.28, 0.3), mat(col, { rough: .55 }), 0, 0, 0));
    head.add(mesh(coneG(0.055, 0.26, 5), mat(0xd8cba8, { metal: .4 }), -0.13, 0.2, 0));
    head.add(mesh(coneG(0.055, 0.26, 5), mat(0xd8cba8, { metal: .4 }), 0.13, 0.2, 0));
    head.add(mesh(boxG(0.16, 0.05, 0.02), mat(0xf0e0d0), 0, -0.1, 0.16));
  }
  const eyeMat = basic(eyeCol);
  head.add(mesh(boxG(0.055, 0.028, 0.02), eyeMat, -0.075, 0.02, 0.19));
  head.add(mesh(boxG(0.055, 0.028, 0.02), eyeMat, 0.075, 0.02, 0.19));
  addGlow(head, eyeCol, 0.34, 0, 0.02, 0.2, .5);

  const shL = pivot(body, -0.33, 1.46, 0);
  shL.add(mesh(boxG(0.22, 0.16, 0.28), mat(col, { metal: .35 }), 0, 0, 0));
  const armL = limb(shL, 0.13, 0.46, 0.13, col);
  const foreL = limb(armL, 0.12, 0.4, 0.12, col);
  foreL.position.set(0, -0.44, 0);
  const shR = pivot(body, 0.33, 1.46, 0);
  shR.add(mesh(boxG(0.22, 0.16, 0.28), mat(col, { metal: .35 }), 0, 0, 0));
  const armR = limb(shR, 0.13, 0.46, 0.13, col);
  const foreR = limb(armR, 0.12, 0.4, 0.12, col);
  foreR.position.set(0, -0.44, 0);
  if (opt.weapon && WEAPONS[opt.weapon]) {
    const w = WEAPONS[opt.weapon](col);
    w.position.set(0, -0.4, 0.05);
    w.rotation.x = opt.weapon === 'spear' ? 0.05 : 0.3;
    foreR.add(w);
  }
  const hipL = pivot(body, -0.15, 0.9, 0);
  const legL = limb(hipL, 0.16, 0.46, 0.17, col);
  const shinL = limb(legL, 0.14, 0.44, 0.15, col);
  shinL.position.set(0, -0.44, 0);
  const hipR = pivot(body, 0.15, 0.9, 0);
  const legR = limb(hipR, 0.16, 0.46, 0.17, col);
  const shinR = limb(legR, 0.14, 0.44, 0.15, col);
  shinR.position.set(0, -0.44, 0);

  if (opt.aura) addGlow(root, opt.aura, 1.8, 0, 1.0, 0, .22);

  return {
    group: root, height: 1.9 * scale, headY: 1.7 * scale,
    update(dt, time, s) {
      const mv = s.moving || 0;
      const walk = Math.sin(time * 9 + (s.seed || 0)) * mv;
      hipL.rotation.x = walk * .6; hipR.rotation.x = -walk * .6;
      shL.rotation.x = -walk * .4; shR.rotation.x = walk * .3;
      body.position.y = Math.abs(Math.sin(time * 9 + (s.seed || 0))) * .04 * mv;
      const atk = s.atk || 0;
      if (atk > 0) {
        const sw = Math.sin((1 - atk) * Math.PI);
        shR.rotation.x = -1.5 * sw; shR.rotation.z = -0.3 + 0.6 * sw;
      } else { shR.rotation.z = -0.05; }
      const hurt = s.hurt || 0;
      body.rotation.x = hurt * 0.22 + mv * .05;
      head.rotation.z = Math.sin(time * 1.7 + (s.seed || 0)) * .05;
    },
  };
}

export function buildBeast(def) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const col = def.color || 0x555555, eyeCol = def.eye || 0xff8844;
  const sc = def.scale || 1;
  body.scale.setScalar(sc);
  const torso = mesh(capsuleG(0.28, 0.7, 6), mat(col), 0, 0.78, 0);
  torso.rotation.z = Math.PI / 2;
  body.add(torso);
  const neck = mesh(cylG(0.16, 0.2, 0.36, 6), mat(col), 0, 0.92, 0.46);
  neck.rotation.x = -0.5; body.add(neck);
  const head = new THREE.Group(); head.position.set(0, 1.05, 0.64); body.add(head);
  head.add(mesh(boxG(0.3, 0.26, 0.42), mat(col), 0, 0, 0.06));
  head.add(mesh(boxG(0.12, 0.08, 0.16), mat(0x1a1512), 0, -0.06, 0.28));
  head.add(mesh(coneG(0.06, 0.16, 4), mat(col), -0.12, 0.18, 0));
  head.add(mesh(coneG(0.06, 0.16, 4), mat(col), 0.12, 0.18, 0));
  const eyeMat = basic(eyeCol);
  head.add(mesh(boxG(0.06, 0.03, 0.02), eyeMat, -0.08, 0.06, 0.27));
  head.add(mesh(boxG(0.06, 0.03, 0.02), eyeMat, 0.08, 0.06, 0.27));
  addGlow(head, eyeCol, 0.4, 0, 0.05, 0.28, .5);
  const legs = [];
  [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.3], [0.2, -0.3]].forEach(([x, z], i) => {
    const p = pivot(body, x, 0.68, z);
    p.add(mesh(boxG(0.13, 0.66, 0.14), mat(col), 0, -0.33, 0));
    legs.push(p);
  });
  const tail = pivot(body, 0, 0.88, -0.5);
  tail.add(mesh(cylG(0.04, 0.1, 0.6, 5), mat(col), 0, 0, -0.3));
  tail.rotation.x = 0.7;

  return {
    group: root, height: 1.3 * sc, headY: 1.05 * sc,
    update(dt, time, s) {
      const mv = s.moving || 0;
      const ph = time * 12 + (s.seed || 0);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.7 * mv; });
      body.position.y = Math.abs(Math.sin(ph)) * 0.05 * mv;
      const atk = s.atk || 0;
      if (atk > 0) { const sw = Math.sin((1 - atk) * Math.PI); body.rotation.x = -0.25 * sw; head.rotation.x = 0.3 * sw; }
      else { body.rotation.x = 0; head.rotation.x = 0; }
      tail.rotation.y = Math.sin(time * 4) * 0.3;
      head.rotation.y = Math.sin(time * 2.4 + (s.seed || 0)) * 0.12;
    },
  };
}

export function buildFlyer(def) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const col = def.color || 0x555555, eyeCol = def.eye || 0xffaa66;
  const sc = def.scale || 1;
  body.scale.setScalar(sc);
  body.add(mesh(boxG(0.4, 0.62, 0.28), mat(col), 0, 1.3, 0));
  const head = new THREE.Group(); head.position.set(0, 1.72, 0.02); body.add(head);
  head.add(mesh(sphG(0.18, 8), mat(col), 0, 0, 0));
  const eyeMat = basic(eyeCol);
  head.add(mesh(boxG(0.05, 0.025, 0.02), eyeMat, -0.07, 0.03, 0.17));
  head.add(mesh(boxG(0.05, 0.025, 0.02), eyeMat, 0.07, 0.03, 0.17));
  addGlow(head, eyeCol, 0.32, 0, 0.03, 0.18, .5);
  const wings = [];
  [-1, 1].forEach((sgn) => {
    const w = pivot(body, sgn * 0.2, 1.46, -0.05);
    const feather = mesh(planeG(1.15, 0.55), mat(col, { side: 2, op: .92, rough: .8 }), sgn * 0.58, 0, 0);
    feather.rotation.y = sgn * 0.15;
    w.add(feather);
    wings.push({ g: w, sgn });
  });
  const legs = pivot(body, 0, 1.0, 0);
  legs.add(mesh(boxG(0.08, 0.42, 0.08), mat(col), -0.11, -0.2, 0));
  legs.add(mesh(boxG(0.08, 0.42, 0.08), mat(col), 0.11, -0.2, 0));

  return {
    group: root, height: 2.0 * sc, headY: 1.7 * sc, flying: true,
    update(dt, time, s) {
      body.position.y = Math.sin(time * 2.6 + (s.seed || 0)) * 0.16;
      wings.forEach(({ g, sgn }) => {
        const flap = Math.sin(time * 8 + (s.seed || 0));
        g.rotation.z = sgn * (0.3 + flap * 0.45);
      });
      const mv = s.moving || 0;
      body.rotation.z = -mv * 0.12;
      const atk = s.atk || 0;
      head.rotation.x = atk > 0 ? Math.sin((1 - atk) * Math.PI) * 0.4 : 0;
    },
  };
}

export function buildBrute(def) {
  const r = buildHumanoid(def, { bulk: 1.35, head: 'horned', weapon: 'club', metal: .45 });
  const root = r.group;
  const shoulder = pivot(root, 0, 1.4, 0);
  shoulder.add(mesh(boxG(1.0, 0.18, 0.42), mat(0x2a241e, { metal: .5 }), 0, 0, 0));
  return r;
}

export function buildSerpentSmall(def) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const col = def.color || 0x335544, eyeCol = def.eye || 0xffee66;
  const sc = (def.scale || 1) * 1.6;
  body.scale.setScalar(sc);
  const segs = [];
  let parent = body;
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    g.position.set(0, 0.18 + i * 0.01, i * 0.28);
    const m = mesh(sphG(0.17 - i * 0.012, 8), mat(col), 0, 0, 0);
    m.scale.set(1.1, 0.85, 1.2);
    g.add(m);
    if (i === 0) {
      const head = new THREE.Group(); head.position.set(0, 0.02, 0.16); g.add(head);
      head.add(mesh(boxG(0.22, 0.16, 0.3), mat(col), 0, 0, 0));
      head.add(mesh(boxG(0.18, 0.05, 0.2), mat(0x120e0c), 0, -0.06, 0.1));
      head.add(mesh(boxG(0.05, 0.025, 0.02), basic(eyeCol), -0.08, 0.05, 0.16));
      head.add(mesh(boxG(0.05, 0.025, 0.02), basic(eyeCol), 0.08, 0.05, 0.16));
      addGlow(head, eyeCol, 0.28, 0, 0.05, 0.18, .45);
    }
    parent.add(g); parent = g;
    segs.push(g);
  }
  return {
    group: root, height: 0.8 * sc, headY: 0.6 * sc,
    update(dt, time, s) {
      segs.forEach((g, i) => {
        g.rotation.y = Math.sin(time * 5 - i * 0.7 + (s.seed || 0)) * 0.22;
        g.rotation.x = Math.sin(time * 3 - i * 0.5) * 0.06;
      });
      body.position.y = Math.sin(time * 5 + (s.seed || 0)) * 0.05;
      const atk = s.atk || 0;
      if (atk > 0) body.rotation.x = -Math.sin((1 - atk) * Math.PI) * 0.3;
    },
  };
}

// ── 보스 ──────────────────────────────────────────────────
export function buildHades(def) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.scale.setScalar(1.34);
  const col = def.color, eyeCol = def.eye;
  const robe = mesh(cylG(0.32, 0.82, 2.1, 12), mat(0x1c1a2a, { rough: .9 }), 0, 1.05, 0);
  body.add(robe);
  const trim = mesh(cylG(0.36, 0.4, 0.12, 12), mat(0x6a5a2a, { e: 0x7a5a12, ei: .7, metal: .8 }), 0, 1.94, 0);
  body.add(trim);
  const chest = mesh(boxG(0.72, 0.62, 0.4), mat(col, { metal: .45, rough: .45 }), 0, 2.0, 0);
  body.add(chest);
  const head = new THREE.Group(); head.position.set(0, 2.56, 0.02); body.add(head);
  head.add(mesh(sphG(0.26, 9), mat(0x0b0a10), 0, 0, 0));
  const crown = mesh(cylG(0.24, 0.18, 0.16, 7), mat(0x8a6a2a, { metal: .85, e: 0x5a3a08, ei: .6 }), 0, 0.24, 0);
  head.add(crown);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const h = mesh(coneG(0.04, 0.3, 4), mat(0x8a6a2a, { metal: .8 }), Math.cos(a) * 0.2, 0.36, Math.sin(a) * 0.2);
    head.add(h);
  }
  const eyeMat = basic(eyeCol);
  head.add(mesh(boxG(0.06, 0.03, 0.02), eyeMat, -0.09, 0.03, 0.24));
  head.add(mesh(boxG(0.06, 0.03, 0.02), eyeMat, 0.09, 0.03, 0.24));
  addGlow(head, eyeCol, 0.5, 0, 0.03, 0.26, .55);

  const shL = pivot(body, -0.48, 2.2, 0), shR = pivot(body, 0.48, 2.2, 0);
  [[shL, -1], [shR, 1]].forEach(([sh]) => {
    const arm = limb(sh, 0.16, 0.62, 0.16, 0x1a1824);
    const fore = limb(arm, 0.14, 0.56, 0.14, 0x171520);
    fore.position.set(0, -0.6, 0);
  });
  // 비던트
  const bident = new THREE.Group();
  bident.add(mesh(cylG(0.035, 0.045, 2.6, 6), mat(0x3a2e1a, { metal: .8 }), 0, 0, 0));
  bident.add(mesh(boxG(0.34, 0.07, 0.07), mat(0x8a6a2a, { metal: .9, e: 0x4a2a06, ei: .6 }), 0, 1.24, 0));
  bident.add(mesh(coneG(0.05, 0.5, 5), mat(0xc8c4b8, { metal: .9 }), -0.14, 1.48, 0));
  bident.add(mesh(coneG(0.05, 0.5, 5), mat(0xc8c4b8, { metal: .9 }), 0.14, 1.48, 0));
  bident.position.set(0.6, 1.5, 0.1);
  bident.rotation.z = 0.15;
  body.add(bident);

  const souls = [];
  for (let i = 0; i < 3; i++) {
    const s = addGlow(body, 0x8fb4ff, 0.9, Math.cos(i * 2.1) * 1.1, 1.4 + i * 0.35, Math.sin(i * 2.1) * 1.1, .5);
    souls.push(s);
  }
  const aura = addGlow(root, 0x5a6ac8, 5.5, 0, 1.8, 0, .18);

  return {
    group: root, height: 4.6, headY: 3.6, boss: true,
    update(dt, time, s) {
      body.position.y = Math.sin(time * 1.2) * 0.08;
      body.rotation.y = Math.sin(time * 0.7) * 0.08;
      souls.forEach((g, i) => {
        const a = time * 0.8 + i * 2.1;
        g.position.set(Math.cos(a) * 1.2, 1.4 + i * 0.35 + Math.sin(time * 1.6 + i) * 0.15, Math.sin(a) * 1.2);
      });
      const atk = s.atk || 0;
      if (atk > 0) {
        const sw = Math.sin((1 - atk) * Math.PI);
        bident.rotation.z = 0.15 - sw * 1.4;
        bident.position.y = 1.5 + sw * 0.5;
      } else { bident.rotation.z = 0.15; bident.position.y = 1.5; }
      aura.material.opacity = .12 + Math.sin(time * 1.3) * .04 + (s.phase === 2 ? .14 : 0);
    },
  };
}

export function buildAnubis(def) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.scale.setScalar(1.5);
  const col = def.color, eyeCol = def.eye;
  const torso = mesh(boxG(0.62, 0.85, 0.36), mat(0x3a3026, { metal: .5, rough: .5 }), 0, 1.95, 0);
  body.add(torso);
  const collar = mesh(cylG(0.4, 0.52, 0.14, 10), mat(0xc8a04a, { metal: .9, e: 0x6a4a08, ei: .6 }), 0, 2.42, 0);
  body.add(collar);
  const kilt = mesh(cylG(0.34, 0.6, 0.9, 10), mat(0xd8cfb4, { rough: .8 }), 0, 1.4, 0);
  body.add(kilt);
  const head = new THREE.Group(); head.position.set(0, 2.78, 0.02); body.add(head);
  head.add(mesh(boxG(0.3, 0.34, 0.3), mat(col, { rough: .5 }), 0, 0, 0));
  const snout = mesh(boxG(0.2, 0.16, 0.42), mat(col, { rough: .5 }), 0, -0.06, 0.28);
  head.add(snout);
  const earMat = mat(col, { rough: .6 });
  const earL = mesh(coneG(0.08, 0.46, 4), earMat, -0.13, 0.36, -0.02); earL.rotation.z = 0.14; head.add(earL);
  const earR = mesh(coneG(0.08, 0.46, 4), earMat, 0.13, 0.36, -0.02); earR.rotation.z = -0.14; head.add(earR);
  const eyeMat = basic(eyeCol);
  head.add(mesh(boxG(0.065, 0.03, 0.02), eyeMat, -0.08, 0.05, 0.2));
  head.add(mesh(boxG(0.065, 0.03, 0.02), eyeMat, 0.08, 0.05, 0.2));
  addGlow(head, eyeCol, 0.45, 0, 0.05, 0.24, .55);

  const shL = pivot(body, -0.42, 2.35, 0), shR = pivot(body, 0.42, 2.35, 0);
  const armL = limb(shL, 0.15, 0.6, 0.15, 0x2a221a);
  const foreL = limb(armL, 0.13, 0.55, 0.13, 0x2a221a);
  foreL.position.set(0, -0.58, 0);
  armL.rotation.x = -0.25; foreL.rotation.x = 0.2;
  const armR = limb(shR, 0.15, 0.6, 0.15, 0x2a221a);
  const foreR = limb(armR, 0.13, 0.55, 0.13, 0x2a221a);
  foreR.position.set(0, -0.58, 0);

  // 심판의 저울 지팡이
  const staff = new THREE.Group();
  staff.add(mesh(cylG(0.035, 0.035, 2.9, 6), mat(0xb08a3a, { metal: .85, e: 0x6a4a08, ei: .4 }), 0, 0, 0));
  staff.add(mesh(boxG(1.0, 0.06, 0.06), mat(0xd8b45a, { metal: .9 }), 0, 1.4, 0));
  [-0.5, 0.5].forEach((x) => {
    staff.add(mesh(cylG(0.005, 0.005, 0.5, 3), mat(0xd8b45a, { metal: .9 }), x, 1.15, 0));
    staff.add(mesh(cylG(0.16, 0.16, 0.03, 10), mat(0xd8b45a, { metal: .9 }), x, 0.9, 0));
  });
  staff.position.set(-0.75, 1.4, 0.1);
  body.add(staff);
  addGlow(body, 0xffd97a, 1.2, 0, 3.0, 0, .3);

  return {
    group: root, height: 4.9, headY: 3.9, boss: true,
    update(dt, time, s) {
      body.position.y = Math.sin(time * 1.1) * 0.06;
      head.rotation.y = Math.sin(time * 0.9) * 0.14;
      const atk = s.atk || 0;
      if (atk > 0) { const sw = Math.sin((1 - atk) * Math.PI); staff.rotation.z = -sw * 0.9; staff.position.y = 1.4 + sw * 0.2; }
      else { staff.rotation.z = 0; staff.position.y = 1.4; }
      earL.rotation.z = 0.14 + Math.sin(time * 2.2) * 0.06;
      earR.rotation.z = -0.14 - Math.sin(time * 2.2) * 0.06;
    },
  };
}

export function buildChiu(def) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.scale.setScalar(1.6);
  const col = def.color, eyeCol = def.eye;
  const torso = mesh(boxG(0.95, 1.0, 0.55), mat(0x7a5a30, { metal: .8, rough: .4 }), 0, 2.0, 0);
  body.add(torso);
  const plate = mesh(boxG(0.7, 0.6, 0.08), mat(0x9a7a3a, { metal: .9, e: 0x3a2408, ei: .4 }), 0, 2.1, 0.3);
  body.add(plate);
  const kilt = mesh(cylG(0.42, 0.72, 0.95, 10), mat(0x4a2a1a, { rough: .8 }), 0, 1.35, 0);
  body.add(kilt);
  const head = new THREE.Group(); head.position.set(0, 2.8, 0.02); body.add(head);
  head.add(mesh(boxG(0.4, 0.42, 0.4), mat(0xb08a4a, { metal: .85, rough: .35 }), 0, 0, 0));
  head.add(mesh(boxG(0.3, 0.1, 0.06), mat(0x2a1a10), 0, -0.08, 0.21));
  const hornMat = mat(0xd8c8a0, { metal: .4, rough: .5 });
  const hornL = mesh(coneG(0.09, 0.5, 5), hornMat, -0.18, 0.36, 0); hornL.rotation.z = 0.5; head.add(hornL);
  const hornR = mesh(coneG(0.09, 0.5, 5), hornMat, 0.18, 0.36, 0); hornR.rotation.z = -0.5; head.add(hornR);
  const eyeMat = basic(eyeCol);
  head.add(mesh(boxG(0.08, 0.035, 0.02), eyeMat, -0.1, 0.06, 0.21));
  head.add(mesh(boxG(0.08, 0.035, 0.02), eyeMat, 0.1, 0.06, 0.21));
  addGlow(head, eyeCol, 0.55, 0, 0.06, 0.24, .6);
  addGlow(head, 0xffb04a, 1.4, 0, 0, 0, .18);

  const shL = pivot(body, -0.58, 2.45, 0), shR = pivot(body, 0.58, 2.45, 0);
  shL.add(mesh(boxG(0.34, 0.28, 0.44), mat(0x8a6a34, { metal: .9 }), 0, 0.06, 0));
  shR.add(mesh(boxG(0.34, 0.28, 0.44), mat(0x8a6a34, { metal: .9 }), 0, 0.06, 0));
  const armL = limb(shL, 0.2, 0.66, 0.2, 0x6a4a28);
  const foreL = limb(armL, 0.18, 0.6, 0.18, 0x6a4a28);
  foreL.position.set(0, -0.64, 0);
  const armR = limb(shR, 0.2, 0.66, 0.2, 0x6a4a28);
  const foreR = limb(armR, 0.18, 0.6, 0.18, 0x6a4a28);
  foreR.position.set(0, -0.64, 0);

  // 큰 도끼
  const axe = new THREE.Group();
  axe.add(mesh(cylG(0.05, 0.06, 2.6, 6), mat(0x3a2a18, { metal: .6 }), 0, 0.2, 0));
  const blade = mesh(boxG(0.9, 0.7, 0.08), mat(0xc8a860, { metal: .95, e: 0x5a3a10, ei: .4 }), 0.45, 1.2, 0);
  axe.add(blade);
  axe.add(mesh(boxG(0.3, 0.24, 0.1), mat(0x8a6a34, { metal: .9 }), 0.14, 1.2, 0));
  axe.position.set(0.1, -0.5, 0.1);
  axe.rotation.z = -0.2;
  foreR.add(axe);

  // 방패
  const shield = mesh(cylG(0.55, 0.55, 0.1, 12), mat(0x8a6a34, { metal: .9, rough: .4 }), 0, 0, 0.12);
  shield.rotation.x = Math.PI / 2;
  const boss = mesh(icoG(0.14, 0), mat(0xd8b45a, { metal: .9, e: 0x5a3a10, ei: .6 }), 0, 0, 0.2);
  foreL.add(shield); foreL.add(boss);

  const fog = [];
  for (let i = 0; i < 5; i++) fog.push(addGlow(root, 0xd9a45b, 3 + i, Math.cos(i * 1.7) * 2.2, 0.4 + i * 0.3, Math.sin(i * 1.7) * 2.2, .07));

  return {
    group: root, height: 5.3, headY: 4.4, boss: true,
    update(dt, time, s) {
      body.position.y = Math.sin(time * 1.1) * 0.05;
      const atk = s.atk || 0;
      if (atk > 0) {
        const sw = Math.sin((1 - atk) * Math.PI);
        armR.rotation.x = -1.9 * sw; armR.rotation.z = -0.5 * sw;
        axe.rotation.z = -0.2 - sw * 1.1;
      } else { armR.rotation.x = 0; armR.rotation.z = 0; axe.rotation.z = -0.2; }
      fog.forEach((g, i) => { g.position.y = 0.4 + i * 0.3 + Math.sin(time * 0.7 + i) * 0.2; });
      head.rotation.y = Math.sin(time * 0.6) * 0.1;
    },
  };
}

export function buildSusanoo(def) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.scale.setScalar(1.45);
  const col = def.color, eyeCol = def.eye;
  const torso = mesh(boxG(0.62, 0.78, 0.36), mat(0x242236, { metal: .3, rough: .6 }), 0, 1.95, 0);
  body.add(torso);
  const sash = mesh(cylG(0.36, 0.42, 0.14, 8), mat(0x8a2a3a, { rough: .7 }), 0, 1.66, 0);
  body.add(sash);
  const hakama = mesh(cylG(0.34, 0.6, 1.0, 10), mat(0x2e2b48, { rough: .85, e: 0x141028, ei: .35 }), 0, 1.1, 0);
  body.add(hakama);
  const head = new THREE.Group(); head.position.set(0, 2.52, 0.02); body.add(head);
  head.add(mesh(sphG(0.22, 9), mat(0x1a1826), 0, 0, 0));
  const eyeMat = basic(eyeCol);
  head.add(mesh(boxG(0.06, 0.026, 0.02), eyeMat, -0.08, 0.02, 0.2));
  head.add(mesh(boxG(0.06, 0.026, 0.02), eyeMat, 0.08, 0.02, 0.2));
  addGlow(head, eyeCol, 0.4, 0, 0.02, 0.22, .55);
  // 긴 머리
  for (let i = 0; i < 6; i++) {
    const h = mesh(cylG(0.03, 0.05, 0.85, 4), mat(0x2a2440), (i - 2.5) * 0.07, -0.35, -0.2);
    h.rotation.x = 0.2 + i * 0.02; h.rotation.z = (i - 2.5) * 0.05;
    head.add(h);
  }
  const shL = pivot(body, -0.42, 2.3, 0), shR = pivot(body, 0.42, 2.3, 0);
  const armL = limb(shL, 0.15, 0.6, 0.15, 0x242236);
  const foreL = limb(armL, 0.13, 0.54, 0.13, 0x242236);
  foreL.position.set(0, -0.58, 0);
  const armR = limb(shR, 0.15, 0.6, 0.15, 0x242236);
  const foreR = limb(armR, 0.13, 0.54, 0.13, 0x242236);
  foreR.position.set(0, -0.58, 0);

  const sword = new THREE.Group();
  sword.add(mesh(boxG(0.05, 1.45, 0.14), mat(0xd8dcf0, { metal: .95, e: 0x8a6aff, ei: .35, rough: .25 }), 0, 0.62, 0));
  sword.add(mesh(boxG(0.26, 0.05, 0.2), mat(0x8a6a34, { metal: .9 }), 0, -0.1, 0));
  sword.position.set(0, -0.5, 0.1);
  sword.rotation.x = 0.35;
  foreR.add(sword);

  const stormRing = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const r = mesh(new THREE.TorusGeometry(1.6 + i * 0.32, 0.012, 4, 48), basic(0x9a7aff, .5), 0, 1.2, 0);
    r.rotation.x = Math.PI / 2 + i * 0.25;
    stormRing.add(r);
  }
  body.add(stormRing);
  addGlow(root, 0x8f6aff, 5, 0, 1.4, 0, .16);

  return {
    group: root, height: 4.4, headY: 3.6, boss: true,
    update(dt, time, s) {
      body.position.y = Math.sin(time * 1.4) * 0.06;
      stormRing.rotation.y = time * 0.6;
      const atk = s.atk || 0;
      if (atk > 0) {
        const sw = Math.sin((1 - atk) * Math.PI);
        armR.rotation.x = -2.2 * sw; armR.rotation.z = -0.4 * sw;
        sword.rotation.x = -sw * 0.5;
      } else { armR.rotation.x = 0; armR.rotation.z = 0; sword.rotation.x = 0; }
      head.rotation.y = Math.sin(time * 0.8) * 0.12;
      body.rotation.z = Math.sin(time * 0.9) * 0.02;
    },
  };
}

// 다섯 머리 용 — 티아마트
export function buildTiamat(def) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.scale.setScalar(1.05);
  const col = def.color, eyeCol = def.eye;
  const bodyMat = mat(col, { rough: .5, metal: .28, e: 0x0a2a26, ei: .35 });
  const bellyMat = mat(0x2a8a7a, { e: 0x0a3a34, ei: .35, rough: .6 });
  const finMat = mat(0x3aa89a, { e: 0x0e4a44, ei: .6, rough: .45, metal: .3 });

  // 몸통
  const torso = mesh(capsuleG(0.85, 2.2, 8), bodyMat, 0, 1.75, -0.3);
  torso.rotation.x = Math.PI / 2;
  body.add(torso);
  const belly = mesh(capsuleG(0.5, 1.9, 8), bellyMat, 0, 1.35, -0.2);
  belly.rotation.x = Math.PI / 2;
  body.add(belly);

  // 등 가시
  for (let i = 0; i < 7; i++) {
    const sp = mesh(coneG(0.16, 0.55, 4), finMat, 0, 2.5 - Math.abs(i - 3) * 0.08, -1.9 + i * 0.55);
    sp.rotation.x = -0.25;
    body.add(sp);
  }

  // 다섯 목
  const heads = [];
  for (let i = 0; i < 3; i++) {
    const a = -0.62 + i * 0.62;
    const rootP = pivot(body, a * 2.6, 2.25, 0.75 - Math.abs(a) * 0.4);
    let prev = rootP;
    const segs = [];
    for (let k = 0; k < 7; k++) {
      const seg = new THREE.Group();
      seg.position.set(0, 0.3, 0.06);
      seg.rotation.x = -0.32 + k * 0.1;
      seg.rotation.z = -a * 0.16;
      const m = mesh(sphG(0.3 - k * 0.018, 8), bodyMat, 0, 0, 0);
      m.scale.set(1.05, 0.95, 1.15);
      seg.add(m);
      // 목 가시
      if (k % 2 === 0) {
        const spike = mesh(coneG(0.05, 0.18, 4), finMat, 0, 0.2, -0.08);
        spike.rotation.x = -0.9; seg.add(spike);
      }
      prev.add(seg); prev = seg; segs.push(seg);
    }
    const head = new THREE.Group(); head.position.set(0, 0.22, 0.26); prev.add(head);
    head.scale.setScalar(i === 1 ? 1.45 : 1.05);
    head.add(mesh(boxG(0.36, 0.3, 0.62), bodyMat, 0, 0, 0.12));
    const jaw = pivot(head, 0, -0.12, 0.2);
    jaw.add(mesh(boxG(0.3, 0.1, 0.5), mat(0x14201e), 0, -0.03, 0.18));
    head.add(mesh(boxG(0.26, 0.06, 0.4), mat(0x120e0c), 0, -0.14, 0.3));
    const hornMat = mat(0xd8cbb0, { metal: .35, rough: .5 });
    head.add(mesh(coneG(0.045, 0.24, 4), hornMat, -0.13, 0.18, 0.02));
    head.add(mesh(coneG(0.045, 0.24, 4), hornMat, 0.13, 0.18, 0.02));
    const em = basic(eyeCol);
    head.add(mesh(boxG(0.07, 0.035, 0.02), em, -0.11, 0.05, 0.42));
    head.add(mesh(boxG(0.07, 0.035, 0.02), em, 0.11, 0.05, 0.42));
    addGlow(head, eyeCol, 0.42, 0, 0.05, 0.45, .5);
    heads.push({ root: rootP, segs, head, jaw, phase: i * 1.15, a });
  }

  // 꼬리
  const tail = pivot(body, 0, 1.7, -2.2);
  let tailParent = tail;
  for (let i = 0; i < 7; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, 0, -0.5);
    const m = mesh(sphG(0.55 - i * 0.06, 8), bodyMat, 0, 0, 0);
    m.scale.set(1.1, 0.9, 1.2);
    seg.add(m);
    const sp = mesh(coneG(0.09, 0.36, 4), finMat, 0, 0.32, 0);
    seg.add(sp);
    tailParent.add(seg);
    tailParent = seg;
  }
  const tailBlade = mesh(coneG(0.24, 1.0, 5), finMat, 0, 0, -0.55);
  tailBlade.rotation.x = -Math.PI / 2 + 0.1;
  tailParent.add(tailBlade);

  // 지느러미 (측면)
  const fins = [];
  [-1, 1].forEach((sgn) => {
    const p = pivot(body, sgn * 0.8, 2.1, -1.2);
    const g = new THREE.BufferGeometry();
    const v = new Float32Array([
      0, 0, 0, sgn * 1.6, -0.5, -1.0, sgn * 0.5, 0.2, -1.8,
      0, 0, 0, sgn * 0.5, 0.2, -1.8, sgn * 1.4, 0.5, -0.2,
    ]);
    g.setAttribute('position', new THREE.BufferAttribute(v, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat(0x1e6a60, { side: 2, op: .85, e: 0x0a3a34, ei: .4, rough: .7 }));
    p.add(m);
    fins.push(p);
  });

  addGlow(root, 0x54e0cb, 7, 0, 2.0, 0, .16);

  return {
    group: root, height: 6.2, headY: 5.4, boss: true,
    update(dt, time, s) {
      body.position.y = Math.sin(time * 0.9) * 0.07;
      heads.forEach((h) => {
        h.root.rotation.y = Math.sin(time * 0.8 + h.phase) * 0.22;
        h.segs.forEach((seg, k) => {
          seg.rotation.z = Math.sin(time * 0.9 + h.phase + k * 0.35) * 0.05 - h.a * 0.16;
          seg.rotation.x = -0.32 + k * 0.1 + Math.sin(time * 1.1 + h.phase + k * 0.3) * 0.03;
        });
        h.jaw.rotation.x = Math.max(0, Math.sin(time * 1.8 + h.phase)) * 0.08 + (s.atk || 0) * 0.35;
      });
      fins.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * (0.15 + Math.sin(time * 0.7 + i) * 0.1); });
      tail.rotation.y = Math.sin(time * 0.5) * 0.14;
      if ((s.atk || 0) > 0) {
        const sw = Math.sin((1 - s.atk) * Math.PI);
        heads.forEach((h) => { h.root.rotation.x = 0.1 - sw * 0.25; });
      }
    },
  };
}

// 최종 보스 — 무명신
export function buildNameless(def) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.scale.setScalar(1.28);
  const eyeCol = def.eye;
  const robe = mesh(cylG(0.26, 0.62, 2.6, 12), mat(0x141220, { rough: .95, e: 0x0a0820, ei: .4 }), 0, 1.3, 0);
  body.add(robe);
  const chest = mesh(boxG(0.58, 0.7, 0.34), mat(0x12101c, { metal: .3 }), 0, 2.1, 0);
  body.add(chest);
  const head = new THREE.Group(); head.position.set(0, 2.75, 0.02); body.add(head);
  head.add(mesh(sphG(0.26, 10), mat(0x07060a), 0, 0, 0));
  const mask = mesh(boxG(0.34, 0.42, 0.05), mat(0xe8e2d0, { rough: .35, metal: .1, e: 0x9a90b8, ei: .25 }), 0, 0, 0.22);
  head.add(mask);
  const crack = mesh(boxG(0.02, 0.34, 0.02), basic(0x2a2440), 0.06, -0.02, 0.26);
  head.add(crack);
  addGlow(head, eyeCol, 0.6, 0, 0.02, 0.24, .45);
  addGlow(head, 0xb08cff, 1.6, 0, 0, 0, .18);

  const shL = pivot(body, -0.4, 2.34, 0), shR = pivot(body, 0.4, 2.34, 0);
  const armL = limb(shL, 0.14, 0.66, 0.14, 0x12101c);
  const foreL = limb(armL, 0.12, 0.6, 0.12, 0x12101c);
  foreL.position.set(0, -0.64, 0);
  const armR = limb(shR, 0.14, 0.66, 0.14, 0x12101c);
  const foreR = limb(armR, 0.12, 0.6, 0.12, 0x12101c);
  foreR.position.set(0, -0.64, 0);
  const sword = new THREE.Group();
  sword.add(mesh(boxG(0.05, 1.35, 0.09), basic(0xd8ccff), 0, 0.68, 0));
  sword.position.set(0, -0.5, 0.05);
  foreR.add(sword);

  const shards = [];
  for (let i = 0; i < 9; i++) {
    const sh = mesh(new THREE.TetrahedronGeometry(0.14 + (i % 3) * 0.04), basic(i % 2 ? 0xcfc0ff : 0xe8e2d0, .9));
    body.add(sh); shards.push({ m: sh, a: i * 0.7, r: 1.3 + (i % 4) * 0.35, y: 1.2 + (i % 5) * 0.36 });
  }
  const ring = mesh(new THREE.TorusGeometry(1.5, 0.02, 4, 64), basic(0xb08cff, .6), 0, 2.2, 0);
  ring.rotation.x = Math.PI / 2;
  body.add(ring);
  addGlow(root, 0x8a6aff, 6, 0, 1.5, 0, .16);

  return {
    group: root, height: 5.0, headY: 4.2, boss: true,
    update(dt, time, s) {
      body.position.y = Math.sin(time * 1.1) * 0.07;
      shards.forEach((sh) => {
        const a = sh.a + time * 0.35;
        sh.m.position.set(Math.cos(a) * sh.r, sh.y + Math.sin(time + sh.a) * 0.12, Math.sin(a) * sh.r);
        sh.m.rotation.x += dt * 0.8; sh.m.rotation.y += dt * 0.6;
      });
      ring.rotation.z = time * 0.3;
      const atk = s.atk || 0;
      if (atk > 0) { const sw = Math.sin((1 - atk) * Math.PI); armR.rotation.x = -2.0 * sw; }
      else armR.rotation.x = 0;
      head.rotation.y = Math.sin(time * 0.5) * 0.1;
    },
  };
}

// 거대 뱀 보스 — 몸통 세그먼트가 머리를 따라간다
export function buildJormungandr(def) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const col = def.color, eyeCol = def.eye;
  body.scale.setScalar(1.5);
  const segs = [];
  const N = 30;
  for (let i = 0; i < N; i++) {
    const r = 0.74 - i * 0.011;
    const m = mesh(sphG(r, 8), mat(i % 5 === 0 ? 0x3a7a6a : col, { rough: .5, metal: .25 }), 0, 0.6, 0);
    m.scale.set(1.15, 0.95, 1.3);
    root.add(m);
    segs.push({ m, r });
  }
  const head = new THREE.Group(); root.add(head);
  const skullMat = mat(col, { rough: .45, metal: .3, e: 0x0a2a24, ei: .25 });
  head.add(mesh(boxG(1.25, 0.82, 1.5), skullMat, 0, 0.02, 0.15));
  head.add(mesh(boxG(0.95, 0.5, 1.1), skullMat, 0, -0.02, 1.25));
  head.add(mesh(boxG(1.02, 0.16, 1.0), mat(0x2f7a6a, { e: 0x0e3a30, ei: .4 }), 0, 0.3, 1.2));
  // 콧구멍
  head.add(mesh(boxG(0.1, 0.05, 0.06), mat(0x0a1814), -0.24, 0.12, 1.75));
  head.add(mesh(boxG(0.1, 0.05, 0.06), mat(0x0a1814), 0.24, 0.12, 1.75));
  const jaw = pivot(head, 0, -0.3, 0.55);
  jaw.add(mesh(boxG(1.0, 0.22, 1.6), mat(0x1a4a44, { rough: .65 }), 0, -0.06, 0.62));
  jaw.add(mesh(boxG(0.8, 0.08, 1.4), mat(0x0c1a16), 0, 0.06, 0.62));
  for (let i = 0; i < 7; i++) {
    const th = mesh(coneG(0.04, 0.16, 4), mat(0xe8e2cc), -0.4 + i * 0.133, 0.1, 0.35 + (i % 2) * 0.65);
    jaw.add(th);
  }
  // 눈 — 측면의 발광 구
  [-1, 1].forEach((sgn) => {
    const socket = mesh(sphG(0.16, 8), mat(0x0a1410), sgn * 0.56, 0.24, 0.78);
    head.add(socket);
    const eye = mesh(sphG(0.1, 8), basic(eyeCol), sgn * 0.62, 0.26, 0.82);
    head.add(eye);
    head.add(mesh(boxG(0.04, 0.16, 0.1), basic(0x0a0a08), sgn * 0.7, 0.26, 0.82));
    const brow = mesh(boxG(0.26, 0.07, 0.4), mat(0x2a6a5c), sgn * 0.5, 0.42, 0.78);
    brow.rotation.z = sgn * -0.2;
    head.add(brow);
  });
  addGlow(head, eyeCol, 1.3, 0, 0.26, 0.85, .55);
  // 뿔과 볏
  [-1, 1].forEach((sgn) => {
    const h = mesh(coneG(0.08, 0.6, 4), mat(0xd8cbb0, { rough: .5 }), sgn * 0.4, 0.5, -0.45);
    h.rotation.x = -0.5;
    head.add(h);
  });
  const crest = [];
  for (let i = 0; i < 5; i++) {
    const c = mesh(coneG(0.075, 0.6, 4), mat(0x2f7a6a, { e: 0x0a2a24, ei: .5 }), 0, 0.52, -0.5 + i * 0.26);
    c.rotation.x = -0.3;
    head.add(c); crest.push(c);
  }
  const aura = addGlow(root, 0x9effc8, 8, 0, 1.0, 0, .12);
  const history = [];
  const pos = new THREE.Vector3();

  return {
    group: root, height: 2.0, headY: 1.0, boss: true, serpent: true,
    headGroup: head,
    update(dt, time, s) {
      const hx = s.hx ?? 0, hz = s.hz ?? 0, ang = s.heading ?? 0;
      head.position.set(hx, 2.35 + Math.sin(time * 1.4) * 0.12, hz);
      head.rotation.y = ang;
      head.rotation.x = 0.16;
      head.rotation.z = Math.sin(time * 1.1) * 0.05;
      jaw.rotation.x = Math.max(0, Math.sin(time * 2.2)) * 0.12 + (s.atk || 0) * 0.5;
      if (history.length === 0) {
        for (let k = 260; k >= 0; k--) {
          const sway = Math.sin(k * 0.06) * 2.2;
          history.push(new THREE.Vector3(
            hx - Math.cos(ang) * k * 0.12 - Math.sin(ang) * sway,
            0.85,
            hz - Math.sin(ang) * k * 0.12 + Math.cos(ang) * sway
          ));
        }
      } else {
        const hp = history[0];
        if (Math.hypot(hx - hp.x, hz - hp.z) > 0.08) {
          history.unshift(new THREE.Vector3(hx, 0.85, hz));
          if (history.length > 320) history.pop();
        }
      }
      let idx = Math.min(6, history.length - 1);
      for (let i = 0; i < N; i++) {
        const targetIdx = Math.min(history.length - 1, (i + 1) * 3);
        const p = history[targetIdx] || history[idx] || pos.set(hx, 0, hz);
        const seg = segs[i];
        const wob = Math.sin(time * 1.6 - i * 0.28) * 0.28;
        const rise = Math.max(0, 1 - i / 7);
        seg.m.position.set(p.x + Math.cos(ang) * wob, 0.75 + rise * 1.35 + Math.sin(time * 1.2 - i * 0.2) * 0.08, p.z + Math.sin(ang) * wob);
        seg.m.rotation.y = ang;
        seg.m.scale.y = 0.9 + Math.sin(time * 1.8 - i * 0.25) * 0.06;
      }
      aura.material.opacity = .1 + Math.sin(time * 1.2) * .03 + (s.phase === 2 ? .1 : 0);
      crest.forEach((c, i) => { c.rotation.z = Math.sin(time * 2 + i) * 0.12; });
    },
  };
}

export function buildRig(kind, def, opt = {}) {
  switch (kind) {
    case 'player': return buildPilgrim();
    case 'humanoid': return buildHumanoid(def, opt);
    case 'beast': return buildBeast(def);
    case 'flyer': return buildFlyer(def);
    case 'brute': return buildBrute(def);
    case 'serpent': return buildJormungandr(def);
    case 'serpentSmall': return buildSerpentSmall(def);
    case 'hades': return buildHades(def);
    case 'anubis': return buildAnubis(def);
    case 'chiu': return buildChiu(def);
    case 'susanoo': return buildSusanoo(def);
    case 'tiamat': return buildTiamat(def);
    case 'nameless': return buildNameless(def);
    default: return buildHumanoid(def, opt);
  }
}
