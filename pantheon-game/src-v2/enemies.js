import * as THREE from 'three';
import { buildRig } from './rigs.js';
import { clamp, damp, dist2, TAU, rand, pick, lerp } from './engine.js';

const ELEM_COLOR = { thunder: 0x8fb4ff, frost: 0x9ef0ff, solar: 0xffcf6a, earth: 0xd9a45b, storm: 0xa88bff, water: 0x54e0cb, void: 0xd8cff0 };

export class Enemy {
  constructor(g, def, id) {
    this.g = g; this.def = def; this.id = id;
    this.x = 0; this.z = 0;
    this.alive = true;
    this.deadT = 0;
    this.radius = (def.rig === 'brute' ? 0.95 : def.rig === 'beast' ? 0.7 : 0.62) * (def.scale || 1);
    this.scale = def.scale || 1;
    this.kind = def.kind || 'grunt';
    this.speed = def.speed || 3;
    this.dmg = def.dmg || 8;
    const asc = g.run ? g.run.ascension : 0;
    const realmScale = 1 + g.realmIndex * 0.06;
    this.maxHp = Math.round(def.hp * realmScale * (1 + asc * 0.16));
    this.hp = this.maxHp;
    this.rig = buildRig(def.rig === 'serpent' ? 'serpentSmall' : def.rig, def);
    this.mesh = this.rig.group;
    this.headY = this.rig.headY;
    g.scene.add(this.mesh);
    this.state = 'chase';
    this.stateT = 0;
    this.atkCd = rand(0.6, 1.8);
    this.stunT = 0;
    this.slowT = 0; this.slowAmt = 1;
    this.bleedT = 0; this.bleedDps = 0; this.bleedTick = 0;
    this.kb = new THREE.Vector3();
    this.hurtT = 0;
    this.atkAnim = 0;
    this.seed = rand(0, 10);
    this.moveAmt = 0;
    this.facing = 0;
    this.chargeDir = 0;
    this.chargeT = 0;
    this.touchCd = 0;
    this.pref = this.kind === 'ranged' ? rand(8, 11) : this.kind === 'charger' ? 6 : 1.7;
  }

