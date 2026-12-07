/* HAODIN — living cosmic background (v2)
   Three.js · scroll-linked orbital object + nebula shader + starlight warp */

import * as THREE from '../../vendor/three.module.js';

const canvas = document.getElementById('orb');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (canvas) {
  try { init(); } catch (err) { console.warn('orb disabled', err); canvas.style.display = 'none'; }
}

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  camera.position.set(0, 0, 7.6);

  let w = window.innerWidth, h = window.innerHeight;
  let narrow = w < 900;

  function setDpr() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.6 : 1.75));
  }
  setDpr();

  /* ---------- procedural environment for the obsidian ---------- */
  function envTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#0a2038');
    g.addColorStop(0.34, '#061021');
    g.addColorStop(0.62, '#03060c');
    g.addColorStop(1, '#010204');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);

    const win = ctx.createRadialGradient(760, 130, 6, 760, 130, 330);
    win.addColorStop(0, 'rgba(190,235,255,0.95)');
    win.addColorStop(0.35, 'rgba(56,189,248,0.28)');
    win.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = win; ctx.fillRect(0, 0, 1024, 512);

    const gold = ctx.createRadialGradient(230, 330, 0, 230, 330, 230);
    gold.addColorStop(0, 'rgba(255,228,178,0.5)');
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
  scene.add(new THREE.HemisphereLight(0x1d3556, 0x010204, 0.35));

  const key = new THREE.DirectionalLight(0xdcecff, 1.6);
  key.position.set(4.2, 5.6, 6);
  scene.add(key);

  const arcLight = new THREE.PointLight(0x38bdf8, 18, 22, 2);
  arcLight.position.set(-4.6, 1.2, -2.4);
  scene.add(arcLight);

  const warmLight = new THREE.PointLight(0xe5c98b, 7, 16, 2);
  warmLight.position.set(3.2, -3.4, 2.4);
  scene.add(warmLight);

  /* ---------- obsidian core ---------- */
  const coreGeo = new THREE.IcosahedronGeometry(1.72, 1);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x080d17,
    metalness: 1,
    roughness: 0.16,
    flatShading: true,
    envMapIntensity: 1.15,
    emissive: 0x030a14,
    emissiveIntensity: 1
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  world.add(core);

  const rimMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x59c8f5) },
      uPower: { value: 3.1 },
      uAmount: { value: 0.58 }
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
    depthWrite: false
  });
  const rim = new THREE.Mesh(coreGeo, rimMat);
  rim.scale.setScalar(1.008);
  core.add(rim);

  const edgesMat = new THREE.LineBasicMaterial({ color: 0x9fd8f5, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(coreGeo, 8), edgesMat);
  edges.scale.setScalar(1.002);
  core.add(edges);

  /* ---------- orbital rings ---------- */
  const ringMats = [];
  function makeRing(radius, tube, color, opacity) {
    const geo = new THREE.TorusGeometry(radius, tube, 6, 240);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    mat.userData.base = opacity;
    ringMats.push(mat);
    return new THREE.Mesh(geo, mat);
  }

  const orbitA = new THREE.Group();
  orbitA.rotation.set(THREE.MathUtils.degToRad(74), 0, THREE.MathUtils.degToRad(-18));
  world.add(orbitA);
  orbitA.add(makeRing(2.62, 0.0055, 0x38bdf8, 0.95));
  orbitA.add(makeRing(2.62, 0.028, 0x38bdf8, 0.05));
  const hotArc = new THREE.Mesh(
    new THREE.TorusGeometry(2.62, 0.009, 6, 90, Math.PI * 0.42),
    new THREE.MeshBasicMaterial({ color: 0xbdefff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  orbitA.add(hotArc);

  const orbitB = new THREE.Group();
  orbitB.rotation.set(THREE.MathUtils.degToRad(112), 0, THREE.MathUtils.degToRad(24));
  world.add(orbitB);
  orbitB.add(makeRing(3.24, 0.004, 0x60a5fa, 0.55));
  orbitB.add(makeRing(3.24, 0.02, 0x60a5fa, 0.03));

  const orbitC = new THREE.Group();
  orbitC.rotation.set(THREE.MathUtils.degToRad(96), 0, THREE.MathUtils.degToRad(58));
  world.add(orbitC);
  orbitC.add(makeRing(4.05, 0.003, 0xe5c98b, 0.32));

  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(5.6, 0.0035, 6, 200, Math.PI * 0.72),
    new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  arc.rotation.set(THREE.MathUtils.degToRad(64), THREE.MathUtils.degToRad(-8), THREE.MathUtils.degToRad(-24));
  arc.position.set(0.4, -0.6, -2.2);
  world.add(arc);

  /* ---------- textures ---------- */
  function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(190,240,255,1)');
    g.addColorStop(0.18, 'rgba(110,210,255,0.85)');
    g.addColorStop(0.45, 'rgba(56,189,248,0.22)');
    g.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const glowTex = glowTexture();

  function dotTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.65)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const dotTex = dotTexture();

  /* ---------- satellite ---------- */
  const sat = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xbfeaff, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  sat.scale.setScalar(0.55);
  orbitA.add(sat);

  const satCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xeaf7ff })
  );
  orbitA.add(satCore);

  /* ---------- starlight field ---------- */
  const STAR_COUNT = window.innerWidth < 760 ? 820 : 1900;
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const tempColor = new THREE.Color();
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 6 + Math.pow(Math.random(), 0.55) * 16;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 2;
    const t = Math.random();
    if (t > 0.82) tempColor.setHex(0xe5c98b).lerp(new THREE.Color(0xffffff), 0.5);
    else if (t > 0.4) tempColor.setHex(0x9ed8f7).lerp(new THREE.Color(0xffffff), 0.35);
    else tempColor.setHex(0xdfe8f5);
    tempColor.multiplyScalar(0.55 + Math.random() * 0.45);
    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.075, sizeAttenuation: true, vertexColors: true, map: dotTex,
    transparent: true, opacity: 0.92, depthWrite: false, alphaTest: 0.01,
    blending: THREE.AdditiveBlending
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* faint dust closer to camera — streaks past on scroll */
  const DUST = narrow ? 160 : 280;
  const dustGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 9;
    dPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
    dPos[i * 3 + 2] = (Math.random() - 0.5) * 4 + 1.5;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0x8fd3ff, size: 0.045, map: dotTex, transparent: true, opacity: 0.35,
    depthWrite: false, alphaTest: 0.01, blending: THREE.AdditiveBlending
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  world.add(dust);

  /* ---------- nebula backdrop shader ---------- */
  const nebulaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uAspect: { value: w / h }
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
        float n1 = fbm(p * 1.45 + vec2(t * 0.7, -t * 0.45) + uScroll * 0.85);
        float n2 = noise(p * 3.2 - vec2(t * 0.5, t * 0.8) + uScroll * 0.35);
        float a = smoothstep(0.46, 0.98, n1 * 0.78 + n2 * 0.42);

        vec3 cA = vec3(0.055, 0.30, 0.62);
        vec3 cB = vec3(0.46, 0.33, 0.15);
        vec3 col = mix(cA, cB, smoothstep(0.35, 0.9, n2));

        float vig = smoothstep(1.30, 0.18, length(p));
        gl_FragColor = vec4(col * a * vig * 0.62, a * vig * 0.55);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending
  });
  const nebula = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), nebulaMat);
  nebula.scale.set(46, 30, 1);
  nebula.position.z = -18;
  nebula.renderOrder = -3;
  nebula.frustumCulled = false;
  scene.add(nebula);

  /* ---------- layout ---------- */
  function layout() {
    w = window.innerWidth;
    h = window.innerHeight;
    narrow = w < 900;
    renderer.setSize(w, h, false);
    setDpr();
    camera.aspect = w / h;
    camera.fov = narrow ? 50 : 38;
    camera.updateProjectionMatrix();
    nebula.visible = w >= 760;
    nebulaMat.uniforms.uAspect.value = w / Math.max(h, 1);
    if (reduceMotion) renderer.render(scene, camera);
  }
  layout();
  window.addEventListener('resize', layout, { passive: true });

  /* ---------- scroll progress ---------- */
  let scrollTarget = 0;
  let scrollP = 0;
  function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollTarget = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  window.addEventListener('scroll', readScroll, { passive: true });
  readScroll();

  const TRACK = [
    { p: 0.00, x: 2.45, y: 0.05, s: 0.90, z: 7.60, r: 0.00 },
    { p: 0.16, x: 1.30, y: 0.62, s: 0.74, z: 6.70, r: 0.55 },
    { p: 0.40, x: -1.90, y: -0.30, s: 0.92, z: 5.75, r: 1.30 },
    { p: 0.66, x: 1.60, y: 0.78, s: 1.02, z: 5.05, r: 2.10 },
    { p: 0.86, x: -1.15, y: -0.05, s: 1.12, z: 4.65, r: 2.85 },
    { p: 1.00, x: 0.40, y: 0.35, s: 1.24, z: 4.30, r: 3.55 }
  ];
  function trackAt(p) {
    let a = TRACK[0], b = TRACK[TRACK.length - 1];
    for (let i = 0; i < TRACK.length - 1; i++) {
      if (p >= TRACK[i].p && p <= TRACK[i + 1].p) { a = TRACK[i]; b = TRACK[i + 1]; break; }
    }
    const span = (b.p - a.p) || 1;
    let t = (p - a.p) / span;
    t = t * t * (3 - 2 * t);
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      s: a.s + (b.s - a.s) * t,
      z: a.z + (b.z - a.z) * t,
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

  let raf = 0;
  let prev = performance.now();
  let elapsed = 0;

  function frame() {
    raf = requestAnimationFrame(frame);
    if (paused) return;

    const now = performance.now();
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    elapsed += dt;
    const t = elapsed;

    scrollP += (scrollTarget - scrollP) * 0.055;
    const k = trackAt(scrollP);
    const coreScale = 1 - smoothstep(0.012, 0.115, scrollP);

    smooth.x += (pointer.x - smooth.x) * 0.045;
    smooth.y += (pointer.y - smooth.y) * 0.045;

    const xMul = narrow ? 0.42 : 1;
    world.position.x = k.x * xMul + smooth.x * 0.18;
    world.position.y = k.y * (narrow ? 1.25 : 1);
    world.scale.setScalar(k.s * (narrow ? 0.84 : 1));
    world.rotation.y = k.r * 0.55 + smooth.x * 0.2 + t * 0.018;
    world.rotation.x = smooth.y * 0.1 + Math.sin(t * 0.2) * 0.015;
    world.rotation.z = Math.sin(scrollP * Math.PI * 2) * 0.05;

    camera.position.z = k.z;
    camera.position.x = smooth.x * 0.3;
    camera.position.y = -smooth.y * 0.2;
    camera.lookAt(0, 0, 0);

    core.rotation.y += 0.0016;
    core.rotation.x = Math.sin(t * 0.16) * 0.06;
    core.scale.setScalar(Math.max(0.001, coreScale));
    core.visible = coreScale > 0.012;
    rimMat.uniforms.uAmount.value = 0.58;
    edgesMat.opacity = 0.18;

    orbitB.rotation.z += dt * (0.05 + scrollP * 0.12);
    orbitC.rotation.z -= dt * (0.03 + scrollP * 0.09);

    const boost = 1 + scrollP * 0.55;
    ringMats.forEach(m => { m.opacity = Math.min(1, m.userData.base * boost); });

    const a = t * 0.55;
    sat.position.set(Math.cos(a) * 2.62, Math.sin(a) * 2.62, 0);
    satCore.position.copy(sat.position);
    sat.material.opacity = 0.65 + Math.sin(t * 2.4) * 0.2;

    stars.rotation.y = t * 0.012 + scrollP * 0.9;
    stars.position.z = -scrollP * 2.6;
    starMat.size = 0.075 + scrollP * 0.045;

    dust.rotation.y = -t * 0.02 + scrollP * 0.5;
    dust.position.z = -scrollP * 9;
    dustMat.size = 0.045 + scrollP * 0.05;
    dustMat.opacity = 0.35 + scrollP * 0.2;

    arcLight.position.x = -4.4 + Math.sin(t * 0.4) * 0.6;
    warmLight.intensity = 7 + Math.sin(t * 0.6) * 1.2;

    nebulaMat.uniforms.uTime.value = t;
    nebulaMat.uniforms.uScroll.value = scrollP;

    renderer.render(scene, camera);
  }

  if (reduceMotion) {
    renderer.render(scene, camera);
  } else {
    frame();
  }
}
