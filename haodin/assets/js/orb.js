/* HAODIN — real-time orbital object
   Three.js · obsidian core, arc-blue rings, starlight field */

import * as THREE from '../../vendor/three.module.js';

const canvas = document.getElementById('orb');
const hero = document.getElementById('hero');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (canvas && hero) {
  try { init(); } catch (err) { console.warn('orb disabled', err); canvas.style.display = 'none'; }
}

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, 1.8);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, 7.6);

  /* a small procedural environment so the obsidian actually reflects light */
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

  /* fresnel rim — the "glass edge" of the obsidian */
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

  /* thin facet lines */
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(coreGeo, 8),
    new THREE.LineBasicMaterial({ color: 0x9fd8f5, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  edges.scale.setScalar(1.002);
  core.add(edges);

  /* ---------- orbital rings ---------- */
  function makeRing(radius, tube, color, opacity) {
    const geo = new THREE.TorusGeometry(radius, tube, 6, 240);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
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

  /* a wide arc that reads as the edge of something larger */
  const arcGeo = new THREE.TorusGeometry(5.6, 0.0035, 6, 200, Math.PI * 0.72);
  const arc = new THREE.Mesh(arcGeo, new THREE.MeshBasicMaterial({
    color: 0x7fd4ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  arc.rotation.set(THREE.MathUtils.degToRad(64), THREE.MathUtils.degToRad(-8), THREE.MathUtils.degToRad(-24));
  arc.position.set(0.4, -0.6, -2.2);
  world.add(arc);

  /* ---------- satellite ---------- */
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
  const STAR_COUNT = window.innerWidth < 760 ? 900 : 1900;
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const tempColor = new THREE.Color();
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 6 + Math.pow(Math.random(), 0.55) * 15;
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
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 0.075, sizeAttenuation: true, vertexColors: true, map: dotTex,
    transparent: true, opacity: 0.92, depthWrite: false, alphaTest: 0.01,
    blending: THREE.AdditiveBlending
  }));
  scene.add(stars);

  /* faint dust closer to camera */
  const dustGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 9;
    dPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
    dPos[i * 3 + 2] = (Math.random() - 0.5) * 4 + 1.5;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0x8fd3ff, size: 0.045, map: dotTex, transparent: true, opacity: 0.35,
    depthWrite: false, alphaTest: 0.01, blending: THREE.AdditiveBlending
  }));
  world.add(dust);

  /* ---------- layout ---------- */
  let w = 0, h = 0;
  function layout() {
    const rect = hero.getBoundingClientRect();
    w = rect.width; h = rect.height;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w < 900;
    camera.fov = narrow ? 48 : 36;
    camera.updateProjectionMatrix();
    world.position.x = narrow ? 0 : 2.5;
    world.position.y = narrow ? 0.85 : 0.1;
    world.scale.setScalar(narrow ? 0.8 : 0.9);
  }
  layout();
  window.addEventListener('resize', layout, { passive: true });

  /* ---------- interaction ---------- */
  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  if (!reduceMotion) {
    window.addEventListener('pointermove', e => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  /* ---------- loop ---------- */
  let visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { threshold: 0.01 }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

  let raf = 0;
  let prev = performance.now();
  let elapsed = 0;

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!visible) return;

    const now = performance.now();
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    elapsed += dt;
    const t = elapsed;

    if (!reduceMotion) {
      smooth.x += (pointer.x - smooth.x) * 0.045;
      smooth.y += (pointer.y - smooth.y) * 0.045;

      core.rotation.y += 0.0016;
      core.rotation.x = Math.sin(t * 0.16) * 0.06;
      world.rotation.y = smooth.x * 0.18 + t * 0.02;
      world.rotation.x = smooth.y * 0.1;
      world.position.y = (w < 900 ? 0.85 : 0.1) + Math.sin(t * 0.5) * 0.04;
      camera.position.x = smooth.x * 0.28;
      camera.position.y = -smooth.y * 0.18;
      camera.lookAt(0, 0, 0);

      orbitB.rotation.z += dt * 0.05;
      orbitC.rotation.z -= dt * 0.03;

      const a = t * 0.55;
      sat.position.set(Math.cos(a) * 2.62, Math.sin(a) * 2.62, 0);
      satCore.position.copy(sat.position);
      sat.material.opacity = 0.65 + Math.sin(t * 2.4) * 0.2;

      stars.rotation.y = t * 0.012;
      dust.rotation.y = -t * 0.02;

      arcLight.position.x = -4.4 + Math.sin(t * 0.4) * 0.6;
    }

    renderer.render(scene, camera);
  }

  if (reduceMotion) {
    renderer.render(scene, camera);
  } else {
    frame();
  }
}