  update(dt) {
    if (!this.alive) { this.deadT += dt; this.mesh.scale.multiplyScalar(1 - dt * 2.2); this.mesh.position.y += dt * 0.6; if (this.mesh.scale.x < 0.02) this.mesh.visible = false; return; }
    const g = this.g, p = g.player;
    this.stateT += dt;
    this.atkCd -= dt;
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.atkAnim = Math.max(0, this.atkAnim - dt * 3);
    this.bleedT -= dt;
    if (this.bleedT > 0) {
      this.bleedTick -= dt;
      if (this.bleedTick <= 0) {
        this.bleedTick = 1;
        this.hp -= this.bleedDps;
        g.fx.damage(new THREE.Vector3(this.x, this.headY * 0.8, this.z), String(Math.round(this.bleedDps)), 'weak');
        if (this.hp <= 0) { this.die(); return; }
      }
    }
    if (this.slowT > 0) { this.slowT -= dt; } else this.slowAmt = 1;
    if (this.stunT > 0) {
      this.stunT -= dt;
      this.moveAmt = damp(this.moveAmt, 0, 10, dt);
      this.animate(dt, 0);
      return;
    }
    if (!p || p.dead) { this.animate(dt, 0); return; }
    const dx = p.x - this.x, dz = p.z - this.z;
    const d = Math.hypot(dx, dz) || 1;
    const ang = Math.atan2(dz, dx);
    this.facing = ang;
    let move = 0;
    let sp = this.speed * this.slowAmt;

    if (this.chargeT > 0) {
      this.chargeT -= dt;
      this.x += Math.cos(this.chargeDir) * 22 * dt;
      this.z += Math.sin(this.chargeDir) * 22 * dt;
      g.fx.trail(this.x, this.z, this.def.eye || 0xffffff, 0.6, 0.2);
      if (d < 1.6 + this.radius) g.hurtPlayer(this.dmg * 1.1, this);
      move = 1;
    } else if (this.kind === 'charger') {
      if (this.state === 'chase') {
        if (d > 9) { this.x += (dx / d) * sp * dt; this.z += (dz / d) * sp * dt; move = 1; }
        else if (this.atkCd <= 0) { this.state = 'windup'; this.stateT = 0; this.atkAnim = 1; this.telegraph = this.makeChargeTell(ang); }
      } else if (this.state === 'windup') {
        if (this.stateT > 0.65) {
          this.state = 'chase'; this.atkCd = 2.4; this.chargeT = 0.42; this.chargeDir = ang;
          g.sound.sfx('dash');
        }
      }
    } else if (this.kind === 'ranged') {
      if (d > this.pref + 1.5) { this.x += (dx / d) * sp * dt; this.z += (dz / d) * sp * dt; move = 1; }
      else if (d < this.pref - 2) { this.x -= (dx / d) * sp * 0.8 * dt; this.z -= (dz / d) * sp * 0.8 * dt; move = 1; }
      if (this.atkCd <= 0 && d < 15) {
        this.atkCd = 2.6; this.atkAnim = 1;
        this.state = 'windup';
        g.schedule(0.55, () => {
          if (!this.alive) return;
          g.sound.sfx('cast');
          g.fx.projectile({ x: this.x, z: this.z, y: this.headY * 0.7, angle: Math.atan2(g.player.z - this.z, g.player.x - this.x), speed: 11, life: 3, damage: this.dmg, color: this.def.eye || 0xffaa66, team: 'enemy', size: 0.24 });
        });
      }
    } else if (this.kind === 'brute') {
      if (d > 3.2) { this.x += (dx / d) * sp * dt; this.z += (dz / d) * sp * dt; move = 1; }
      if (this.atkCd <= 0 && d < 4.2) {
        this.atkCd = 2.8; this.atkAnim = 1;
        g.fx.telegraphCircle(this.x, this.z, 4.2, 0.85, this.def.eye || 0xff8844, () => {
          g.sound.sfx('heavy'); g.engine.shake(0.5, 0.3);
          g.fx.ring(this.x, this.z, this.def.eye || 0xff8844, 4.2, 0.4);
          if (dist2(g.player, this) < 4.2 * 4.2) g.hurtPlayer(this.dmg * 1.3, this);
        });
      }
    } else if (this.kind === 'flyer') {
      const target = this.pref;
      if (Math.abs(d - target) > 1.2) { const sgn = d > target ? 1 : -1; this.x += (dx / d) * sp * sgn * dt; this.z += (dz / d) * sp * sgn * dt; move = 1; }
      this.x += Math.cos(g.time * 1.2 + this.seed) * 1.2 * dt;
      this.z += Math.sin(g.time * 1.2 + this.seed) * 1.2 * dt;
      if (this.atkCd <= 0 && d < 14) {
        this.atkCd = 2.4; this.atkAnim = 1;
        g.schedule(0.5, () => {
          if (!this.alive) return;
          g.fx.projectile({ x: this.x, z: this.z, y: 1.6, angle: Math.atan2(g.player.z - this.z, g.player.x - this.x), speed: 10, life: 3, damage: this.dmg, color: this.def.eye || 0xffaa66, team: 'enemy', size: 0.22 });
          g.sound.sfx('cast');
        });
      }
    } else {
      // grunt
      if (d > 1.9) { this.x += (dx / d) * sp * dt; this.z += (dz / d) * sp * dt; move = 1; }
      if (this.atkCd <= 0 && d < 2.4) {
        this.atkCd = 1.9; this.atkAnim = 1;
        g.schedule(0.35, () => {
          if (!this.alive || g.player.dead) return;
          if (dist2(g.player, this) < 3.2 * 3.2) {
            g.hurtPlayer(this.dmg, this);
            g.fx.slash(this.x, this.z, this.facing, 0xffaa66, 2.2, 1.4, 0.18);
            g.sound.sfx('hit');
          }
        });
      }
    }
    // 넉백
    if (this.kb.lengthSq() > 0.001) {
      this.x += this.kb.x * dt; this.z += this.kb.z * dt;
      this.kb.multiplyScalar(1 - Math.min(1, dt * 9));
    }
    // 플레이어와 겹치지 않게
    if (p && !p.dead) {
      const pdx = this.x - p.x, pdz = this.z - p.z;
      const pd = Math.hypot(pdx, pdz);
      const minP = this.radius + 0.6;
      if (pd < minP && pd > 0.001) {
        this.x += (pdx / pd) * (minP - pd);
        this.z += (pdz / pd) * (minP - pd);
      }
    }
    // 분리
    for (const o of g.enemies) {
      if (o === this || !o.alive) continue;
      const ddx = this.x - o.x, ddz = this.z - o.z;
      const dd = Math.hypot(ddx, ddz);
      const minD = this.radius + o.radius;
      if (dd < minD && dd > 0.001) {
        const push = (minD - dd) * 0.5;
        this.x += (ddx / dd) * push; this.z += (ddz / dd) * push;
      }
    }
    const r = Math.hypot(this.x, this.z);
    if (r > g.arenaR + 1) { this.x = (this.x / r) * (g.arenaR + 1); this.z = (this.z / r) * (g.arenaR + 1); }
    this.moveAmt = damp(this.moveAmt, move, 9, dt);
    this.animate(dt, move);
  }

