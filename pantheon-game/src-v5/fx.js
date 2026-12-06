import * as THREE from 'three';
import { TAU, rand, makeGlowTexture, clamp } from './engine.js';

const glowTex = () => {
  if (glowTex._t) return glowTex._t;
  glowTex._t = makeGlowTexture();
  return glowTex._t;
};

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;
    this.sparks = [];
    this.rings = [];
    this.telegraphs = [];
    this.projectiles = [];
    this.slashes = [];
    this.floaters = [];
    this.trails = [];
    this.spritePool = [];
    this.projPool = [];
    this.floaterLayer = document.getElementById('floaters');
    this.flashEl = document.createElement('div');
    this.flashEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;z-index:4;mix-blend-mode:screen;transition:opacity .12s;';
    document.getElementById('app').appendChild(this.flashEl);
    this.flashT = 0;
  }

  // ── 스프라이트 파티클 ──────────────────────────────────
  sprite(color, size, opacity = 1) {
    let s = this.spritePool.find((p) => !p.userData.active);
    if (!s) {
      const m = new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      s = new THREE.Sprite(m);
      s.userData.active = false;
      this.scene.add(s);
      this.spritePool.push(s);
    }
    s.material.color.setHex(color);
    s.material.opacity = opacity;
    s.userData.active = true;
    s.visible = true;
    s.scale.setScalar(size);
    return s;
  }

  spark(x, y, z, color, count = 8, speed = 6, life = 0.5, size = 0.5, gravity = 12) {
    for (let i = 0; i < count; i++) {
      const s = this.sprite(color, size * rand(0.6, 1.2));
      s.position.set(x, y, z);
      const a = rand(0, TAU), up = rand(-0.2, 1);
      const sp = speed * rand(0.4, 1);
      this.sparks.push({ s, vx: Math.cos(a) * sp, vy: up * sp, vz: Math.sin(a) * sp, life: life * rand(0.6, 1.2), maxLife: life, size, gravity, color });
    }
  }

  burst(x, z, color, count = 18, speed = 9, life = 0.7) {
    this.spark(x, 0.6, z, color, count, speed, life, 0.7, 9);
  }

  ring(x, z, color, radius = 4, dur = 0.45, y = 0.08) {
    const geo = new THREE.RingGeometry(0.965, 1, 72);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
    this.scene.add(m);
    this.rings.push({ m, t: 0, dur, radius, geo, mat });
  }

  slash(x, z, angle, color, radius = 2.6, arc = 1.7, dur = 0.22) {
    const geo = new THREE.RingGeometry(radius * 0.58, radius, 44, 1, -arc / 2, arc);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -angle;
    m.position.set(x, 0.9, z);
    this.scene.add(m);
    this.slashes.push({ m, t: 0, dur, geo, mat, scale: 1 });
  }

  beam(x, z, angle, length, width, color, dur = 0.35) {
    const geo = new THREE.PlaneGeometry(width, length);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -angle + Math.PI / 2;
    m.position.set(x + Math.sin(angle + Math.PI) * 0, 0.5, z);
    m.position.x += Math.cos(angle) * length / 2 - Math.cos(angle) * 0;
    m.position.z += Math.sin(angle) * length / 2;
    // 평면의 로컬 Y축이 길이 방향이 되도록 회전 보정
    m.rotation.z = -angle + Math.PI / 2;
    this.scene.add(m);
    this.slashes.push({ m, t: 0, dur, geo, mat, grow: true });
  }

  trail(x, z, color, size = 0.7, life = 0.35) {
    const s = this.sprite(color, size, .5);
    s.position.set(x + rand(-.2, .2), rand(.2, 1.4), z + rand(-.2, .2));
    this.sparks.push({ s, vx: 0, vy: 0.4, vz: 0, life, maxLife: life, size, gravity: 0, color });
  }

  // ── 바닥 경고 표시 ─────────────────────────────────────
  telegraphCircle(x, z, r, delay, color, onFire, opts = {}) {
    const g = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(r * 0.94, r, 64);
    const fillGeo = new THREE.CircleGeometry(r * 0.94, 48);
    const rm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const fm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .08, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const ring = new THREE.Mesh(ringGeo, rm);
    const fill = new THREE.Mesh(fillGeo, fm);
    ring.rotation.x = fill.rotation.x = -Math.PI / 2;
    g.add(ring); g.add(fill);
    g.position.set(x, 0.09, z);
    this.scene.add(g);
    const obj = {
      type: 'circle', x, z, r, delay, t: 0, group: g, rm, fm, ringGeo, fillGeo, onFire, fired: false,
      cancel() { this.dead = true; },
    };
    this.telegraphs.push(obj);
    return obj;
  }

  telegraphCone(x, z, angle, radius, spread, delay, color, onFire) {
    const g = new THREE.Group();
    const geo = new THREE.CircleGeometry(radius, 32, -spread / 2, spread);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .2, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat);
    g.add(m);
    const edgeGeo = new THREE.RingGeometry(radius * 0.96, radius, 32, 1, -spread / 2, spread);
    edgeGeo.rotateX(-Math.PI / 2);
    const em = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    g.add(new THREE.Mesh(edgeGeo, em));
    g.position.set(x, 0.09, z);
    g.rotation.y = -angle;
    this.scene.add(g);
    const obj = { type: 'cone', x, z, angle, r: radius, spread, delay, t: 0, group: g, mat, em, geo, edgeGeo, onFire, fired: false, cancel() { this.dead = true; } };
    this.telegraphs.push(obj);
    return obj;
  }

  telegraphLine(x, z, angle, length, width, delay, color, onFire) {
    const g = new THREE.Group();
    const geo = new THREE.PlaneGeometry(width, length);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0, -length / 2);
    g.add(m);
    g.position.set(x, 0.09, z);
    g.rotation.y = -angle + Math.PI / 2;
    this.scene.add(g);
    const obj = { type: 'line', x, z, angle, length, width, delay, t: 0, group: g, mat, geo, onFire, fired: false, cancel() { this.dead = true; } };
    this.telegraphs.push(obj);
    return obj;
  }

  // ── 투사체 ────────────────────────────────────────────
  projectile(o) {
    let p = this.projPool.find((x) => !x.active);
    if (!p) {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffffff, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      halo.scale.setScalar(3.4);
      mesh.add(halo);
      p = { mesh, halo, active: false };
      this.scene.add(mesh);
      this.projPool.push(p);
    }
    p.active = true;
    p.mesh.visible = true;
    p.mesh.position.set(o.x, o.y ?? 1.2, o.z);
    p.mesh.material.color.setHex(o.color);
    p.halo.material.color.setHex(o.color);
    p.mesh.scale.setScalar(o.size ?? 0.22);
    p.vx = Math.cos(o.angle) * o.speed;
    p.vz = Math.sin(o.angle) * o.speed;
    p.life = o.life ?? 3.5;
    p.damage = o.damage ?? 10;
    p.radius = o.radius ?? 0.7;
    p.team = o.team ?? 'enemy';
    p.homing = o.homing ?? 0;
    p.target = o.target ?? null;
    p.color = o.color;
    p.onHit = o.onHit ?? null;
    p.pierce = o.pierce ?? 0;
    p.y = o.y ?? 1.2;
    p.hitSet = new Set();
    this.projectiles.push(p);
    return p;
  }

  // ── 데미지 숫자 ────────────────────────────────────────
  damage(worldPos, text, cls = '') {
    if (!this.damageEnabled) return;
    let el = this.floaterPool?.find((f) => !f.active);
    if (!el) {
      el = document.createElement('div');
      el.className = 'floater';
      this.floaterLayer.appendChild(el);
      if (!this.floaterPool) this.floaterPool = [];
      this.floaterPool.push(el);
      el._obj = null;
    }
    el.textContent = text;
    el.className = 'floater ' + cls;
    el.style.opacity = '1';
    el._active = true;
    el._t = 0;
    el._pos = worldPos.clone();
    el._vy = 1.6 + Math.random() * 0.6;
    el._dx = (Math.random() - 0.5) * 40;
    this.floaters.push(el);
  }

  screenFlash(color = '#ffffff', strength = 0.4) {
    this.flashEl.style.background = color;
    this.flashEl.style.opacity = String(strength);
    this.flashT = 0.18;
  }

  // ── 업데이트 ──────────────────────────────────────────
  update(dt, camera) {
    this.time += dt;
    // sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) { p.s.userData.active = false; p.s.visible = false; this.sparks.splice(i, 1); continue; }
      p.vy -= p.gravity * dt;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      p.s.position.z += p.vz * dt;
      if (p.s.position.y < 0.05) { p.s.position.y = 0.05; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; }
      const k = p.life / p.maxLife;
      p.s.material.opacity = 0.9 * k;
      p.s.scale.setScalar(p.size * (0.5 + k * 0.8));
    }
    // rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      const k = r.t / r.dur;
      if (k >= 1) { this.scene.remove(r.m); r.geo.dispose(); r.mat.dispose(); this.rings.splice(i, 1); continue; }
      r.m.scale.setScalar(1 + k * r.radius);
      r.mat.opacity = 0.6 * (1 - k);
    }
    // slashes
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.t += dt;
      const k = s.t / s.dur;
      if (k >= 1) { this.scene.remove(s.m); s.geo.dispose(); s.mat.dispose(); this.slashes.splice(i, 1); continue; }
      s.mat.opacity = 0.5 * (1 - k);
      if (s.grow) s.m.scale.set(1 + k * 0.2, 1 + k * 0.15, 1);
    }
    // telegraphs
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      if (tg.dead) { this.scene.remove(tg.group); this.disposeTelegraph(tg); this.telegraphs.splice(i, 1); continue; }
      tg.t += dt;
      const k = clamp(tg.t / tg.delay, 0, 1);
      if (tg.type === 'circle') {
        tg.rm.opacity = 0.32 + Math.sin(this.time * 18) * 0.14;
        tg.fm.opacity = 0.05 + k * 0.16;
      } else if (tg.type === 'cone') {
        tg.mat.opacity = 0.08 + k * 0.2;
        tg.em.opacity = 0.36 + Math.sin(this.time * 20) * 0.16;
      } else if (tg.type === 'line') {
        tg.mat.opacity = 0.1 + k * 0.24;
      }
      if (k >= 1 && !tg.fired) {
        tg.fired = true;
        if (tg.onFire) tg.onFire(tg);
        if (tg.type === 'circle') this.ring(tg.x, tg.z, tg.rm.color.getHex(), tg.r, 0.35);
      }
      if (tg.fired) {
        tg.t += dt * 2;
        if (tg.t > tg.delay + 0.28) {
          this.scene.remove(tg.group); this.disposeTelegraph(tg); this.telegraphs.splice(i, 1);
        }
      }
    }
    // projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.active) { this.projectiles.splice(i, 1); continue; }
      p.life -= dt;
      if (p.homing && p.target && p.target.alive) {
        const dx = p.target.x - p.mesh.position.x, dz = p.target.z - p.mesh.position.z;
        const want = Math.atan2(dz, dx);
        const cur = Math.atan2(p.vz, p.vx);
        let diff = ((want - cur + Math.PI * 3) % TAU) - Math.PI;
        const na = cur + clamp(diff, -p.homing * dt, p.homing * dt);
        const sp = Math.hypot(p.vx, p.vz);
        p.vx = Math.cos(na) * sp; p.vz = Math.sin(na) * sp;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.position.y = p.y + Math.sin(this.time * 8 + i) * 0.05;
      if (p.life <= 0 || Math.hypot(p.mesh.position.x, p.mesh.position.z) > 34) {
        this.killProjectile(p); continue;
      }
      // 잔불
      if (Math.random() < 0.5) {
        const s = this.sprite(p.color, 0.5, 0.35);
        s.position.copy(p.mesh.position);
        this.sparks.push({ s, vx: 0, vy: 0, vz: 0, life: 0.18, maxLife: 0.18, size: 0.5, gravity: 0, color: p.color });
      }
    }
    // floaters
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const el = this.floaters[i];
      el._t += dt;
      const k = el._t / 0.9;
      if (k >= 1) { el.style.opacity = '0'; el._active = false; this.floaters.splice(i, 1); continue; }
      el._pos.y += el._vy * dt;
      const v = el._pos.clone().project(camera);
      const x = (v.x * 0.5 + 0.5) * innerWidth + el._dx * k;
      const y = (-v.y * 0.5 + 0.5) * innerHeight;
      el.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${1 + (1 - k) * 0.15})`;
      el.style.opacity = String(k < 0.7 ? 1 : (1 - (k - 0.7) / 0.3));
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      this.flashEl.style.opacity = String(Math.max(0, this.flashT / 0.18) * 0.5);
    }
  }

  disposeTelegraph(tg) {
    [tg.ringGeo, tg.fillGeo, tg.geo, tg.edgeGeo].forEach((g) => g && g.dispose && g.dispose());
    [tg.rm, tg.fm, tg.mat, tg.em].forEach((m) => m && m.dispose && m.dispose());
  }

  killProjectile(p) {
    p.active = false;
    p.mesh.visible = false;
  }

  clear() {
    this.sparks.forEach((p) => { p.s.visible = false; p.s.userData.active = false; });
    this.sparks.length = 0;
    this.rings.forEach((r) => { this.scene.remove(r.m); r.geo.dispose(); r.mat.dispose(); });
    this.rings.length = 0;
    this.slashes.forEach((s) => { this.scene.remove(s.m); s.geo.dispose(); s.mat.dispose(); });
    this.slashes.length = 0;
    this.telegraphs.forEach((t) => { this.scene.remove(t.group); this.disposeTelegraph(t); });
    this.telegraphs.length = 0;
    this.projectiles.forEach((p) => this.killProjectile(p));
    this.projectiles.length = 0;
    this.floaters.forEach((f) => { f.style.opacity = '0'; f._active = false; });
    this.floaters.length = 0;
    if (this.floaterPool) this.floaterPool.forEach((f) => { f.style.opacity = '0'; f._active = false; });
  }
}
