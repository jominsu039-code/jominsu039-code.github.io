import * as THREE from 'three';
import { makeRuneTexture } from './engine.js';

export class TitleScene {
  constructor(scene, realm) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.disposables = [];
    const accent = new THREE.Color(realm.accent);
    const stone = new THREE.MeshStandardMaterial({ color: 0x3a3546, roughness: .82, metalness: .18, flatShading: true });
    const gold = new THREE.MeshStandardMaterial({ color: 0xb08a44, emissive: 0x6a4a12, emissiveIntensity: 1.3, metalness: .9, roughness: .3, flatShading: true });
    this.disposables.push(stone, gold);

    // ── 제단 계단 ──
    for (let i = 0; i < 4; i++) {
      const g = new THREE.CylinderGeometry(6.2 - i * 1.15, 6.5 - i * 1.15, 0.4, 8);
      const m = new THREE.Mesh(g, stone);
      m.position.y = 0.2 + i * 0.4;
      m.rotation.y = i * 0.1;
      this.group.add(m);
      this.disposables.push(g);
    }
    // 중앙 발광 룬
    const runeMat = new THREE.MeshBasicMaterial({ map: makeRuneTexture('#d9b878'), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), runeMat);
    rune.rotation.x = -Math.PI / 2; rune.position.y = 1.63;
    this.group.add(rune);
    this.disposables.push(rune.geometry, runeMat);

    // ── 거대 고리 ──
    this.ring = new THREE.Group();
    this.ring.position.y = 4.4;
    this.group.add(this.ring);
    const torus = (r, t, col, op) => {
      const g = new THREE.TorusGeometry(r, t, 6, 96);
      const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });
      const mesh = new THREE.Mesh(g, m);
      this.disposables.push(g, m);
      return mesh;
    };
    const r1 = torus(3.9, 0.05, accent, .8); r1.rotation.x = Math.PI / 2; this.ring.add(r1);
    const r2 = torus(3.1, 0.02, 0xd9b878, .6); r2.rotation.x = 1.4; r2.rotation.z = .3; this.ring.add(r2);
    const r3 = torus(4.6, 0.012, 0xd9b878, .35); r3.rotation.x = 1.1; r3.rotation.z = -.4; this.ring.add(r3);

    // ── 떠 있는 문양 파편 ──
    this.masks = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3;
      const r = 4.2 + (i % 3) * 0.9;
      const holder = new THREE.Group();
      const baseY = 2.6 + (i % 6) * 0.55;
      holder.position.set(Math.cos(a) * r, baseY, Math.sin(a) * r);
      holder.lookAt(0, baseY, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5 + (i % 3) * 0.2, 0.06), gold);
      holder.add(bar);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex(), color: i % 2 ? 0xd9b878 : realm.accent, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      glow.scale.setScalar(1.4);
      holder.add(glow);
      this.group.add(holder);
      this.masks.push({ holder, baseY, phase: i * 1.1, halo: glow });
      this.disposables.push(bar.geometry);
    }

    // ── 달 ──
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex(), color: 0xffe6b8, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.moon.scale.setScalar(64);
    this.moon.position.set(-34, 30, -78);
    this.group.add(this.moon);

    // ── 불씨 ──
    this.embers = [];
    for (let i = 0; i < 46; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex(), color: i % 3 ? 0xd9b878 : realm.accent, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 13;
      s.position.set(Math.cos(a) * r, 0.4 + Math.random() * 8, Math.sin(a) * r);
      s.scale.setScalar(0.1 + Math.random() * 0.22);
      this.group.add(s);
      this.embers.push({ s, speed: 0.15 + Math.random() * 0.4, phase: Math.random() * 6 });
    }

    // ── 빛 ──
    const amb = new THREE.AmbientLight(0x6a6a90, 0.55);
    this.group.add(amb);
    const key = new THREE.DirectionalLight(0xffe0b0, 2.2);
    key.position.set(-10, 16, 10);
    this.group.add(key);
    const rim = new THREE.DirectionalLight(realm.accent, 2.4);
    rim.position.set(8, 8, -14);
    this.group.add(rim);
    const p1 = new THREE.PointLight(accent, 70, 46, 2);
    p1.position.set(0, 6.5, 0);
    this.group.add(p1);
    const p2 = new THREE.PointLight(0xffcf8a, 30, 34, 2);
    p2.position.set(-7, 3, 6);
    this.group.add(p2);
    this.t = 0;
  }

  glowTex() {
    if (this._gt) return this._gt;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(.35, 'rgba(255,255,255,.42)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    this._gt = new THREE.CanvasTexture(c);
    this._gt.colorSpace = THREE.SRGBColorSpace;
    return this._gt;
  }

  update(dt, t, camera) {
    this.t = t;
    this.ring.rotation.y = t * 0.2;
    this.ring.rotation.z = Math.sin(t * 0.3) * 0.05;
    this.ring.position.y = 4.4 + Math.sin(t * 0.6) * 0.12;
    this.masks.forEach((m, i) => {
      m.holder.position.y = m.baseY + Math.sin(t * 0.6 + m.phase) * 0.24;
      m.halo.material.opacity = .4 + Math.sin(t * 1.2 + i) * .12;
    });
    this.embers.forEach((e) => {
      e.s.position.y += e.speed * dt;
      if (e.s.position.y > 10) e.s.position.y = 0.3;
      e.s.material.opacity = .25 + Math.sin(t * 2 + e.phase) * .15;
    });
    const a = t * 0.05;
    camera.position.set(Math.cos(a) * 24.5, 9.6 + Math.sin(t * 0.18) * 0.4, Math.sin(a) * 24.5);
    camera.lookAt(0, 4.2, 0);
  }

  dispose() {
    this.scene.remove(this.group);
    this.disposables.forEach((d) => { try { d.dispose && d.dispose(); } catch (e) {} });
    this.group.traverse((o) => { if (o.material && o.material.map && o.material.map.dispose) o.material.map.dispose(); });
  }
}