  makeChargeTell(ang) {
    const g = this.g;
    return g.fx.telegraphLine(this.x, this.z, ang, 14, 2.2, 0.62, this.def.eye || 0xff8844, () => {
      g.sound.sfx('warn');
    });
  }

  animate(dt, move) {
    this.mesh.position.set(this.x, 0, this.z);
    this.mesh.rotation.y = -this.facing + Math.PI / 2;
    this.rig.update(dt, this.g.time, { moving: move, atk: this.atkAnim, hurt: this.hurtT, seed: this.seed, phase: this.g.boss ? this.g.boss.phase : 1 });
  }

  hurt(dmg, opts) {
    if (!this.alive) return;
    this.hp -= dmg;
    this.hurtT = 0.22;
    this.x += Math.cos(this.facing + Math.PI) * 0.05;
    this.z += Math.sin(this.facing + Math.PI) * 0.05;
    if (this.hp <= 0) this.die();
    else this.g.sound.sfx('hit');
  }

  applyBleed(dps) { this.bleedDps = dps; this.bleedT = 3; this.bleedTick = 1; }
  stun(t) { this.stunT = Math.max(this.stunT, t); this.atkAnim = 0; }
  slow(t, amt) { this.slowT = Math.max(this.slowT, t); this.slowAmt = Math.min(this.slowAmt, amt); }
  knockback(fx, fz, force) {
    const dx = this.x - fx, dz = this.z - fz;
    const d = Math.hypot(dx, dz) || 1;
    this.kb.set((dx / d) * force, 0, (dz / d) * force);
  }

  die() {
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    this.deadT = 0;
    const g = this.g;
    g.fx.burst(this.x, this.z, this.def.eye || 0xffffff, 16, 8, 0.7);
    g.fx.ring(this.x, this.z, this.def.eye || 0xffffff, 1.8, 0.35);
    g.stats.kills++;
    g.gainMemory(this.kind === 'brute' ? 4 : 2);
    g.player && g.player.onKill();
    g.gainUlt(2.5);
    g.sound.sfx('heal');
    g.combo++;
    g.comboTimer = 2.6;
    g.ui.combo(g.combo);
  }

  dispose() {
    this.g.scene.remove(this.mesh);
  }
}

// ── 보스 ───────────────────────────────────────────────────
export class Boss {
  constructor(g, def, realm, realmIndex) {
    this.g = g; this.def = def; this.realm = realm;
    this.x = 0; this.z = -6;
    this.alive = true;
    this.radius = def.rig === 'tiamat' ? 3.2 : def.rig === 'serpent' ? 1.6 : 2.1;
    this.scale = def.scale || 1;
    this.headY = 3.5;
    const asc = g.run ? g.run.ascension : 0;
    this.maxHp = Math.round(def.hp * (1 + asc * 0.22));
    this.hp = this.maxHp;
    this.phase = 1;
    this.stagger = 0;
    this.staggerT = 0;
    this.state = 'rise';
    this.stateT = 0;
    this.atkCd = 1.6;
    this.patternIndex = -1;
    this.rig = buildRig(def.rig, def);
    this.mesh = this.rig.group;
    this.headY = this.rig.headY;
    this.mesh.position.set(this.x, 0, this.z);
    g.scene.add(this.mesh);
    const bl = new THREE.PointLight(def.eye || 0xffffff, 26, 16, 2);
    bl.position.set(0, 3.2, 0);
    this.mesh.add(bl);
    this.facing = 0;
    this.hurtT = 0;
    this.atkAnim = 0;
    this.serpent = def.rig === 'serpent';
    this.headX = 0; this.headZ = -6; this.heading = 0;
    this.orbit = 0;
    this.deadT = 0;
    this.touchCd = 0;
    this.invuln = 1.2;
    this.summoned = 0;
    this.patterns = (BOSS_PATTERNS[def.id] || BOSS_PATTERNS.hades)(this);
  }

