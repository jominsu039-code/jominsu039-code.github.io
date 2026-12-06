import * as THREE from 'three';
import { mulberry32, TAU, makeGlowTexture } from './engine.js';

const NOISE_GLSL = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.02; a *= 0.5; }
  return v;
}
`;

function groundMaterial(realm) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBase: { value: new THREE.Color(realm.ground) },
      uAccent: { value: new THREE.Color(realm.accent) },
      uDark: { value: new THREE.Color(realm.sky[0]) },
      uPulse: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uBase; uniform vec3 uAccent; uniform vec3 uDark; uniform float uPulse;
      varying vec3 vWorld;
      float ring(float r, float rad, float w){ return 1.0 - smoothstep(0.0, w, abs(r - rad)); }
      void main(){
        vec2 p = vWorld.xz;
        float r = length(p);
        float ang = atan(p.y, p.x);
        vec3 col = mix(uBase * 2.35, uDark * 1.05, smoothstep(1.5, 26.0, r));
        // 미세한 석재 결
        float grain = sin(p.x * 3.1) * sin(p.y * 2.7) * 0.5 + sin(p.x * 7.3 + p.y * 1.7) * 0.25;
        col *= 1.0 + grain * 0.035;
        // 바닥 타일 눈금
        vec2 gt = abs(fract(p * 0.5 + 0.5) - 0.5);
        float tile = 1.0 - smoothstep(0.0, 0.012, min(gt.x, gt.y));
        col += uAccent * tile * 0.018;
        // 의식장의 고리
        float rings = 0.0;
        rings += ring(r, 5.2, 0.025) * 0.5;
        rings += ring(r, 9.0, 0.014) * 0.28;
        rings += ring(r, 15.0, 0.014) * 0.22;
        rings += ring(r, 21.5, 0.02) * 0.3;
        rings += ring(r, 25.2, 0.035) * 0.42;
        col += uAccent * rings * (0.5 + uPulse * 1.8);
        // 방사 문양
        float sectors = abs(fract(ang / 6.2831853 * 24.0 + 0.5) - 0.5);
        float sectorLine = 1.0 - smoothstep(0.0, 0.01, sectors);
        sectorLine *= smoothstep(9.0, 10.0, r) * (1.0 - smoothstep(25.0, 25.6, r));
        col += uAccent * sectorLine * (0.12 + uPulse * 0.5);
        // 외곽 눈금
        float tick = 1.0 - smoothstep(0.0, 0.016, abs(fract(ang / 6.2831853 * 72.0) - 0.5) * 0.55);
        tick *= smoothstep(24.4, 24.9, r) * (1.0 - smoothstep(25.4, 25.9, r));
        col += uAccent * tick * 0.45;
        // 중앙 문양
        float hexA = abs(sin(ang * 3.0));
        float hex = (1.0 - smoothstep(0.0, 0.018, abs(r - (1.2 + hexA * 0.35)))) * 0.28;
        col += uAccent * hex;
        float cen = (1.0 - smoothstep(0.0, 1.4, r)) * 0.16;
        col += uAccent * cen * (1.0 + uPulse);
        // 가장자리
        col *= 1.0 - smoothstep(25.5, 30.0, r) * 0.92;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

function skyMaterial(realm) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTime: { value: 0 },
      c0: { value: new THREE.Color(realm.sky[0]) },
      c1: { value: new THREE.Color(realm.sky[1]) },
      c2: { value: new THREE.Color(realm.sky[2]) },
      uAccent: { value: new THREE.Color(realm.accent) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main(){
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 uAccent; uniform float uTime;
      varying vec3 vDir;
      ${NOISE_GLSL}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(c0, c1, smoothstep(-0.25, 0.35, h));
        col = mix(col, c2, smoothstep(0.25, 0.85, h));
        // 구름·성운
        vec2 uv = d.xz / max(0.18, 0.55 + h);
        float n = fbm(uv * 1.7 + vec2(uTime * 0.004, uTime * 0.002));
        float n2 = fbm(uv * 3.1 - vec2(uTime * 0.003, 0.0));
        col += uAccent * smoothstep(0.55, 0.9, n) * 0.16;
        col += uAccent * smoothstep(0.62, 0.95, n2) * 0.09;
        // 별
        vec2 sp = d.xy * 90.0 + d.z * 40.0;
        float st = hash(floor(sp));
        float star = step(0.9975, st) * smoothstep(0.1, 0.6, h);
        star *= 0.6 + 0.4 * sin(uTime * 2.0 + st * 30.0);
        col += vec3(star);
        // 지평선 안개
        col = mix(col, c0, smoothstep(0.12, -0.32, h) * 0.9);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

export class World {
  constructor(scene, realm, index) {
    this.scene = scene;
    this.realm = realm;
    this.index = index;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.disposables = [];
    const rng = mulberry32(917 + index * 131);

    scene.fog = new THREE.FogExp2(realm.sky[0], realm.id === 'heart' ? 0.014 : 0.019);

    // 조명
    const hemi = new THREE.HemisphereLight(realm.accent, realm.sky[0], 0.95);
    this.group.add(hemi);
    const dir = new THREE.DirectionalLight(0xfff0d8, 2.6);
    dir.position.set(-14, 22, 8);
    this.group.add(dir);
    const rim = new THREE.DirectionalLight(realm.accent, 1.8);
    rim.position.set(12, 8, -16);
    this.group.add(rim);
    const center = new THREE.PointLight(realm.accent, 40, 46, 2);
    center.position.set(0, 3, 0);
    this.group.add(center);
    this.centerLight = center;

    // 하늘
    const skyGeo = new THREE.SphereGeometry(180, 24, 16);
    const skyMat = skyMaterial(realm);
    this.sky = new THREE.Mesh(skyGeo, skyMat);
    this.sky.frustumCulled = false;
    this.group.add(this.sky);
    this.disposables.push(skyGeo, skyMat);

    // 달/태양
    const glowTex = makeGlowTexture();
    this.orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: realm.accent, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.orb.scale.setScalar(46);
    this.orb.position.set(-52, 44, -110);
    this.group.add(this.orb);

    // 바닥
    const gGeo = new THREE.CircleGeometry(30, 96);
    const gMat = groundMaterial(realm);
    gMat.uniforms.uTime.value = 0;
    const ground = new THREE.Mesh(gGeo, gMat);
    ground.rotation.x = -Math.PI / 2;
    this.group.add(ground);
    this.ground = ground;
    this.gmat = gMat;
    this.disposables.push(gGeo, gMat);


    // 경계
    const ringGeo = new THREE.TorusGeometry(25.4, 0.09, 6, 128);
    const ringMat = new THREE.MeshBasicMaterial({ color: realm.accent, transparent: true, opacity: .55, toneMapped: false });
    this.ring = new THREE.Mesh(ringGeo, ringMat);
    this.ring.rotation.x = Math.PI / 2; this.ring.position.y = 0.05;
    this.group.add(this.ring);
    this.disposables.push(ringGeo, ringMat);

    // 부유 먼지
    const count = 320;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = rng() * TAU, r = 3 + rng() * 26;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = rng() * 9;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({ size: 0.16, map: makeGlowTexture(), color: realm.accent, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false, alphaTest: 0.01 });
    this.dust = new THREE.Points(pGeo, pMat);
    this.group.add(this.dust);
    this.disposables.push(pGeo, pMat);
    this.dustBase = pos.slice();

    this.props = [];
    this.buildProps(rng);
    this.t = 0;
  }

  buildProps(rng) {
    const realm = this.realm;
    const accent = new THREE.Color(realm.accent);
    const dark = new THREE.Color(realm.sky[0]);
    const stoneMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(realm.ground).multiplyScalar(1.9), roughness: .9, metalness: .05, flatShading: true });
    const accentMat = new THREE.MeshStandardMaterial({ color: accent.clone().multiplyScalar(0.55), emissive: accent.clone().multiplyScalar(0.5), emissiveIntensity: 1.1, roughness: .5, metalness: .4, flatShading: true });
    this.extraMats = [stoneMat, accentMat];

    const addMesh = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.scale.setScalar(s);
      this.group.add(m);
      this.props.push(m);
      this.disposables.push(geo);
      return m;
    };

    const pillar = (x, z, h, w, broken) => {
      const g = new THREE.CylinderGeometry(w * 0.82, w, h, 8);
      const m = addMesh(g, stoneMat, x, h / 2 - (broken ? h*0.25 : 0), z, 0, rng() * 3, broken ? (rng() - 0.5) * 0.1 : 0);
      if (!broken) {
        const cap = new THREE.CylinderGeometry(w * 1.25, w * 1.25, 0.22, 8);
        addMesh(cap, accentMat, x, h + 0.1, z);
        const g2 = new THREE.CylinderGeometry(w * 1.25, w * 1.25, 0.16, 8);
        addMesh(g2, stoneMat, x, 0.08, z);
      }
      return m;
    };

    if (realm.id === 'greek') {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + 0.1;
        const r = 24 + rng() * 2.5;
        pillar(Math.cos(a) * r, Math.sin(a) * r, 5.5 + rng() * 4, 0.55, rng() < 0.45);
      }
      // 떠 있는 영혼
      for (let i = 0; i < 10; i++) {
        const a = rng() * TAU, r = 8 + rng() * 16;
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: 0x9fc0ff, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        s.scale.setScalar(1.4 + rng());
        s.position.set(Math.cos(a) * r, 1 + rng() * 5, Math.sin(a) * r);
        this.group.add(s); this.props.push(s);
      }
    } else if (realm.id === 'norse') {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const r = 25 + rng() * 3;
        const g = new THREE.CylinderGeometry(0.25, 0.9, 7 + rng() * 9, 6);
        const m = addMesh(g, stoneMat, Math.cos(a) * r, 2, Math.sin(a) * r, (rng() - .5) * .4, rng() * 3, (rng() - .5) * .7);
      }
      // 얼음 파편
      for (let i = 0; i < 22; i++) {
        const a = rng() * TAU, r = 12 + rng() * 13;
        const g = new THREE.ConeGeometry(0.25 + rng() * .4, 2 + rng() * 5, 4);
        addMesh(g, accentMat, Math.cos(a) * r, 0.6, Math.sin(a) * r, (rng() - .5) * .5, rng() * 3, (rng() - .5) * .5);
      }
      const rootGeo = new THREE.TorusKnotGeometry(9, 1.1, 64, 8, 2, 3);
      addMesh(rootGeo, stoneMat, 0, -2.2, -30, 0.2, 0.4, 0.1, 1.4);
    } else if (realm.id === 'egypt') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.22;
        const r = 24.5;
        const g = new THREE.CylinderGeometry(0.15, 0.7, 9, 4);
        addMesh(g, stoneMat, Math.cos(a) * r, 4.5, Math.sin(a) * r, 0, rng() * 3, 0);
        const g2 = new THREE.ConeGeometry(0.18, 0.6, 4);
        addMesh(g2, accentMat, Math.cos(a) * r, 9.2, Math.sin(a) * r);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.15;
        const rr = 28 + rng() * 5;
        const g = new THREE.ConeGeometry(2.0 + rng() * 2.5, 0.9 + rng() * 0.8, 10);
        addMesh(g, stoneMat, Math.cos(a) * rr, 0.35, Math.sin(a) * rr, 0, rng() * 3, 0);
      }
      // 부유하는 저울 조각
      for (let i = 0; i < 6; i++) {
        const g = new THREE.BoxGeometry(0.4, 0.05, 0.4);
        addMesh(g, accentMat, (rng() - .5) * 24, 3 + rng() * 4, (rng() - .5) * 24, rng(), rng(), rng());
      }
    } else if (realm.id === 'korea') {
      // 청동 문
      const gateZ = -26;
      [-4.5, 4.5].forEach((x) => {
        const g = new THREE.BoxGeometry(1.1, 9, 1.1);
        addMesh(g, stoneMat, x, 4.5, gateZ);
        addMesh(new THREE.BoxGeometry(1.5, 0.5, 1.5), accentMat, x, 0.25, gateZ);
      });
      addMesh(new THREE.BoxGeometry(11, 0.9, 1.2), stoneMat, 0, 8.6, gateZ);
      for (let i = 0; i < 10; i++) {
        const a = rng() * TAU, r = 14 + rng() * 11;
        const g = new THREE.CylinderGeometry(0.32, 0.62, 2.6 + rng() * 2, 8);
        addMesh(g, stoneMat, Math.cos(a) * r, 1.4, Math.sin(a) * r);
        const h = new THREE.SphereGeometry(0.42, 8, 6);
        addMesh(h, stoneMat, Math.cos(a) * r, 2.9 + rng(), Math.sin(a) * r);
      }
      // 안개 판
      for (let i = 0; i < 6; i++) {
        const g = new THREE.PlaneGeometry(18, 6);
        const m = addMesh(g, accentMat, (rng() - .5) * 20, 0.8 + rng() * 2, (rng() - .5) * 30, 0, rng() * 3, 0);
        m.material = m.material.clone();
        m.material.transparent = true; m.material.opacity = 0.05; m.material.depthWrite = false;
        this.extraMats.push(m.material);
      }
    } else if (realm.id === 'japan') {
      // 도리이
      const z = -27;
      [-5.5, 5.5].forEach((x) => {
        addMesh(new THREE.CylinderGeometry(0.5, 0.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0x7a2a24, roughness: .7 }), x, 5, z);
        addMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.4, 8), accentMat, x, 0.2, z);
      });
      addMesh(new THREE.BoxGeometry(13.5, 0.55, 1.0), new THREE.MeshStandardMaterial({ color: 0x8a3028, roughness: .7 }), 0, 10.1, z);
      addMesh(new THREE.BoxGeometry(11, 0.4, 0.8), new THREE.MeshStandardMaterial({ color: 0x8a3028, roughness: .7 }), 0, 9.3, z);
      for (let i = 0; i < 16; i++) {
        const a = rng() * TAU, r = 15 + rng() * 10;
        const g = new THREE.CylinderGeometry(0.2, 0.3, 3 + rng() * 4, 5);
        addMesh(g, stoneMat, Math.cos(a) * r, 1.5, Math.sin(a) * r, (rng()-.5)*.2, 0, (rng()-.5)*.2);
      }
      // 부유하는 종이 부적
      for (let i = 0; i < 14; i++) {
        const g = new THREE.PlaneGeometry(0.4, 0.8);
        addMesh(g, accentMat, (rng() - .5) * 26, 2 + rng() * 7, (rng() - .5) * 26, 0, rng() * 3, rng());
      }
    } else if (realm.id === 'mesopotamia') {
      // 지구라트 계단
      for (let i = 0; i < 5; i++) {
        const w = 9 - i * 1.4;
        addMesh(new THREE.BoxGeometry(w, 0.7, w), stoneMat, 0, 0.35 + i * 0.7, -26, 0, i * 0.06, 0);
      }
      for (let i = 0; i < 12; i++) {
        const a = rng() * TAU, r = 17 + rng() * 8;
        addMesh(new THREE.CylinderGeometry(0.18, 0.55, 3 + rng() * 5, 6), stoneMat, Math.cos(a) * r, 1.5, Math.sin(a) * r);
      }
      // 물의 고리
      const wg = new THREE.RingGeometry(10, 12.5, 64);
      const wm = new THREE.MeshBasicMaterial({ color: realm.accent, transparent: true, opacity: .12, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const water = new THREE.Mesh(wg, wm);
      water.rotation.x = -Math.PI / 2; water.position.y = 0.06;
      this.group.add(water); this.props.push(water); this.disposables.push(wg, wm);
      for (let i = 0; i < 10; i++) {
        const g = new THREE.BoxGeometry(0.7, 0.9, 0.08);
        addMesh(g, accentMat, (rng() - .5) * 24, 1 + rng() * 5, (rng() - .5) * 24, 0, rng() * 3, 0);
      }
    } else if (realm.id === 'heart') {
      // 부서진 신상들
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const r = 21 + rng() * 4;
        const h = 4 + rng() * 8;
        const m = addMesh(new THREE.CylinderGeometry(0.6, 1.1, h, 6), stoneMat, Math.cos(a) * r, h / 2, Math.sin(a) * r, (rng() - .5) * .3, rng() * 3, (rng() - .5) * .3);
        const hd = new THREE.SphereGeometry(0.8, 8, 6);
        addMesh(hd, stoneMat, Math.cos(a) * r, h + 0.5, Math.sin(a) * r);
      }
      for (let i = 0; i < 26; i++) {
        const a = rng() * TAU, r = 9 + rng() * 16;
        const g = new THREE.TetrahedronGeometry(0.3 + rng() * 0.9);
        addMesh(g, accentMat, Math.cos(a) * r, 2 + rng() * 10, Math.sin(a) * r, rng() * 3, rng() * 3, rng() * 3);
      }
      const ringG = new THREE.TorusGeometry(18, 0.05, 4, 96);
      const ringM = new THREE.MeshBasicMaterial({ color: 0xe8e2d0, transparent: true, opacity: .3, toneMapped: false });
      const t2 = new THREE.Mesh(ringG, ringM);
      t2.rotation.x = 1.1; t2.position.y = 8;
      this.group.add(t2); this.props.push(t2); this.disposables.push(ringG, ringM);
    }

    // 공통: 하늘의 고리
    const skyRingG = new THREE.TorusGeometry(15, 0.12, 4, 96);
    const skyRingM = new THREE.MeshBasicMaterial({ color: realm.accent, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.skyRing = new THREE.Mesh(skyRingG, skyRingM);
    this.skyRing.position.set(0, 20, -6);
    this.skyRing.rotation.x = 1.15;
    this.group.add(this.skyRing);
    this.disposables.push(skyRingG, skyRingM);
    // 공통: 수호상
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.18;
      const r = 26.8 + rng() * 1.6;
      const h = 2.4 + rng() * 2.2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      addMesh(new THREE.CylinderGeometry(0.9, 1.1, 0.7, 6), stoneMat, x, 0.35, z);
      addMesh(new THREE.BoxGeometry(0.85, h, 0.7), stoneMat, x, 0.7 + h / 2, z, 0, a + Math.PI, (rng() - 0.5) * 0.12);
      addMesh(new THREE.SphereGeometry(0.38, 8, 6), stoneMat, x, 0.7 + h + 0.3, z);
      if (i % 3 === 1) {
        addMesh(new THREE.ConeGeometry(0.22, 0.7, 4), stoneMat, x - 0.3, 0.7 + h + 0.75, z);
      }
    }
    // 공통: 화로
    this.braziers = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.7;
      const x = Math.cos(a) * 21.4, z = Math.sin(a) * 21.4;
      addMesh(new THREE.CylinderGeometry(0.22, 0.36, 1.0, 6), stoneMat, x, 0.5, z);
      addMesh(new THREE.CylinderGeometry(0.55, 0.4, 0.3, 8), accentMat, x, 1.12, z);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: realm.accent, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      glow.position.set(x, 1.5, z); glow.scale.setScalar(2.6);
      this.group.add(glow); this.props.push(glow);
      this.braziers.push(glow);
    }
    // 공통: 가장자리 뾰족바위
    for (let i = 0; i < 18; i++) {
      const a = rng() * TAU, r = 27 + rng() * 5;
      const g = new THREE.ConeGeometry(0.5 + rng() * 1.4, 2 + rng() * 6, 5);
      addMesh(g, stoneMat, Math.cos(a) * r, 0.5, Math.sin(a) * r, (rng() - .5) * .3, rng() * 3, (rng() - .5) * .3);
    }
  }

  update(dt, t, pulse) {
    this.t = t;
    this.gmat.uniforms.uTime.value = t;
    this.gmat.uniforms.uPulse.value = pulse || 0;
    this.sky.material.uniforms.uTime.value = t;
    this.ring.material.opacity = 0.4 + Math.sin(t * 1.5) * 0.12 + (pulse || 0) * 0.4;
    this.centerLight.intensity = 34 + Math.sin(t * 1.3) * 6 + (pulse || 0) * 40;
    // 먼지
    const arr = this.dust.geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] += dt * (0.12 + (i % 7) * 0.02);
      if (arr[i + 1] > 13) arr[i + 1] = 0;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;
    this.orb.material.opacity = 0.7 + Math.sin(t * 0.6) * 0.1;
    if (this.skyRing) { this.skyRing.rotation.z = t * 0.03; this.skyRing.material.opacity = 0.26 + Math.sin(t * 0.6) * 0.07; }
    if (this.braziers) this.braziers.forEach((b, i) => { b.material.opacity = 0.55 + Math.sin(t * 5 + i * 2) * 0.2; b.scale.setScalar(2.4 + Math.sin(t * 7 + i) * 0.25); });
  }

  dispose() {
    this.scene.remove(this.group);
    this.disposables.forEach((d) => { try { d.dispose && d.dispose(); } catch (e) {} });
    (this.extraMats || []).forEach((m) => { try { m.dispose(); } catch (e) {} });
    this.group.traverse((o) => {
      if (o.material && o.material.map && o.material.map.dispose) { /* 공유 텍스처는 유지 */ }
    });
  }
}
