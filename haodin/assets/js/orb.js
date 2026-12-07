/* HAODIN — living cosmic background (v3)
   Three.js · volumetric core · multi-ring halo · meteor shower · click shockwaves
   · scroll dive through the core · live palette binding to the Atelier tone switcher */

import * as THREE from '../../vendor/three.module.js';

const canvas = document.getElementById('orb');
const rootEl = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (canvas) {
  try { init(); } catch (err) { console.warn('orb disabled', err); canvas.style.display = 'none'; }
}

function init() {
  const WHITE = new THREE.Color(0xffffff);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 220);
  camera.position.set(0, 0, 14.2);
  scene.add(camera);

  let w = window.innerWidth, h = window.innerHeight;
  let narrow = w < 900;
  let dpr = 1;

  function setDpr() {
    dpr = Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 1.75);
    renderer.setPixelRatio(dpr);
  }
  setDpr();

  /* ---------- tone palette binding ---------- */
  const PALETTES = {
    cosmic: {
      accent: 0x38bdf8, accent2: 0x60a5fa, gold: 0xe5c98b, rim: 0x59c8f5,
      tint: 0xffffff, nebA: [0.055, 0.30, 0.62], nebB: [0.46, 0.33, 0.15], exposure: 1.12
    },
    gold: {
      accent: 0xe9c47a, accent2: 0xd9a441, gold: 0xffe7b0, rim: 0xffd98a,
      tint: 0xfff0d8, nebA: [0.40, 0.26, 0.06], nebB: [0.14, 0.08, 0.03], exposure: 1.2
    }
  };
  const toneName = () => (rootEl.getAttribute('data-tone') === 'gold' ? 'gold' : 'cosmic');
  let palette = PALETTES[toneName()];
  const cur = {
    accent: new THREE.Color(palette.accent),
    accent2: new THREE.Color(palette.accent2),
    gold: new THREE.Color(palette.gold),
    rim: new THREE.Color(palette.rim),
    tint: new THREE.Color(palette.tint),
    nebA: new THREE.Color().setRGB(palette.nebA[0], palette.nebA[1], palette.nebA[2]),
    nebB: new THREE.Color().setRGB(palette.nebB[0], palette.nebB[1], palette.nebB[2]),
    exposure: palette.exposure
  };
  const want = {
    accent: new THREE.Color(palette.accent),
    accent2: new THREE.Color(palette.accent2),
    gold: new THREE.Color(palette.gold),
    rim: new THREE.Color(palette.rim),
    tint: new THREE.Color(palette.tint),
    nebA: new THREE.Color().setRGB(palette.nebA[0], palette.nebA[1], palette.nebA[2]),
    nebB: new THREE.Color().setRGB(palette.nebB[0], palette.nebB[1], palette.nebB[2]),
    exposure: palette.exposure
  };
  function setPaletteTarget(name) {
    palette = PALETTES[name] || PALETTES.cosmic;
    want.accent.setHex(palette.accent);
    want.accent2.setHex(palette.accent2);
    want.gold.setHex(palette.gold);
    want.rim.setHex(palette.rim);
    want.tint.setHex(palette.tint);
    want.nebA.setRGB(palette.nebA[0], palette.nebA[1], palette.nebA[2]);
    want.nebB.setRGB(palette.nebB[0], palette.nebB[1], palette.nebB[2]);
    want.exposure = palette.exposure;
  }
  window.addEventListener('haodin:tone', () => setPaletteTarget(toneName()));

  /* ---------- procedural environment ---------- */
  function envTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#071624');
    g.addColorStop(0.32, '#061021');
    g.addColorStop(0.62, '#03060c');
    g.addColorStop(1, '#010204');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);

    const win = ctx.createRadialGradient(760, 130, 6, 760, 130, 360);
    win.addColorStop(0, 'rgba(225,250,255,1)');
    win.addColorStop(0.18, 'rgba(120,220,255,0.6)');
    win.addColorStop(0.42, 'rgba(56,189,248,0.22)');
    win.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = win; ctx.fillRect(0, 0, 1024, 512);

    const gold = ctx.createRadialGradient(230, 340, 0, 230, 340, 260);
    gold.addColorStop(0, 'rgba(255,230,180,0.62)');
    gold.addColorStop(1, 'rgba(229,201,139,0)');
    ctx.fillStyle = gold; ctx.fillRect(0, 0, 1024, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  scene.environment = envTexture();

  const world = new THREE.Group();
  scene.add(world);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0x1d3556, 0x010204, 0.45));

  const key = new THREE.DirectionalLight(0xe4f2ff, 2.1);
  key.position.set(4.2, 5.6, 6);
  scene.add(key);

  const arcLight = new THREE.PointLight(palette.accent, 30, 28, 2);
  arcLight.position.set(-4.6, 1.2, -2.4);
  scene.add(arcLight);

  const warmLight = new THREE.PointLight(palette.gold, 12, 20, 2);
  warmLight.position.set(3.2, -3.4, 2.4);
  scene.add(warmLight);

  const coreLight = new THREE.PointLight(palette.accent, 4.5, 8, 2);
  scene.add(coreLight);

  /* ---------- core ---------- */
  const coreGroup = new THREE.Group();
  world.add(coreGroup);

  const coreGeo = new THREE.IcosahedronGeometry(1.72, 1);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x04060c,
    metalness: 1,
    roughness: 0.09,
    flatShading: true,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    iridescence: 1,
    iridescenceIOR: 2,
    iridescenceThicknessMinimum: 120,
    iridescenceThicknessMaximum: 760,
    envMapIntensity: 1.35,
    emissive: 0x041020,
    emissiveIntensity: 1
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  coreGroup.add(core);

  const rimMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x59c8f5) },
      uPower: { value: 2.5 },
      uAmount: { value: 1.05 }
    },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uAmount;
      varying vec3 vN;
      varying vec3 vV;
      void main(){
        float f = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), uPower);
        gl_FragColor = vec4(uColor, f * uAmount);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const rim = new THREE.Mesh(coreGeo, rimMat);
  rim.scale.setScalar(1.012);
  coreGroup.add(rim);

  const auraMat = rimMat.clone();
  auraMat.uniforms = THREE.UniformsUtils.clone(rimMat.uniforms);
  auraMat.uniforms.uPower.value = 1.6;
  auraMat.uniforms.uAmount.value = 0.24;
  const aura = new THREE.Mesh(coreGeo, auraMat);
  aura.scale.setScalar(1.42);
  coreGroup.add(aura);

  const edgesMat = new THREE.LineBasicMaterial({
    color: palette.accent, transparent: true, opacity: 0.42,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(coreGeo, 6), edgesMat);
  edges.scale.setScalar(1.004);
  coreGroup.add(edges);

  const wireMat = new THREE.LineBasicMaterial({
    color: palette.gold, transparent: true, opacity: 0.2,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.25, 0), 1),
    wireMat
  );
  wire.scale.setScalar(0.95);
  coreGroup.add(wire);

  /* ---------- textures ---------- */
  function radialTexture(inner, mid, outer) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, inner);
    g.addColorStop(0.34, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const glowTex = radialTexture('rgba(220,248,255,1)', 'rgba(110,210,255,0.55)', 'rgba(56,189,248,0)');
  const dotTex = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)');

  /* ---------- halo ---------- */
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x9fe8ff, transparent: true, opacity: 0.22,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false
  }));
  coreGlow.scale.setScalar(2.8);
  coreGroup.add(coreGlow);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: palette.accent, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  }));
  halo.scale.setScalar(7.4);
  halo.position.z = -0.5;
  coreGroup.add(halo);

  /* ---------- orbital rings ---------- */
  const ringMats = [];
  function makeRing(radius, tube, key, opacity, segments, tubular) {
    const geo = new THREE.TorusGeometry(radius, tube, segments || 6, tubular || 260);
    const mat = new THREE.MeshBasicMaterial({
      color: palette[key], transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    });
    mat.userData.base = opacity;
    mat.userData.toneKey = key;
    ringMats.push(mat);
    return new THREE.Mesh(geo, mat);
  }

  function tickRing(radius, key, count) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * radius;
      pos[i * 3 + 1] = Math.sin(a) * radius;
      pos[i * 3 + 2] = 0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: palette[key], size: 0.035, map: dotTex, transparent: true,
      opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending,
      sizeAttenuation: true, toneMapped: false
    });
    mat.userData.base = 0.75;
    mat.userData.toneKey = key;
    ringMats.push(mat);
    return new THREE.Points(geo, mat);
  }

  const orbitA = new THREE.Group();
  orbitA.rotation.set(THREE.MathUtils.degToRad(74), 0, THREE.MathUtils.degToRad(-18));
  world.add(orbitA);
  orbitA.add(makeRing(2.55, 0.008, 'accent', 1));
  orbitA.add(makeRing(2.55, 0.04, 'accent', 0.045));
  orbitA.add(tickRing(2.55, 'accent', 96));
  const hotArc = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.011, 6, 110, Math.PI * 0.4),
    new THREE.MeshBasicMaterial({ color: 0xe6f9ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  orbitA.add(hotArc);
  const hotArc2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.008, 6, 80, Math.PI * 0.16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  hotArc2.rotation.z = Math.PI * 0.62;
  orbitA.add(hotArc2);

  const orbitB = new THREE.Group();
  orbitB.rotation.set(THREE.MathUtils.degToRad(112), 0, THREE.MathUtils.degToRad(24));
  world.add(orbitB);
  orbitB.add(makeRing(3.2, 0.005, 'accent2', 0.7));
  orbitB.add(makeRing(3.2, 0.028, 'accent2', 0.03));
  orbitB.add(tickRing(3.2, 'accent2', 128));

  const orbitC = new THREE.Group();
  orbitC.rotation.set(THREE.MathUtils.degToRad(96), 0, THREE.MathUtils.degToRad(58));
  world.add(orbitC);
  orbitC.add(makeRing(3.95, 0.0045, 'gold', 0.5));
  orbitC.add(makeRing(3.95, 0.022, 'gold', 0.025));

  const orbitD = new THREE.Group();
  orbitD.rotation.set(THREE.MathUtils.degToRad(58), THREE.MathUtils.degToRad(-12), THREE.MathUtils.degToRad(-34));
  world.add(orbitD);
  orbitD.add(makeRing(4.9, 0.0035, 'accent', 0.2, 6, 300));

  const farArc = new THREE.Mesh(
    new THREE.TorusGeometry(6.4, 0.0035, 6, 220, Math.PI * 0.66),
    new THREE.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  farArc.rotation.set(THREE.MathUtils.degToRad(64), THREE.MathUtils.degToRad(-8), THREE.MathUtils.degToRad(-24));
  farArc.position.set(0.4, -0.6, -2.6);
  world.add(farArc);

  /* ---------- satellite ---------- */
  const sat = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xd6f2ff, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  }));
  sat.scale.setScalar(0.62);
  orbitA.add(sat);
  const satCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xf2fbff, toneMapped: false })
  );
  orbitA.add(satCore);

  /* ---------- star field (custom shader, twinkle) ---------- */
  const STAR_COUNT = narrow ? 780 : 1750;
  const sPos = new Float32Array(STAR_COUNT * 3);
  const sSize = new Float32Array(STAR_COUNT);
  const sPhase = new Float32Array(STAR_COUNT);
  const sCol = new Float32Array(STAR_COUNT * 3);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 7 + Math.pow(Math.random(), 0.55) * 17;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi) * 0.78;
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 3;
    sSize[i] = 0.6 + Math.pow(Math.random(), 2.2) * 2.6;
    sPhase[i] = Math.random() * Math.PI * 2;
    const t = Math.random();
    if (t > 0.86) tmpColor.setHex(0xe5c98b).lerp(new THREE.Color(0xffffff), 0.45);
    else if (t > 0.42) tmpColor.setHex(0x9ed8f7).lerp(new THREE.Color(0xffffff), 0.3);
    else tmpColor.setHex(0xdfe8f5);
    tmpColor.multiplyScalar(0.5 + Math.random() * 0.5);
    sCol[i * 3] = tmpColor.r;
    sCol[i * 3 + 1] = tmpColor.g;
    sCol[i * 3 + 2] = tmpColor.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(sCol, 3));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDpr: { value: dpr },
      uTint: { value: new THREE.Color(1, 1, 1) }
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uDpr;
      uniform vec3 uTint;
      varying vec3 vColor;
      varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.58 + 0.42 * sin(uTime * 1.35 + aPhase);
        vA = tw;
        vColor = aColor * uTint;
        gl_PointSize = aSize * uDpr * (17.0 / max(0.8, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vA;
      void main(){
        float d = length(gl_PointCoord - vec2(0.5));
        float a = smoothstep(0.5, 0.0, d);
        a = a * a * vA;
        if (a < 0.012) discard;
        gl_FragColor = vec4(vColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* close dust — streaks past on scroll and dive */
  const DUST = narrow ? 140 : 260;
  const dustGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 10;
    dPos[i * 3 + 1] = (Math.random() - 0.5) * 7;
    dPos[i * 3 + 2] = (Math.random() - 0.5) * 5 + 1.5;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: palette.accent, size: 0.05, map: dotTex, transparent: true, opacity: 0.35,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  world.add(dust);

  /* ---------- meteor shower ---------- */
  const METEOR = narrow ? 24 : 46;
  const mPosArr = new Float32Array(METEOR * 6);
  const mColArr = new Float32Array(METEOR * 6);
  const meteors = [];
  function resetMeteor(m, initial) {
    const r = 8 + Math.random() * 12;
    const a = Math.random() * Math.PI * 2;
    m.p.set(Math.cos(a) * r, (Math.random() - 0.5) * 12, Math.sin(a) * r - 4);
    if (initial) m.p.multiplyScalar(0.3 + Math.random() * 0.7);
    m.v.set(
      (Math.random() - 0.5) * 0.55,
      -0.35 - Math.random() * 0.55,
      0.5 + Math.random() * 0.8
    ).normalize().multiplyScalar(5 + Math.random() * 8);
    m.len = 0.5 + Math.random() * 1.9;
    const gold = Math.random();
    m.color.setHex(gold > 0.8 ? 0xffe2b0 : gold > 0.45 ? 0xcdefff : 0x9ed8f7);
  }
  for (let i = 0; i < METEOR; i++) {
    const m = { p: new THREE.Vector3(), v: new THREE.Vector3(), len: 1, color: new THREE.Color() };
    resetMeteor(m, true);
    meteors.push(m);
  }
  const meteorGeo = new THREE.BufferGeometry();
  meteorGeo.setAttribute('position', new THREE.BufferAttribute(mPosArr, 3).setUsage(THREE.DynamicDrawUsage));
  meteorGeo.setAttribute('color', new THREE.BufferAttribute(mColArr, 3).setUsage(THREE.DynamicDrawUsage));
  const meteorMat = new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  const meteorLines = new THREE.LineSegments(meteorGeo, meteorMat);
  scene.add(meteorLines);

  /* ---------- nebula backdrop ---------- */
  const nebulaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uAspect: { value: w / h },
      uColA: { value: new THREE.Color().setRGB(palette.nebA[0], palette.nebA[1], palette.nebA[2]) },
      uColB: { value: new THREE.Color().setRGB(palette.nebB[0], palette.nebB[1], palette.nebB[2]) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uScroll;
      uniform float uAspect;
      uniform vec3 uColA;
      uniform vec3 uColB;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p){
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p){
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; }
        return v;
      }

      void main(){
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
        float t = uTime * 0.022;
        float n1 = fbm(p * 1.35 + vec2(t * 0.7, -t * 0.45) + uScroll * 0.9);
        float n2 = noise(p * 3.1 - vec2(t * 0.5, t * 0.8) + uScroll * 0.4);
        float a = smoothstep(0.44, 0.98, n1 * 0.8 + n2 * 0.4);

        float ang = atan(p.y, p.x);
        float beams = pow(0.5 + 0.5 * sin(ang * 3.0 + uTime * 0.05 + n1 * 2.4), 7.0);
        a += beams * 0.16 * smoothstep(0.05, 0.9, length(p));

        vec3 col = mix(uColA, uColB, smoothstep(0.35, 0.9, n2));
        float vig = smoothstep(1.34, 0.16, length(p));
        gl_FragColor = vec4(col * a * vig * 0.66, a * vig * 0.55);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending
  });
  const nebula = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), nebulaMat);
  nebula.scale.set(48, 31, 1);
  nebula.position.z = -20;
  nebula.renderOrder = -3;
  nebula.frustumCulled = false;
  scene.add(nebula);

  /* ---------- click / touch shockwaves ---------- */
  const rippleGeo = new THREE.PlaneGeometry(1, 1);
  const ripples = [];
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const hitPoint = new THREE.Vector3();
  const camDir = new THREE.Vector3();

  function rippleMaterial(color) {
    return new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 1 } },
      vertexShader: `
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform vec3 uColor;
        uniform float uOpacity;
        void main(){
          float d = length(vUv - vec2(0.5)) * 2.0;
          float ring = smoothstep(0.06, 0.0, abs(d - 0.74));
          float ring2 = smoothstep(0.03, 0.0, abs(d - 0.5)) * 0.55;
          float fill = smoothstep(0.74, 0.0, d) * 0.06;
          float a = (ring + ring2 + fill) * uOpacity;
          gl_FragColor = vec4(uColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
  }

  let pulse = 0;

  function spawnSpark(point) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: palette.accent, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false
    }));
    sprite.position.copy(point);
    sprite.scale.setScalar(0.9);
    scene.add(sprite);
    ripples.push({ mesh: sprite, t: -0.24, dur: 0.62, spark: true });
  }

  function spawnRipple(clientX, clientY) {
    const nx = (clientX / window.innerWidth) * 2 - 1;
    const ny = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, camera);
    camera.getWorldDirection(camDir);
    plane.setFromNormalAndCoplanarPoint(camDir.clone(), new THREE.Vector3(0, 0, 0));
    const hit = raycaster.ray.intersectPlane(plane, hitPoint);
    const origin = hit ? hitPoint.clone() : new THREE.Vector3(0, 0, 0);

    for (let i = 0; i < 2; i++) {
      const mesh = new THREE.Mesh(rippleGeo, rippleMaterial(i === 0 ? palette.accent : palette.gold));
      mesh.position.copy(origin);
      mesh.quaternion.copy(camera.quaternion);
      mesh.scale.setScalar(0.4);
      mesh.renderOrder = 900;
      scene.add(mesh);
      ripples.push({ mesh, t: -i * 0.14, dur: 1.25 + i * 0.3, spark: false });
    }
    spawnSpark(origin);
    pulse = Math.min(2.4, pulse + 0.85);
  }

  if (!reduceMotion) {
    window.addEventListener('pointerdown', e => {
      if (e.button && e.button !== 0) return;
      /* UI clicks (links, buttons, fields, the tone switcher) stay clean —
         the energy wave belongs to the open canvas, not to the controls */
      const t = e.target;
      if (t && t.closest && t.closest('a, button, input, select, textarea, label, .tone-card, .tone-dock, .modal')) return;
      spawnRipple(e.clientX, e.clientY);
    }, { passive: true });
  }

  /* ---------- dive flash (screen-space, attached to the camera) ---------- */
  const flashMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xdff4ff) }, uOpacity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main(){
        float d = length(vUv - vec2(0.5)) * 2.0;
        float core = smoothstep(1.0, 0.0, d);
        float ray = pow(0.5 + 0.5 * sin(atan(vUv.y - 0.5, vUv.x - 0.5) * 6.0), 6.0) * smoothstep(1.0, 0.1, d) * 0.25;
        gl_FragColor = vec4(uColor, (core * core * 0.95 + ray) * uOpacity);
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flashMat);
  flash.position.set(0, 0, -1.1);
  flash.renderOrder = 999;
  camera.add(flash);

  /* ---------- layout ---------- */
  function layout() {
    w = window.innerWidth;
    h = window.innerHeight;
    narrow = w < 900;
    renderer.setSize(w, h, false);
    setDpr();
    starMat.uniforms.uDpr.value = dpr;
    camera.aspect = w / h;
    camera.fov = narrow ? 52 : 38;
    camera.updateProjectionMatrix();
    nebula.visible = w >= 720;
    nebulaMat.uniforms.uAspect.value = w / Math.max(h, 1);
    const fh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1 * 1.35;
    flash.scale.set(fh * camera.aspect, fh, 1);
    if (reduceMotion) renderer.render(scene, camera);
  }
  layout();
  window.addEventListener('resize', layout, { passive: true });

  /* ---------- scroll progress ---------- */
  let scrollTarget = 0;
  let scrollP = 0;
  const heroEl = document.querySelector('.hero');
  let heroFrac = 0.1;
  function measureHero() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const hh = heroEl ? heroEl.offsetHeight : window.innerHeight;
    heroFrac = Math.min(0.9, Math.max(0.03, hh / Math.max(1, max)));
  }
  let lastY = 0;
  let scrollSnap = true;
  function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const next = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    /* a jump (nav anchor, back button, restored position) skips the smoothing so the
       dive burst never fires just because we teleported past the hero */
    if (Math.abs(window.scrollY - lastY) > window.innerHeight * 1.2) scrollSnap = true;
    lastY = window.scrollY;
    scrollTarget = next;
    const hh = heroEl ? heroEl.offsetHeight : window.innerHeight;
    heroFrac = Math.min(0.9, Math.max(0.03, hh / Math.max(1, max)));
  }
  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('load', measureHero);
  readScroll();
  measureHero();

  /* the camera slides to the middle and dives straight through the core, once,
     exactly while the hero leaves the screen (so the rest of the page is calm) */
  const HERO_TRACK = [
    { p: 0.00, x: 2.35, y: 0.05, camz: 8.6, s: 1.00, r: 0.00 },
    { p: 0.35, x: 1.70, y: 0.22, camz: 7.6, s: 1.02, r: 0.25 },
    { p: 0.55, x: 1.00, y: 0.16, camz: 6.2, s: 1.05, r: 0.45 },
    { p: 0.70, x: 0.42, y: 0.08, camz: 3.6, s: 1.12, r: 0.70 },
    { p: 0.82, x: 0.10, y: 0.02, camz: 1.6, s: 1.22, r: 0.95 },
    { p: 0.90, x: 0.00, y: 0.00, camz: 0.25, s: 1.36, r: 1.05 },
    { p: 1.00, x: 0.00, y: 0.00, camz: 0.25, s: 1.36, r: 1.05 }
  ];
  const POST_TRACK = [
    { p: 0.00, x: -0.20, y: -0.05, camz: 5.2, s: 1.00, r: 1.30 },
    { p: 0.20, x: -1.50, y: -0.30, camz: 5.6, s: 0.92, r: 1.90 },
    { p: 0.45, x: 1.40, y: 0.65, camz: 5.0, s: 1.02, r: 2.60 },
    { p: 0.70, x: -1.10, y: -0.05, camz: 4.7, s: 1.10, r: 3.30 },
    { p: 1.00, x: 0.50, y: 0.35, camz: 4.3, s: 1.22, r: 4.20 }
  ];
  function sampleTrack(track, p) {
    let a = track[0], b = track[track.length - 1];
    for (let i = 0; i < track.length - 1; i++) {
      if (p >= track[i].p && p <= track[i + 1].p) { a = track[i]; b = track[i + 1]; break; }
    }
    const span = (b.p - a.p) || 1;
    let t = (p - a.p) / span;
    t = t * t * (3 - 2 * t);
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      s: a.s + (b.s - a.s) * t,
      camz: a.camz + (b.camz - a.camz) * t,
      r: a.r + (b.r - a.r) * t
    };
  }

  const smoothstep = (e0, e1, x) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0 || 1)));
    return t * t * (3 - 2 * t);
  };

  /* ---------- pointer ---------- */
  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', e => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  /* ---------- loop ---------- */
  let paused = false;
  document.addEventListener('visibilitychange', () => { paused = document.hidden; });

  let elapsed = 0;
  let prev = performance.now();
  let intro = reduceMotion ? 1 : 0;
  let ready = false;
  let nextIdleRing = 3.4;
  let flashPulse = 0;
  let prevU = null;

  function spawnIdleRing() {
    const ring = new THREE.Mesh(rippleGeo, rippleMaterial(palette.accent));
    ring.position.set(0, 0, 0);
    ring.quaternion.copy(camera.quaternion);
    ring.scale.setScalar(1);
    ring.renderOrder = 890;
    scene.add(ring);
    ripples.push({ mesh: ring, t: 0, dur: 2.2, spark: false });
  }

  function frame() {
    requestAnimationFrame(frame);
    if (paused) return;

    const now = performance.now();
    const rawDt = (now - prev) / 1000;
    const dt = Math.min(rawDt, 0.05);
    prev = now;
    elapsed += dt;
    const t = elapsed;

    if (intro < 1) intro = Math.min(1, intro + dt / 2.8);
    const introE = 1 - Math.pow(1 - intro, 3);

    if (scrollSnap) { scrollP = scrollTarget; scrollSnap = false; }
    scrollP += (scrollTarget - scrollP) * (1 - Math.exp(-Math.min(rawDt, 0.4) * 7));
    const u = Math.min(1, scrollP / heroFrac);
    const v = Math.max(0, Math.min(1, (scrollP - heroFrac) / Math.max(0.0001, 1 - heroFrac)));
    const kH = sampleTrack(HERO_TRACK, u);
    const kP = sampleTrack(POST_TRACK, v);
    const mixT = smoothstep(0.9, 1, u);
    const k = {
      x: kH.x + (kP.x - kH.x) * mixT,
      y: kH.y + (kP.y - kH.y) * mixT,
      s: kH.s + (kP.s - kH.s) * mixT,
      camz: kH.camz + (kP.camz - kH.camz) * mixT,
      r: kH.r + (kP.r - kH.r) * mixT
    };

    /* palette easing */
    const ease = 1 - Math.pow(0.001, dt);
    cur.accent.lerp(want.accent, ease);
    cur.accent2.lerp(want.accent2, ease);
    cur.gold.lerp(want.gold, ease);
    cur.rim.lerp(want.rim, ease);
    cur.tint.lerp(want.tint, ease);
    cur.nebA.lerp(want.nebA, ease);
    cur.nebB.lerp(want.nebB, ease);
    cur.exposure += (want.exposure - cur.exposure) * ease;
    renderer.toneMappingExposure = cur.exposure;
    ringMats.forEach(m => { m.color.copy(cur[m.userData.toneKey]); });
    rimMat.uniforms.uColor.value.copy(cur.rim);
    auraMat.uniforms.uColor.value.copy(cur.rim);
    edgesMat.color.copy(cur.accent);
    wireMat.color.copy(cur.gold);
    arcLight.color.copy(cur.accent);
    warmLight.color.copy(cur.gold);
    coreLight.color.copy(cur.accent);
    halo.material.color.copy(cur.accent);
    coreGlow.material.color.copy(cur.accent).lerp(WHITE, 0.4);
    sat.material.color.copy(cur.accent2).lerp(WHITE, 0.45);
    dustMat.color.copy(cur.accent);
    starMat.uniforms.uTint.value.copy(cur.tint);
    meteorMat.color.copy(cur.tint);
    nebulaMat.uniforms.uColA.value.copy(cur.nebA);
    nebulaMat.uniforms.uColB.value.copy(cur.nebB);

    /* dive: camera geometry follows the scroll, the light burst is a one-shot
       camera flash that clears on its own clock (stopping at the hero edge never
       leaves the screen washed out) */
    if (prevU !== null && prevU < 0.86 && u >= 0.86) flashPulse = 1;
    prevU = u;
    flashPulse = Math.max(0, flashPulse - Math.min(rawDt, 0.4) / 0.55);
    const diveGeo = smoothstep(0.80, 0.95, u);
    const diveE = flashPulse;
    const ringDim = 1 - smoothstep(0.9, 1, u) * 0.88;

    smooth.x += (pointer.x - smooth.x) * 0.05;
    smooth.y += (pointer.y - smooth.y) * 0.05;

    const xMul = narrow ? 0.4 : 1;
    world.position.x = k.x * xMul + smooth.x * 0.22;
    world.position.y = k.y * (narrow ? 1.2 : 1) - smooth.y * 0.12;
    world.scale.setScalar(k.s * (narrow ? 1.0 : 1) * (1 + diveGeo * 0.12));
    world.rotation.y = k.r * 0.55 + smooth.x * 0.24 + t * 0.015;
    world.rotation.x = smooth.y * 0.12 + Math.sin(t * 0.2) * 0.015;
    world.rotation.z = Math.sin(scrollP * Math.PI * 2) * 0.05;

    /* camera: intro dolly-in, then the scroll track, then the dive */
    const camZ = (14.2 + (k.camz - 14.2) * introE) * (narrow ? 1.02 : 1);
    camera.position.z = camZ;
    camera.position.x = smooth.x * 0.32;
    camera.position.y = -smooth.y * 0.22;
    camera.lookAt(0, 0, 0);

    core.rotation.y += dt * 0.16;
    core.rotation.x = Math.sin(t * 0.16) * 0.06;
    coreGroup.visible = u < 0.95;
    const pulseE = Math.max(0, pulse);
    const coreScale = (0.58 + 0.42 * introE) * (1 + (1 - introE) * 0.35) * (1 + pulseE * 0.09) * (1 + diveGeo * 0.85);
    coreGroup.scale.setScalar(coreScale);
    pulse = Math.max(0, pulse - dt * 2.2);
    rimMat.uniforms.uAmount.value = (0.3 + 0.9 * introE) + pulseE * 0.5 + diveGeo * 1.2;
    halo.material.opacity = (0.08 + 0.26 * introE) + pulseE * 0.14 + diveGeo * 0.5;
    halo.scale.setScalar(6.1 * (1 + pulseE * 0.12 + diveGeo * 0.3));
    coreGlow.material.opacity = (0.12 + 0.1 * introE) + pulseE * 0.1 + diveGeo * 0.3;
    edgesMat.opacity = (0.2 + 0.22 * introE + pulseE * 0.2) * ringDim;
    wire.rotation.y -= dt * 0.22;
    wire.rotation.z += dt * 0.05;

    orbitB.rotation.z += dt * (0.05 + scrollP * 0.14);
    orbitC.rotation.z -= dt * (0.03 + scrollP * 0.1);
    orbitD.rotation.z += dt * (0.02 + scrollP * 0.06);
    hotArc.rotation.z += dt * 0.42;
    hotArc2.rotation.z -= dt * 0.6;

    const boost = (1 + scrollP * 0.3 + diveGeo * 0.8) * ringDim;
    ringMats.forEach(m => { m.opacity = Math.min(1, m.userData.base * boost); });
    hotArc.material.opacity = 0.95 * ringDim;
    hotArc2.material.opacity = 0.8 * ringDim;
    wireMat.opacity = 0.07 * ringDim;

    const a = t * 0.55;
    sat.position.set(Math.cos(a) * 2.55, Math.sin(a) * 2.55, 0);
    satCore.position.copy(sat.position);
    sat.material.opacity = (0.6 + Math.sin(t * 2.4) * 0.22) * ringDim;

    /* meteors */
    for (let i = 0; i < METEOR; i++) {
      const m = meteors[i];
      m.p.addScaledVector(m.v, dt);
      if (m.p.length() > 26 || m.p.z > 10) resetMeteor(m, false);
      const k6 = i * 6;
      const dir = m.v.clone().normalize().multiplyScalar(m.len * (1 + diveE * 2.2));
      mPosArr[k6] = m.p.x; mPosArr[k6 + 1] = m.p.y; mPosArr[k6 + 2] = m.p.z;
      mPosArr[k6 + 3] = m.p.x - dir.x; mPosArr[k6 + 4] = m.p.y - dir.y; mPosArr[k6 + 5] = m.p.z - dir.z;
      mColArr[k6] = m.color.r * 0.9; mColArr[k6 + 1] = m.color.g * 0.9; mColArr[k6 + 2] = m.color.b * 0.9;
      mColArr[k6 + 3] = 0; mColArr[k6 + 4] = 0; mColArr[k6 + 5] = 0;
    }
    meteorGeo.attributes.position.needsUpdate = true;
    meteorGeo.attributes.color.needsUpdate = true;

    stars.rotation.y = t * 0.012 + scrollP * 0.9;
    stars.position.z = -scrollP * 2.6;
    starMat.uniforms.uTime.value = t;

    dust.rotation.y = -t * 0.02 + scrollP * 0.5;
    dust.position.z = -scrollP * 9 - diveGeo * 4;
    dustMat.size = 0.05 + scrollP * 0.05 + diveGeo * 0.06;
    dustMat.opacity = 0.35 + scrollP * 0.2 + diveGeo * 0.3;

    arcLight.position.x = -4.4 + Math.sin(t * 0.4) * 0.7;
    warmLight.intensity = 12 + Math.sin(t * 0.6) * 2.4;
    coreLight.intensity = 4.5 + Math.sin(t * 1.7) * 1.2 + pulseE * 4;

    nebulaMat.uniforms.uTime.value = t;
    nebulaMat.uniforms.uScroll.value = scrollP;

    /* shockwaves */
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.t += dt;
      if (r.t < 0) { r.mesh.visible = false; continue; }
      r.mesh.visible = true;
      const p = r.t / r.dur;
      if (p >= 1) {
        scene.remove(r.mesh);
        if (r.mesh.material && r.mesh.material.dispose) r.mesh.material.dispose();
        ripples.splice(i, 1);
        continue;
      }
      if (r.spark) {
        r.mesh.scale.setScalar(0.9 + p * 3.4);
        r.mesh.material.opacity = (1 - p) * (1 - p) * 0.9;
      } else {
        r.mesh.scale.setScalar(0.5 + p * 8.4);
        r.mesh.material.uniforms.uOpacity.value = (1 - p) * (1 - p) * 0.95;
      }
    }

    /* idle heartbeat ring from the core */
    if (!reduceMotion && t > nextIdleRing) {
      spawnIdleRing();
      nextIdleRing = t + 5.2 + Math.random() * 2.6;
    }

    /* dive light burst */
    flashMat.uniforms.uOpacity.value = diveE * 0.62;
    rootEl.style.setProperty('--dive', diveE.toFixed(3));

    if (rootEl.getAttribute('data-tone') !== 'editorial') {
      renderer.render(scene, camera);
    }

    if (!ready) {
      ready = true;
      rootEl.setAttribute('data-orb', 'ready');
    }
  }

  if (reduceMotion) {
    renderer.render(scene, camera);
    rootEl.setAttribute('data-orb', 'ready');
  } else {
    frame();
    window.setTimeout(() => {
      if (scrollTarget < 0.02) spawnRipple(window.innerWidth * (narrow ? 0.62 : 0.79), window.innerHeight * 0.48);
    }, 420);
  }
}