  update(dt) {
    const g = this.g, p = g.player;
    this.stateT += dt;
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.atkAnim = Math.max(0, this.atkAnim - dt * 2.2);
    this.invuln = Math.max(0, this.invuln - dt);
    this.touchCd = Math.max(0, this.touchCd - dt);
    if (!this.alive) {
      this.deadT += dt;
      this.mesh.scale.multiplyScalar(1 - dt * 1.1);
      this.mesh.position.y += dt * 0.4;
      if (this.mesh.scale.x < 0.02) this.mesh.visible = false;
      return;
    }
    if (this.state === 'rise') {
      this.mesh.position.y = -3 + Math.min(3, this.stateT * 2.2);
      if (this.stateT > 1.5) { this.state = 'idle'; this.stateT = 0; }
      return;
    }
    if (this.staggerT > 0) {
      this.staggerT -= dt;
      this.atkAnim = 0;
      if (this.staggerT <= 0) { this.stagger = 0; this.invuln = 0.4; }
      this.mesh.position.set(this.x + Math.sin(g.time * 40) * 0.05, 0, this.z);
      return;
    }
    if (this.state === 'transition') {
      if (this.stateT > 1.8) { this.state = 'idle'; this.stateT = 0; this.atkCd = 0.6; }
      this.animate(dt, 0);
      return;
    }
    if (!p || p.dead) { this.animate(dt, 0); return; }

    const dx = p.x - this.x, dz = p.z - this.z;
    const d = Math.hypot(dx, dz) || 1;
    this.facing = Math.atan2(dz, dx);

    if (this.serpent) {
      // 머리가 플레이어를 선회
      this.orbit += dt * 0.5;
      const targetR = 8.5;
      const wantX = p.x + Math.cos(this.orbit) * targetR;
      const wantZ = p.z + Math.sin(this.orbit) * targetR;
      this.headX = damp(this.headX, wantX, 1.4, dt);
      this.headZ = damp(this.headZ, wantZ, 1.4, dt);
      this.x = this.headX; this.z = this.headZ;
      this.heading = Math.atan2(p.z - this.headZ, p.x - this.headX);
      this.animate(dt, 1);
    } else {
      // 플레이어와 거리 유지
      const want = this.def.rig === 'chiu' ? 5.5 : 7.5;
      const sp = this.def.rig === 'chiu' ? 4.2 : 2.3;
      if (d > want + 1) { this.x += (dx / d) * sp * dt; this.z += (dz / d) * sp * dt; }
      else if (d < want - 2.5) { this.x -= (dx / d) * sp * 0.7 * dt; this.z -= (dz / d) * sp * 0.7 * dt; }
      this.x = clamp(this.x, -g.arenaR, g.arenaR);
      this.z = clamp(this.z, -g.arenaR, g.arenaR);
      this.mesh.position.set(this.x, 0, this.z);
      this.mesh.rotation.y = -this.facing + Math.PI / 2;
      this.animate(dt, 1);
    }

    // 접촉 피해
    if (this.touchCd <= 0 && d < this.radius + 1.0) {
      this.touchCd = 1.0;
      g.hurtPlayer(this.def.dmg * 0.7, this);
    }

    // 패턴
    if (this.atkCd > 0) { this.atkCd -= dt; }
    else if (this.state === 'idle') {
      this.castNext();
    }
  }

  animate(dt, moving) {
    this.rig.update(dt, this.g.time, {
      moving, atk: this.atkAnim, hurt: this.hurtT, phase: this.phase,
      hx: this.headX, hz: this.headZ, heading: this.heading,
    });
  }

  castNext() {
    if (!this.patterns || !this.patterns.length) { this.atkCd = 2; return; }
    let idx = Math.floor(Math.random() * this.patterns.length);
    if (idx === this.patternIndex && this.patterns.length > 1) idx = (idx + 1) % this.patterns.length;
    this.patternIndex = idx;
    const pattern = this.patterns[idx];
    this.atkAnim = 1;
    this.atkCd = 1.2 + Math.random() * 0.8;
    try { pattern(this); } catch (e) { console.error(e); }
  }

  // 패턴 헬퍼
  aim() {
    const p = this.g.player;
    return Math.atan2(p.z - this.z, p.x - this.x);
  }
  playerPos() { return this.g.player; }

