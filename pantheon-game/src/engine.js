import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const dist2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeGlowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.28, 'rgba(255,255,255,.55)');
  grd.addColorStop(0.65, 'rgba(255,255,255,.12)');
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeRingTexture(color = '#ffffff', alpha = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.strokeStyle = color;
  g.globalAlpha = alpha;
  g.lineWidth = 5;
  g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.stroke();
  g.lineWidth = 2;
  g.beginPath(); g.arc(128, 128, 96, 0, TAU); g.stroke();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100);
    g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,.75)');
  grd.addColorStop(0.55, 'rgba(0,0,0,.38)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}

export function makeRuneTexture(accent = '#d9b878') {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.translate(256, 256);
  g.strokeStyle = accent;
  g.globalAlpha = 0.9;
  g.lineWidth = 2;
  g.beginPath(); g.arc(0, 0, 232, 0, TAU); g.stroke();
  g.beginPath(); g.arc(0, 0, 210, 0, TAU); g.stroke();
  g.lineWidth = 1;
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * TAU;
    const r1 = i % 8 === 0 ? 188 : 202;
    const r2 = 210;
    g.beginPath();
    g.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    g.stroke();
  }
  // geometric sigils
  g.globalAlpha = 0.7;
  g.lineWidth = 1.4;
  for (let k = 0; k < 6; k++) {
    const a0 = (k / 6) * TAU;
    g.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = a0 + (i / 3) * TAU;
      const r = 120;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 0 && innerWidth < 1100);
    this.isMobile = mobile;
    this.dpr = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance', alpha: false, stencil: false });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = false;

    this.scene = new THREE.Scene();
    this.camera = null;
    this.scene.fog = new THREE.FogExp2(0x05060a, 0.018);
    this.camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 400);
    this.camera.add(new THREE.PointLight(0xffe8c8, 9, 34, 2));
    this.scene.add(this.camera);
    this.camBase = new THREE.Vector3(0, 10.2, 8.7);
    this.camTarget = new THREE.Vector3(0, 0, 0);
    this.camPos = new THREE.Vector3(0, 10.2, 8.7);
    this.focus = new THREE.Vector3(0, 0, 0);
    this.focusTarget = new THREE.Vector3(0, 0, 0);
    this.zoom = 1; this.zoomTarget = 1;
    this.lookY = 1.45; this.lookYTarget = 1.45;
    this.shakeAmt = 0; this.shakeT = 0; this.shakeDur = 0;
    this.shakeEnabled = true;
    this.time = 0;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.34, 0.4, 0.98);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.useBloom = true;

    this.glow = makeGlowTexture();
    this.shadowTex = makeShadowTexture();
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.pointerNDC = new THREE.Vector2(0, 0);
    this.pointerWorld = new THREE.Vector3();
    this.hasPointer = false;

    this.input = new Input(this);
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const aspect = w / h;
    const scale = aspect < 0.75 ? 2.05 : aspect < 1.0 ? 1.55 : aspect < 1.25 ? 1.18 : 1.0;
    this.camScale = scale;
    this.camBase.set(0, 10.2 * scale, 8.7 * scale);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1.0 ? 50 : 42;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w, h);
  }

  setBloom(v) { this.useBloom = v; }
  fadeOut(on) {
    const el = document.getElementById('fade');
    if (!el) return;
    if (on) el.classList.add('on');
    else setTimeout(() => el.classList.remove('on'), 80);
  }
  setShake(v) { this.shakeEnabled = v; }

  shake(amount = 0.4, dur = 0.28) {
    if (!this.shakeEnabled) return;
    this.shakeAmt = Math.max(this.shakeAmt, amount);
    this.shakeDur = Math.max(this.shakeDur, dur);
    this.shakeT = this.shakeDur;
  }

  updateCamera(dt, target) {
    if (target) {
      this.focusTarget.set(target.x, 0, target.z);
    }
    this.focus.x = damp(this.focus.x, this.focusTarget.x, 7, dt);
    this.focus.z = damp(this.focus.z, this.focusTarget.z, 7, dt);
    this.zoom = damp(this.zoom, this.zoomTarget, 3.2, dt);
    this.lookY = damp(this.lookY, this.lookYTarget, 3.0, dt);
    const base = this.camBase.clone().multiplyScalar(this.zoom);
    this.camPos.set(this.focus.x + base.x, base.y, this.focus.z + base.z);
    let sx = 0, sz = 0;
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = Math.max(0, this.shakeT / this.shakeDur) * this.shakeAmt;
      sx = (Math.random() - 0.5) * k;
      sz = (Math.random() - 0.5) * k;
      if (this.shakeT <= 0) this.shakeAmt = 0;
    }
    this.camera.position.set(this.camPos.x + sx, this.camPos.y, this.camPos.z + sz);
    this.camera.lookAt(this.focus.x + sx * 0.6, this.lookY, this.focus.z + sz * 0.6);
  }

  updatePointer() {
    if (!this.input.mouseActive) return;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    if (this.raycaster.ray.intersectPlane(this.groundPlane, this.pointerWorld)) this.hasPointer = true;
  }

  render() {
    if (this.useBloom) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}

export class Input {
  constructor(engine) {
    this.engine = engine;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseDown = false;
    this.mouseActive = false;
    this.joy = { x: 0, y: 0, active: false, id: null };
    this.attackPressed = false;
    this.dashPressed = false;
    this.tapUntil = {};
    this.enabled = false;
    const c = engine.canvas;

    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
      this.tapUntil[e.code] = performance.now() + 110;
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });

    c.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = c.getBoundingClientRect();
      engine.pointerNDC.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.mouseActive = true;
    });
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        if (e.clientX > innerWidth * 0.42) { this.mouseDown = true; this.attackPressed = true; }
        return;
      }
      if (e.button === 0) { this.mouseDown = true; this.attackPressed = true; }
    });
    addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') { this.mouseDown = false; return; }
      if (e.button === 0) this.mouseDown = false;
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());

    // 조이스틱
    const zone = document.getElementById('stick-zone');
    const base = document.getElementById('stick-base');
    const knob = document.getElementById('stick-knob');
    let ox = 0, oy = 0;
    const setStick = (x, y, show) => {
      base.style.left = x + 'px'; base.style.top = y + 'px';
      base.classList.toggle('on', show);
    };
    zone.addEventListener('pointerdown', (e) => {
      this.joy.id = e.pointerId; this.joy.active = true;
      ox = e.clientX; oy = e.clientY;
      setStick(ox, oy, true);
      knob.style.transform = 'translate(0px,0px)';
      zone.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    zone.addEventListener('pointermove', (e) => {
      if (!this.joy.active || e.pointerId !== this.joy.id) return;
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const len = Math.hypot(dx, dy) || 1;
      const max = 52;
      const k = Math.min(len, max) / len;
      dx *= k; dy *= k;
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      this.joy.x = dx / max; this.joy.y = dy / max;
      e.preventDefault();
    });
    const end = (e) => {
      if (e.pointerId !== this.joy.id) return;
      this.joy.active = false; this.joy.x = this.joy.y = 0; this.joy.id = null;
      setStick(0, 0, false);
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  down(code) { return this.keys.has(code) || (this.tapUntil[code] || 0) > performance.now(); }
  tapped(code) { return this.pressed.has(code); }
  consume() { this.pressed.clear(); this.attackPressed = false; this.dashPressed = false; }

  move() {
    let x = 0, z = 0;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    if (this.down('KeyW') || this.down('ArrowUp')) z -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) z += 1;
    if (this.joy.active) { x += this.joy.x; z += this.joy.y; }
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z, len: Math.min(len, 1) };
  }
}