  circle(x, z, r, delay, dmg, color, onDone) {
    const g = this.g;
    return g.fx.telegraphCircle(x, z, r, delay, color, () => {
      g.sound.sfx('explode');
      g.engine.shake(0.4, 0.3);
      g.fx.burst(x, z, color, 16, 9, 0.6);
      if (dist2(g.player, { x, z }) < (r + 0.5) ** 2) g.hurtPlayer(dmg, this);
      if (onDone) onDone();
    });
  }
  cone(x, z, angle, range, spread, delay, dmg, color) {
    const g = this.g;
    g.fx.telegraphCone(x, z, angle, range, spread, delay, color, () => {
      g.sound.sfx('heavy');
      g.engine.shake(0.45, 0.3);
      g.fx.slash(x, z, angle, color, range * 0.95, spread, 0.3);
      const p = g.player;
      const d = Math.hypot(p.x - x, p.z - z);
      const a = Math.atan2(p.z - z, p.x - x);
      let diff = Math.abs(((a - angle + Math.PI * 3) % TAU) - Math.PI);
      if (d < range + 0.6 && diff < spread / 2) g.hurtPlayer(dmg, this);
    });
  }
  line(x, z, angle, length, width, delay, dmg, color) {
    const g = this.g;
    g.fx.telegraphLine(x, z, angle, length, width, delay, color, () => {
      g.sound.sfx('beam');
      g.engine.shake(0.5, 0.35);
      g.fx.beam(x + Math.cos(angle) * length / 2, z + Math.sin(angle) * length / 2, angle, length, width, color, 0.4);
      const p = g.player;
      const dx = p.x - x, dz = p.z - z;
      const proj = dx * Math.cos(angle) + dz * Math.sin(angle);
      const perp = Math.abs(-dx * Math.sin(angle) + dz * Math.cos(angle));
      if (proj > 0 && proj < length && perp < width / 2 + 0.55) g.hurtPlayer(dmg, this);
    });
  }
  manyCircles(n, r, delay, dmg, color, atPlayer = 0.4) {
    const g = this.g;
    for (let i = 0; i < n; i++) {
      let x, z;
      if (Math.random() < atPlayer) { x = g.player.x + rand(-3, 3); z = g.player.z + rand(-3, 3); }
      else { const a = rand(0, TAU), rr = rand(4, 20); x = Math.cos(a) * rr; z = Math.sin(a) * rr; }
      this.circle(x, z, r, delay + i * 0.12, dmg, color);
    }
  }
  summon(count, typeId) {
    const g = this.g;
    const def = this.realm.enemies[typeId];
    if (!def) return;
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU), r = rand(4, 8);
      const e = new Enemy(g, def, typeId);
      e.x = this.x + Math.cos(a) * r; e.z = this.z + Math.sin(a) * r;
      e.hp = Math.round(e.maxHp * 0.8); e.maxHp = e.hp;
      g.enemies.push(e);
      g.portal(e.x, e.z, def.eye || 0xffffff);
    }
  }

  hurt(dmg) {
    if (!this.alive) return;
    if (this.invuln > 0) return;
    const mult = this.staggerT > 0 ? 1.45 : 1;
    this.hp -= dmg * mult;
    this.hurtT = 0.18;
    if (this.phase === 1 && this.hp < this.maxHp * 0.55) this.enterPhase2();
    if (this.hp <= 0) this.die();
  }

  enterPhase2() {
    const g = this.g;
    this.phase = 2;
    this.state = 'transition';
    this.stateT = 0;
    this.invuln = 2.0;
    this.atkCd = 2;
    g.sound.sfx('roar');
    g.engine.shake(1.0, 0.9);
    g.fx.screenFlash(this.realm.accentCss, 0.35);
    g.fx.ring(this.x, this.z, this.realm.accent, 14, 1.0);
    g.ui.phaseChange(this);
    this.patterns = (BOSS_PATTERNS[this.def.id + '_p2'] || BOSS_PATTERNS[this.def.id] || (() => []))(this);
    // 페이즈2 진입 시 잠깐 정화
    g.enemyTargetsNear(this.x, this.z, 9).forEach((e) => { if (e !== this) e.stun(1.5); });
  }

  die() {
    if (!this.alive) return;
    this.alive = false;
    this.deadT = 0;
    this.hp = 0;
    const g = this.g;
    g.fx.burst(this.x, this.z, this.realm.accent, 60, 14, 1.6);
    g.engine.shake(1.2, 1.2);
    g.onBossDeath(this);
  }

  dispose() { this.g.scene.remove(this.mesh); }
}

// ── 보스 패턴 ──────────────────────────────────────────────
// 각 패턴은 즉시 텔레그래프를 배치하고, 발동은 FX 타이머가 담당한다.
const BOSS_PATTERNS = {
  hades(b) {
    const g = b.g;
    return [
      (b) => { // 영혼의 파도
        const a = b.aim();
        for (let i = 0; i < 5; i++) {
          const aa = a + (i - 2) * 0.24;
          g.schedule(0.45 + i * 0.05, () => {
            if (!b.alive) return;
            g.fx.projectile({ x: b.x, z: b.z, y: 2.2, angle: aa, speed: 9, life: 4, damage: b.def.dmg * 0.8, color: 0x8fb4ff, team: 'enemy', size: 0.3 });
            g.sound.sfx('cast');
          });
        }
        g.ui.toast('하데스 — 영혼의 파도');
      },
      (b) => { // 지하의 손
        const p = g.player;
        const px = p.x, pz = p.z;
        for (let i = 0; i < 3; i++) {
          b.circle(px + rand(-1, 1), pz + rand(-1, 1), 2.4, 0.7 + i * 0.45, b.def.dmg, 0x8fb4ff);
        }
        g.ui.toast('하데스 — 지하의 손');
      },
      (b) => { // 낫의 궤적
        const a = b.aim();
        b.cone(b.x, b.z, a, 9, 1.7, 0.85, b.def.dmg * 1.5, 0x8fb4ff);
        g.ui.toast('하데스 — 망자의 낫');
      },
      (b) => { // 망각의 문
        b.manyCircles(4, 2.0, 0.9, b.def.dmg * 0.9, 0x8fb4ff, 0.7);
      },
    ];
  },
  hades_p2(b) {
    const g = b.g;
    return [
      (b) => { // 타르타로스의 손
        const p = g.player;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          b.circle(p.x + Math.cos(a) * 5, p.z + Math.sin(a) * 5, 2.2, 1.0 + i * 0.1, b.def.dmg, 0x6a7aff);
        }
        g.ui.toast('하데스 — 타르타로스');
      },
      (b) => { // 절망의 시선
        const a = b.aim();
        b.line(b.x, b.z, a, 20, 3.0, 0.9, b.def.dmg * 1.6, 0x9a8aff);
        g.fx.screenFlash('#2a1a5a', 0.3);
      },
      (b) => { // 망자의 행렬
        for (let i = 0; i < 3; i++) g.schedule(i * 0.5, () => {
          if (!b.alive) return;
          const a = b.aim() + rand(-0.5, 0.5);
          g.fx.projectile({ x: b.x, z: b.z, y: 2.2, angle: a, speed: 7, life: 4, damage: b.def.dmg * 0.7, color: 0x8fb4ff, team: 'enemy', size: 0.26, homing: 0.6, target: g.player });
        });
      },
    ];
  },

  jormungandr(b) {
    const g = b.g;
    return [
      (b) => { // 머리 휘두르기
        const a = Math.atan2(g.player.z - b.headZ, g.player.x - b.headX);
        b.cone(b.headX, b.headZ, a, 15, 2.3, 1.0, b.def.dmg * 1.4, 0x9effc8);
        g.ui.toast('요르문간드 — 꼬리 휘두르기');
      },
      (b) => { // 독 뱉기
        const p = g.player;
        for (let i = 0; i < 4; i++) {
          const x = p.x + rand(-4, 4), z = p.z + rand(-4, 4);
          g.schedule(i * 0.18, () => { if (b.alive) g.addHazard(x, z, 2.6, b.def.dmg * 0.5, 6, 0x7aff8a); });
        }
        g.ui.toast('요르문간드 — 독의 숨결');
      },
      (b) => { // 돌진
        const a = Math.atan2(g.player.z - b.headZ, g.player.x - b.headX);
        b.line(b.headX, b.headZ, a, 16, 2.4, 0.75, b.def.dmg * 1.3, 0x9effc8);
        g.schedule(0.78, () => { if (b.alive) { b.headX += Math.cos(a) * 8; b.headZ += Math.sin(a) * 8; } });
      },
    ];
  },
  jormungandr_p2(b) {
    const g = b.g;
    return [
      (b) => { // 꼬리를 놓다 — 외곽 폭풍
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          b.circle(Math.cos(a) * 19, Math.sin(a) * 19, 3.4, 1.2 + (i % 3) * 0.15, b.def.dmg * 0.9, 0x7affc8);
        }
        g.fx.screenFlash('#0a3a2a', 0.3);
        g.ui.toast('요르문간드 — 꼬리를 놓다');
      },
      (b) => {
        b.cone(b.headX, b.headZ, b.heading, 18, 2.6, 0.9, b.def.dmg * 1.6, 0x9effc8);
        b.cone(b.headX, b.headZ, b.heading + 1.2, 18, 1.6, 1.15, b.def.dmg * 1.2, 0x9effc8);
        b.cone(b.headX, b.headZ, b.heading - 1.2, 18, 1.6, 1.15, b.def.dmg * 1.2, 0x9effc8);
      },
      (b) => {
        const p = g.player;
        for (let i = 0; i < 3; i++) g.schedule(i * 0.35, () => { if (b.alive) g.addHazard(p.x + rand(-6, 6), p.z + rand(-6, 6), 3, b.def.dmg * 0.5, 7, 0x7aff8a); });
        b.summon(2, 'wolf');
      },
    ];
  },

  anubis(b) {
    const g = b.g;
    return [
      (b) => { // 모래 파도
        const a = b.aim();
        b.line(b.x, b.z, a, 18, 3.2, 0.9, b.def.dmg * 1.3, 0xffcf6a);
        g.ui.toast('아누비스 — 모래의 심판');
      },
      (b) => { // 저울의 빛
        const base = b.aim();
        for (let i = 0; i < 3; i++) {
          const a = base + (i - 1) * 1.9;
          g.schedule(i * 0.3, () => { if (b.alive) b.line(b.x, b.z, a, 22, 1.4, 0.55, b.def.dmg * 0.9, 0xffd97a); });
        }
        g.ui.toast('아누비스 — 심장의 저울');
      },
      (b) => {
        b.summon(3, 'mummy');
        g.ui.toast('아누비스 — 무덤의 군세');
      },
      (b) => {
        b.manyCircles(5, 2.2, 0.8, b.def.dmg * 0.85, 0xffcf6a, 0.5);
      },
    ];
  },
  anubis_p2(b) {
    const g = b.g;
    return [
      (b) => { // 심장의 무게
        const p = g.player;
        b.circle(p.x, p.z, 4.2, 1.4, b.def.dmg * 1.7, 0xffd97a);
        g.ui.toast('아누비스 — 심장의 무게');
      },
      (b) => { // 모래 폭풍
        b.manyCircles(9, 2.6, 1.0, b.def.dmg * 0.8, 0xffcf6a, 0.55);
        g.fx.screenFlash('#6a4a1a', 0.3);
      },
      (b) => { // 아메미트를 부른다
        b.summon(1, 'ammit');
        b.line(b.x, b.z, b.aim(), 20, 2.0, 0.8, b.def.dmg * 1.2, 0xffd97a);
      },
    ];
  },

  chiu(b) {
    const g = b.g;
    return [
      (b) => { // 도끼 삼연격
        const base = b.aim();
        for (let i = 0; i < 3; i++) {
          g.schedule(i * 0.34, () => { if (b.alive) b.cone(b.x, b.z, b.aim(), 8.5, 1.8, 0.32, b.def.dmg * 0.8, 0xffb04a); });
        }
        g.ui.toast('치우천왕 — 삼연 도끼');
      },
      (b) => { // 청동 돌격
        const a = b.aim();
        b.line(b.x, b.z, a, 14, 2.8, 0.8, b.def.dmg * 1.4, 0xd9a45b);
        g.schedule(0.82, () => {
          if (!b.alive) return;
          b.x += Math.cos(a) * 9; b.z += Math.sin(a) * 9;
          g.engine.shake(0.8, 0.5);
          g.fx.ring(b.x, b.z, 0xd9a45b, 5, 0.5);
        });
      },
      (b) => { // 대지 강타
        b.manyCircles(5, 2.4, 1.0, b.def.dmg * 1.0, 0xd9a45b, 0.35);
      },
    ];
  },
  chiu_p2(b) {
    const g = b.g;
    return [
      (b) => { // 81형제
        b.summon(4, 'bronze');
        g.fx.screenFlash('#5a2a1a', 0.35);
        g.ui.toast('치우천왕 — 팔십일의 그림자');
      },
      (b) => { // 안개의 광란
        b.manyCircles(10, 2.2, 1.1, b.def.dmg * 0.9, 0xd9a45b, 0.5);
        g.ui.toast('치우천왕 — 안개의 광란');
      },
      (b) => { // 회전 도끼
        b.circle(b.x, b.z, 10, 1.3, b.def.dmg * 1.6, 0xffb04a);
        g.schedule(1.35, () => { if (b.alive) { g.fx.ring(b.x, b.z, 0xffb04a, 14, 0.6); g.engine.shake(1.0, 0.5); } });
      },
    ];
  },

  susanoo(b) {
    const g = b.g;
    return [
      (b) => { // 폭풍 참
        b.line(b.x, b.z, b.aim(), 16, 2.6, 0.65, b.def.dmg * 1.4, 0xa88bff);
        g.ui.toast('스사노오 — 폭풍 참');
      },
      (b) => { // 뇌격
        b.manyCircles(6, 1.9, 0.55, b.def.dmg * 0.9, 0xb0c8ff, 0.75);
        g.fx.screenFlash('#b0c8ff', 0.2);
      },
      (b) => { // 바람의 밀치기
        b.circle(b.x, b.z, 8, 0.9, b.def.dmg * 1.1, 0xa88bff);
      },
    ];
  },
  susanoo_p2(b) {
    const g = b.g;
    return [
      (b) => { // 야마타노오로치의 여덟 머리
        const base = b.aim();
        for (let i = 0; i < 8; i++) {
          const a = base + (i / 8) * TAU;
          g.schedule(i * 0.08, () => { if (b.alive) b.line(b.x, b.z, a, 20, 1.3, 0.7, b.def.dmg * 0.75, 0xa88bff); });
        }
        g.ui.toast('스사노오 — 여덟 머리');
      },
      (b) => { // 폭풍의 눈
        b.circle(b.x, b.z, 12, 1.4, b.def.dmg * 1.8, 0xa88bff);
        g.schedule(1.5, () => { if (b.alive) g.fx.ring(b.x, b.z, 0xa88bff, 18, 0.7); });
      },
      (b) => {
        b.line(b.x, b.z, b.aim(), 22, 2.2, 0.6, b.def.dmg * 1.2, 0xb0c8ff);
        b.line(b.x, b.z, b.aim() + 0.7, 22, 1.6, 0.8, b.def.dmg * 0.9, 0xb0c8ff);
      },
    ];
  },

  tiamat(b) {
    const g = b.g;
    return [
      (b) => { // 다섯 머리의 숨결
        const base = b.aim();
        for (let i = 0; i < 5; i++) {
          const a = base + (i - 2) * 0.42;
          g.schedule(i * 0.09, () => { if (b.alive) b.line(b.x, b.z, a, 18, 1.7, 0.85, b.def.dmg * 0.7, 0x54e0cb); });
        }
        g.ui.toast('티아마트 — 원초의 숨결');
      },
      (b) => { // 원초의 파도
        b.circle(b.x, b.z, 7, 1.0, b.def.dmg * 1.2, 0x54e0cb, () => {});
        b.circle(b.x, b.z, 13, 1.5, b.def.dmg * 1.2, 0x54e0cb, () => {});
        g.ui.toast('티아마트 — 원초의 파도');
      },
      (b) => {
        b.summon(2, 'basmu');
        b.manyCircles(4, 2.4, 0.9, b.def.dmg * 0.8, 0x54e0cb, 0.4);
      },
    ];
  },
  tiamat_p2(b) {
    const g = b.g;
    return [
      (b) => { // 운명의 서판 — 교차 광선
        const base = b.aim();
        for (let i = 0; i < 5; i++) {
          const a = base + (i / 5) * TAU;
          g.schedule(i * 0.12, () => { if (b.alive) b.line(b.x, b.z, a, 26, 1.5, 0.9, b.def.dmg * 0.9, 0x9cffd8); });
        }
        g.ui.toast('티아마트 — 운명의 서판');
      },
      (b) => { // 대홍수
        b.manyCircles(12, 2.8, 1.2, b.def.dmg * 1.0, 0x54e0cb, 0.6);
        g.fx.screenFlash('#0a3a34', 0.35);
        g.ui.toast('티아마트 — 대홍수');
      },
      (b) => {
        const p = g.player;
        for (let i = 0; i < 4; i++) g.schedule(i * 0.3, () => { if (b.alive) g.addHazard(p.x + rand(-8, 8), p.z + rand(-8, 8), 3.4, b.def.dmg * 0.5, 8, 0x54e0cb); });
        b.summon(1, 'ugallu');
      },
    ];
  },

  nameless(b) {
    const g = b.g;
    return [
      (b) => {
        b.line(b.x, b.z, b.aim(), 20, 2.4, 0.5, b.def.dmg * 1.3, 0xd8cff0);
        g.ui.toast('무명신 — 너의 검');
      },
      (b) => {
        b.manyCircles(6, 2.2, 0.6, b.def.dmg * 0.9, 0xd8cff0, 0.7);
      },
      (b) => {
        for (let i = 0; i < 4; i++) g.schedule(i * 0.12, () => {
          if (!b.alive) return;
          g.fx.projectile({ x: b.x, z: b.z, y: 2.4, angle: b.aim() + (i - 1.5) * 0.3, speed: 10, life: 4, damage: b.def.dmg * 0.7, color: 0xb08cff, team: 'enemy', size: 0.28, homing: 0.9, target: g.player });
        });
      },
    ];
  },
  nameless_p2(b) {
    const g = b.g;
    return [
      (b) => { // 이름 없는 별
        b.manyCircles(12, 2.0, 1.0, b.def.dmg * 0.9, 0xd8cff0, 0.45);
        g.fx.screenFlash('#2a2440', 0.35);
      },
      (b) => { // 모든 이름
        const base = b.aim();
        for (let i = 0; i < 10; i++) {
          const a = base + (i / 10) * TAU;
          g.schedule(i * 0.07, () => { if (b.alive) b.line(b.x, b.z, a, 24, 1.2, 0.85, b.def.dmg * 0.7, 0xb08cff); });
        }
      },
      (b) => {
        const p = g.player;
        b.circle(p.x, p.z, 5, 1.3, b.def.dmg * 1.6, 0xd8cff0);
        b.summon(2, 'shade');
      },
      (b) => { // 거울
        b.line(b.x, b.z, b.aim(), 22, 2.6, 0.55, b.def.dmg * 1.4, 0xb08cff);
        b.circle(b.x, b.z, 8, 1.2, b.def.dmg * 1.1, 0xd8cff0);
      },
    ];
  },
};
