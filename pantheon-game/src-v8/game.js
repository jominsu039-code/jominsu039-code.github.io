import * as THREE from 'three';
import { clamp, damp, dist2, TAU, rand, pick } from './engine.js';
import { buildRig } from './rigs.js';
import { REALMS, FINAL_REALM, RELICS, ELEMENTS, ORDER, ENDINGS, TIPS } from './data.js';
import { Enemy, Boss } from './enemies.js';
import { World } from './world.js';

const SAVE_KEY = 'pantheon_save_v1';

export class Game {
  constructor(engine, sound, fx, ui) {
    this.engine = engine;
    this.scene = engine.scene;
    this.sound = sound;
    this.fx = fx;
    this.ui = ui;
    this.player = null;
    this.world = null;
    this.enemies = [];
    this.boss = null;
    this.hazards = [];
    this.paused = false;
    this.state = 'boot';
    this.time = 0;
    this.hitstop = 0;
    this.run = null;
    this.timers = [];
    this.spawnQueue = [];
    this.waveIndex = 0;
    this.realmIndex = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.save = this.loadSave();
    this.pulse = 0;
    this.aimAngle = 0;
    this.debug = { god: false, oneshot: false };
    this.lastHint = '';
    this.shakeEnabled = true;
    this.damageEnabled = true;
    this.godMode = false;
    this.bossIntroActive = false;
    this.phaseLock = false;
    this.stats = null;
    this.arenaR = 24.2;
    this.portalMats = [];
  }

  // ── 저장 ───────────────────────────────────────────────
  loadSave() {
    const base = { memory: 0, best: 0, clears: 0, ascension: 0, seen: [], upgrades: {}, settings: { master: 70, music: 55, sfx: 80, shake: true, damage: true, bloom: true, touch: false, muted: false }, endings: [] };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const s = JSON.parse(raw);
      return { ...base, ...s, settings: { ...base.settings, ...(s.settings || {}) }, upgrades: { ...(s.upgrades || {}) } };
    } catch (e) { return base; }
  }
  persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) {} }

  hasSave() { return this.save.memory > 0 || this.save.seen.length > 0 || this.save.best > 0; }

  // ── 런 시작/로드 ───────────────────────────────────────
  newRun() {
    this.run = {
      relics: [],
      skills: [null, null, null],
      cooldowns: [0, 0, 0],
      element: 'none',
      hp: 0,
      maxHp: 120 + (this.save.upgrades.hp || 0) * 10,
      atkBonus: 1 + (this.save.upgrades.atk || 0) * 0.08,
      memoryEarned: 0,
      deaths: 0,
      startTime: performance.now(),
      ascension: this.save.ascension || 0,
    };
    this.stats = { kills: 0, damage: 0, taken: 0, time: 0 };
    if (this.player) {
      this.player.relics = [];
      this.player.skills = [null, null, null];
      this.player.cooldowns = [0, 0, 0];
      this.player.element = 'none';
      this.player.ult = 0;
    }
    this.realmIndex = 0;
    this.phaseLock = false;
    this.godMode = this.godMode;
    this.loadRealm(0, true);
  }

  loadRealm(index, fullHeal) {
    this.realmIndex = index;
    const isFinal = index >= REALMS.length;
    const realm = isFinal ? FINAL_REALM : REALMS[index];
    this.realm = realm;
    if (this.world) this.world.dispose();
    this.world = new World(this.scene, realm, index);
    this.clearEntities();
    this.fx.clear();
    this.waveIndex = 0;
    this.spawnQueue = [];
    this.timers = [];
    while (this.hazards.length) this.removeHazard(this.hazards[0]);
    this.boss = null;
    this.phaseLock = false;
    this.combo = 0;
    this.comboTimer = 0;

    if (!this.player) this.player = new Player(this);
    this.player.reset(fullHeal || index === 0);
    this.player.x = 0; this.player.z = 0;
    this.player.mesh.position.set(0, 0, 0);
    this.engine.focusTarget.set(0, 0, 0);
    this.engine.focus.set(0, 0, 0);
    this.engine.zoom = 1.1; this.engine.zoomTarget = 1;
    this.engine.lookYTarget = 1.45;
    this.sound.setRealm(index);
    this.sound.setBoss(false);
    this.sound.startMusic(index);
    this.ui.setRealm(realm, index, 0, isFinal ? 1 : realm.waves.length);
    this.ui.showHud(true);
    this.ui.updatePlayer(this.player);
    this.ui.clearBoss();
    this.ui.clearSkills(this.player);

    // 유물 선택 UI에서 돌아온 경우가 아니면 배너
    this.state = 'intro';
    this.waveStarted = false;
    this.ui.banner(realm, index, () => {
      this.state = 'playing';
      if (isFinal) this.startFinal();
      else this.startWave(0);
    });
    this.save.seen = Array.from(new Set([...(this.save.seen || []), realm.id]));
    this.persist();
  }

  clearEntities() {
    this.enemies.forEach((e) => e.dispose());
    this.enemies = [];
    if (this.boss) { this.boss.dispose(); this.boss = null; }
    this.portalMats.forEach((m) => { try { m.dispose(); } catch (e) {} });
    this.portalMats = [];
  }

  // ── 웨이브 ─────────────────────────────────────────────
  startWave(i) {
    this.waveIndex = i;
    this.waveStarted = true;
    this.waveSpawned = 0;
    const realm = this.realm;
    this.ui.setRealm(realm, this.realmIndex, i, realm.waves.length);
    const groups = realm.waves[i] || [];
    this.spawnQueue = [];
    let t = 0.5;
    groups.forEach((grp) => {
      const def = realm.enemies[grp.id];
      if (!def) return;
      for (let k = 0; k < grp.n; k++) {
        this.spawnQueue.push({ def, id: grp.id, t: t });
        t += 0.34;
      }
      t += 0.8;
    });
    this.waveTimer = 0;
    this.waveCleared = false;
    this.ui.waveBanner(i + 1, realm.waves.length);
  }

  spawnEnemy(def, id) {
    this.waveSpawned = (this.waveSpawned || 0) + 1;
    const a = rand(0, TAU);
    const r = rand(17, 22.5);
    const e = new Enemy(this, def, id);
    e.x = Math.cos(a) * r; e.z = Math.sin(a) * r;
    e.mesh.position.set(e.x, 0, e.z);
    this.enemies.push(e);
    this.portal(e.x, e.z, def.eye || 0xffffff);
    return e;
  }

  portal(x, z, color) {
    this.fx.ring(x, z, color, 2.2, 0.6);
    this.fx.spark(x, 0.4, z, color, 10, 4, 0.6, 0.6);
  }

  updateSpawns(dt) {
    if (!this.spawnQueue.length) return;
    this.waveTimer += dt;
    for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
      const s = this.spawnQueue[i];
      if (this.waveTimer >= s.t) {
        this.spawnEnemy(s.def, s.id);
        this.spawnQueue.splice(i, 1);
      }
    }
  }

  checkWave() {
    if (!this.waveStarted || !this.waveSpawned) return;
    if (this.waveCleared || this.spawnQueue.length || this.enemies.length) return;
    if (this.state !== 'playing') return;
    this.waveCleared = true;
    const realm = this.realm;
    if (this.waveIndex + 1 < realm.waves.length) {
      this.ui.toast('다음 물결이 밀려온다');
      this.schedule(2.2, () => { if (this.state === 'playing') this.startWave(this.waveIndex + 1); });
    } else {
      this.ui.toast('신의 기척이 가까워진다');
      this.schedule(2.4, () => this.startBoss());
    }
  }

  // ── 보스 ───────────────────────────────────────────────
  startBoss() {
    if (this.state !== 'playing') return;
    const realm = this.realm;
    this.state = 'bossIntro';
    { const hw = document.getElementById('hud-wave'); if (hw) hw.textContent = this.realmIndex >= REALMS.length ? 'FINAL' : 'BOSS'; }
    this.sound.setBoss(true);
    this.sound.sfx('boss');
    this.ui.bossBanner(realm.boss, realm, () => {
      this.spawnBoss();
      this.state = 'playing';
    });
  }

  spawnBoss() {
    const realm = this.realm;
    const b = new Boss(this, realm.boss, realm, this.realmIndex);
    this.boss = b;
    this.ui.setBoss(b);
    this.engine.zoomTarget = realm.boss.camZoom || 1.3;
    this.engine.lookYTarget = realm.boss.camLookY || 2.4;
    this.engine.shake(0.8, 0.7);
    this.fx.ring(0, 0, realm.accent, 12, 1.2);
    this.fx.burst(0, 0, realm.accent, 40, 16, 1.2);
    this.sound.sfx('roar');
  }

  onBossDeath(b) {
    if (this.phaseLock) return;
    this.phaseLock = true;
    this.state = 'bossDead';
    this.sound.setBoss(false);
    this.sound.sfx('victory');
    this.engine.shake(1.2, 1.2);
    this.fx.burst(b.x, b.z, this.realm.accent, 60, 18, 1.6);
    this.fx.ring(b.x, b.z, this.realm.accent, 18, 1.1);
    this.ui.clearBoss();
    this.engine.zoomTarget = 1.0;
    this.engine.lookYTarget = 1.45;
    this.gainMemory(60 + this.realmIndex * 15);
    this.stats.kills++;
    this.ui.toast(`${b.def.name}의 이름이 흩어진다`);
    this.schedule(2.4, () => {
      this.phaseLock = false;
      if (this.realmIndex >= REALMS.length) this.showEndingChoice();
      else if (this.realmIndex >= REALMS.length - 1) this.finishRealms();
      else this.showRelics();
    });
  }

  finishRealms() {
    this.state = 'relic';
    this.engine.fadeOut(true);
    setTimeout(() => {
      this.loadRealm(REALMS.length, true);
      this.engine.fadeOut(false);
    }, 650);
  }

  startFinal() {
    this.ui.toast('마지막 이름이 너를 부른다');
    this.schedule(1.2, () => this.startBoss());
  }

  showEndingChoice() {
    this.state = 'endingChoice';
    this.sound.setBoss(false);
    this.sound.duck(0.2);
    this.ui.showEndingChoice();
  }

  // ── 유물 ───────────────────────────────────────────────
  showRelics() {
    this.state = 'relic';
    const realm = this.realm;
    const choices = (realm.relics || []).map((id) => RELICS[id]).filter(Boolean);
    this.ui.showRelics(choices, (relic, slot) => {
      this.acquireRelic(relic, slot);
      this.state = 'playing';
      this.engine.fadeOut(true);
      setTimeout(() => {
        this.loadRealm(this.realmIndex + 1, true);
        this.engine.fadeOut(false);
      }, 620);
    });
  }

  acquireRelic(relic, slotOverride = null) {
    const p = this.player;
    if (relic.kind === 'skill') {
      let slot = slotOverride;
      if (slot == null) slot = p.skills.findIndex((s) => !s);
      if (slot < 0 || slot > 2) {
        slot = p.skills.findIndex((s) => s === null);
        if (slot < 0) slot = 0;
      }
      p.skills[slot] = relic.id;
      p.cooldowns[slot] = 0;
    } else if (relic.apply) {
      relic.apply(p);
    }
    p.relics.push(relic.id);
    p.element = relic.element;
    p.recalc();
    this.run.relics.push(relic.id);
    this.save.seen = Array.from(new Set([...(this.save.seen || []), 'relic:' + relic.id]));
    this.ui.updateRelics(p);
    this.ui.clearSkills(p);
    this.ui.updatePlayer(p);
    this.sound.sfx('level');
    this.persist();
  }

  // ── 전투 계산 ──────────────────────────────────────────
  nearestEnemy(x, z, maxDist = 9) {
    let best = null, bd = maxDist * maxDist;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = dist2({ x, z }, e);
      if (d < bd) { bd = d; best = e; }
    }
    if (this.boss && this.boss.alive) {
      const d = dist2({ x, z }, this.boss);
      if (d < bd) best = this.boss;
    }
    return best;
  }

  damageEnemy(target, amount, opts = {}) {
    if (!target || !target.alive) return;
    const p = this.player;
    const boss = target === this.boss;
    let dmg = amount;
    let crit = false;
    if (opts.canCrit !== false && Math.random() < p.stats.critChance) { crit = true; dmg *= p.stats.critMult; }
    let weak = false;
    const elem = opts.element || p.element;
    if (boss && elem !== 'none' && elem === target.def.weakness) {
      weak = true; dmg *= 1.35;
      target.stagger = Math.min(100, (target.stagger || 0) + dmg * 0.35);
    }
    if (elem === 'void' && boss) dmg *= 1.05;
    dmg *= p.stats.atkMul * (p.ultT > 0 ? 1.5 : 1);
    dmg = Math.max(1, dmg);
    target.hurt(dmg, opts);
    this.stats.damage += dmg;
    const wp = new THREE.Vector3(target.x, target.headY || 1.8, target.z);
    this.fx.damage(wp, String(Math.round(dmg)), crit ? 'crit' : weak ? 'weak' : '');
    if (weak) this.fx.damage(new THREE.Vector3(target.x, (target.headY || 1.8) + 0.7, target.z), '약점!', 'weak');
    if (p.stats.bleed && target.alive) target.applyBleed(p.stats.bleed);
    this.gainUlt(dmg * 0.55);
    this.fx.spark(target.x, (target.headY || 1.2) * 0.7, target.z, boss ? target.def.eye : 0xffffff, crit ? 12 : 6, 7, 0.4, 0.55);
    if (boss) this.ui.updateBoss(target);
  }

  gainUlt(v) {
    if (!this.player) return;
    this.player.ult = Math.min(100, this.player.ult + v);
    this.ui.updateUlt(this.player);
  }

  gainMemory(v) {
    const mul = 1 + (this.save.upgrades.memory || 0) * 0.2;
    const amt = Math.round(v * mul * (1 + (this.run?.ascension || 0) * 0.1));
    this.run.memoryEarned += amt;
    this.ui.memoryGain(amt);
  }

  hurtPlayer(amount, source) {
    const p = this.player;
    if (!p || p.dead || p.invuln > 0 || this.godMode) return;
    let dmg = amount * (1 - p.stats.damageReduction) * (1 + (this.run.ascension || 0) * 0.08);
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, dmg);
      p.shield -= absorbed; dmg -= absorbed;
      this.fx.ring(p.x, p.z, 0x54e0cb, 1.6, 0.3);
    }
    if (dmg <= 0) return;
    p.hp -= dmg;
    this.stats.taken += dmg;
    p.invuln = 0.55;
    p.hurtT = 0.4;
    this.combo = 0; this.comboTimer = 0;
    this.ui.combo(0);
    this.ui.updatePlayer(p);
    this.fx.damage(new THREE.Vector3(p.x, 2.1, p.z), '-' + Math.round(dmg), 'player');
    this.fx.screenFlash('#8a1a14', 0.35);
    this.engine.shake(0.55, 0.3);
    this.sound.sfx('hurt');
    this.gainUlt(4);
    if (p.hp <= 0) {
      if (p.stats.revive > 0 && !p.revived) {
        p.revived = true; p.hp = p.maxHp * 0.4; p.invuln = 2.2;
        this.fx.ring(p.x, p.z, 0xe8c98a, 8, 0.9);
        this.ui.toast('스틱스의 맹세가 너를 붙잡았다');
        this.ui.updatePlayer(p);
        return;
      }
      this.playerDeath();
    }
  }

  playerDeath() {
    this.state = 'dead';
    this.player.dead = true;
    this.player.rig.group.visible = false;
    this.sound.sfx('death');
    this.sound.duck(0.25);
    this.fx.burst(this.player.x, this.player.z, 0xe8c98a, 30, 10, 1.4);
    this.run.deaths++;
    this.save.memory += this.run.memoryEarned;
    this.save.best = Math.max(this.save.best, this.realmIndex * 100 + this.waveIndex * 10);
    this.persist();
    setTimeout(() => this.ui.showDead(this), 900);
  }

  // ── 스킬 구현 ──────────────────────────────────────────
  enemyTargetsNear(x, z, r) {
    const out = [];
    for (const e of this.enemies) if (e.alive && dist2({ x, z }, e) < r * r) out.push(e);
    if (this.boss && this.boss.alive && dist2({ x, z }, this.boss) < (r + this.boss.radius) ** 2) out.push(this.boss);
    return out;
  }

  castGroundSmash(range, dmg, stun, color) {
    const p = this.player;
    const a = p.facing;
    const x = p.x + Math.cos(a) * range * 0.7, z = p.z + Math.sin(a) * range * 0.7;
    this.engine.shake(0.5, 0.35);
    this.sound.sfx('heavy');
    this.fx.ring(x, z, color, range, 0.5);
    this.fx.burst(x, z, color, 22, 12, 0.6);
    this.fx.screenFlash('#cfe6ff', 0.18);
    const targets = this.enemyTargetsNear(x, z, range);
    targets.forEach((e) => { this.damageEnemy(e, dmg, { element: 'frost' }); e.stun(stun); });
  }

  castShadowHounds(n, dmg) {
    const p = this.player;
    for (let i = 0; i < n; i++) {
      const target = this.nearestEnemy(p.x, p.z, 30) || this.boss;
      const a = p.facing + (i - 1) * 0.35;
      this.fx.projectile({
        x: p.x + Math.cos(a) * 0.8, z: p.z + Math.sin(a) * 0.8, y: 1.0,
        angle: a, speed: 14, life: 2.6, damage: dmg, color: 0x9a7aff, team: 'player',
        homing: 5.5, target, size: 0.26, radius: 0.9, pierce: 1,
      });
    }
    this.sound.sfx('cast');
  }

  castSunBeam(dmg) {
    const p = this.player;
    const a = p.facing;
    this.player.casting = 0.7;
    this.fx.telegraphLine(p.x, p.z, a, 20, 2.6, 0.65, 0xffcf6a, () => {
      this.sound.sfx('beam');
      this.fx.screenFlash('#ffe9b0', 0.4);
      this.engine.shake(0.6, 0.4);
      this.fx.beam(p.x + Math.cos(a) * 10, p.z + Math.sin(a) * 10, a, 20, 2.6, 0xffcf6a, 0.5);
      const targets = this.enemies.filter((e) => e.alive);
      if (this.boss && this.boss.alive) targets.push(this.boss);
      targets.forEach((e) => {
        const dx = e.x - p.x, dz = e.z - p.z;
        const proj = dx * Math.cos(a) + dz * Math.sin(a);
        const perp = Math.abs(-dx * Math.sin(a) + dz * Math.cos(a));
        if (proj > 0 && proj < 20 && perp < 2.4 + e.radius) this.damageEnemy(e, dmg, { element: 'solar' });
      });
    });
  }

  castJudgment(hpRatio, bossRatio) {
    const p = this.player;
    const targets = this.enemyTargetsNear(p.x, p.z, 10);
    this.fx.ring(p.x, p.z, 0xffcf6a, 10, 0.7);
    this.sound.sfx('judge');
    targets.forEach((e) => {
      const isBoss = e === this.boss;
      const amount = e.hp * (isBoss ? bossRatio : hpRatio);
      this.damageEnemy(e, amount, { canCrit: false, element: 'solar' });
    });
  }

  castShockwave(r, dmg, stun) {
    const p = this.player;
    this.engine.shake(0.7, 0.45);
    this.sound.sfx('heavy');
    this.fx.ring(p.x, p.z, 0xd9a45b, r, 0.6);
    this.fx.burst(p.x, p.z, 0xd9a45b, 26, 14, 0.7);
    this.enemyTargetsNear(p.x, p.z, r).forEach((e) => { this.damageEnemy(e, dmg, { element: 'earth' }); e.stun(stun); });
  }

  castWhirlwind(dur, tickDmg) {
    const p = this.player;
    p.whirl = dur;
    p.whirlTick = 0;
    p.whirlDmg = tickDmg;
    this.sound.sfx('swing');
  }

  castStormSlash(dmg) {
    const p = this.player;
    const a = p.facing;
    this.sound.sfx('beam');
    this.fx.slash(p.x, p.z, a, 0xa88bff, 3.4, 2.2, 0.35);
    this.fx.beam(p.x + Math.cos(a) * 7, p.z + Math.sin(a) * 7, a, 14, 3.2, 0xa88bff, 0.35);
    this.engine.shake(0.4, 0.3);
    for (let k = 0; k < 3; k++) {
      const d = 4 + k * 4.5;
      const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      this.fx.spark(x, 1, z, 0xa88bff, 5, 6, 0.4, 0.6);
    }
    const targets = this.enemies.filter((e) => e.alive);
    if (this.boss && this.boss.alive) targets.push(this.boss);
    targets.forEach((e) => {
      const dx = e.x - p.x, dz = e.z - p.z;
      const proj = dx * Math.cos(a) + dz * Math.sin(a);
      const perp = Math.abs(-dx * Math.sin(a) + dz * Math.cos(a));
      if (proj > 0 && proj < 16 && perp < 2.2 + e.radius) this.damageEnemy(e, dmg, { element: 'storm' });
    });
  }

  castFrostNova(r, dmg, slow) {
    const p = this.player;
    this.sound.sfx('cast');
    this.fx.ring(p.x, p.z, 0x54e0cb, r, 0.7);
    this.fx.burst(p.x, p.z, 0x54e0cb, 24, 11, 0.7);
    this.enemyTargetsNear(p.x, p.z, r).forEach((e) => { this.damageEnemy(e, dmg, { element: 'water' }); e.slow(slow, 0.45); });
  }

  // ── 위험지대 ──────────────────────────────────────────
  addHazard(x, z, r, dps, life, color) {
    if (!this.hazardTex) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(128, 128, 10, 128, 128, 126);
      grd.addColorStop(0, 'rgba(255,255,255,.9)');
      grd.addColorStop(.55, 'rgba(255,255,255,.55)');
      grd.addColorStop(.85, 'rgba(255,255,255,.18)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3;
      g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.stroke();
      this.hazardTex = new THREE.CanvasTexture(c);
      this.hazardTex.colorSpace = THREE.SRGBColorSpace;
    }
    const geo = new THREE.CircleGeometry(r, 40);
    const mat = new THREE.MeshBasicMaterial({ map: this.hazardTex, color, transparent: true, opacity: .5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z);
    this.scene.add(m);
    const h = { x, z, r, dps, life, maxLife: life, m, geo, mat, tick: 0 };
    this.hazards.push(h);
    return h;
  }
  removeHazard(h) {
    this.scene.remove(h.m); h.geo.dispose(); h.mat.dispose();
    const i = this.hazards.indexOf(h); if (i >= 0) this.hazards.splice(i, 1);
  }
  updateHazards(dt) {
    const p = this.player;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.life -= dt; h.tick -= dt;
      if (h.life <= 0) { this.removeHazard(h); continue; }
      h.mat.opacity = 0.34 + Math.sin(this.time * 4) * 0.1;
      if (h.tick <= 0 && p && !p.dead && dist2(p, h) < h.r * h.r) {
        h.tick = 0.6;
        this.hurtPlayer(h.dps, h);
      }
    }
  }

  // ── 타이머 ─────────────────────────────────────────────
  schedule(delay, fn) { this.timers.push({ t: delay, fn }); }
  updateTimers(dt) {
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const t = this.timers[i];
      t.t -= dt;
      if (t.t <= 0) { this.timers.splice(i, 1); try { t.fn(); } catch (e) { console.error(e); } }
    }
  }

  // ── 업데이트 ───────────────────────────────────────────
  update(dt) {
    this.time += dt;
    if (this.state === 'paused' || this.state === 'relic' || this.state === 'dead' || this.state === 'clear' || this.state === 'boot' || this.state === 'title' || this.state === 'intro' || this.state === 'bossIntro') {
      this.engine.updateCamera(dt, this.player ? this.player : null);
      this.world && this.world.update(dt, this.time, this.pulse);
      this.fx.update(dt * 0.4, this.engine.camera);
      this.engine.input.consume();
      return;
    }
    let step = dt;
    if (this.hitstop > 0) { this.hitstop -= dt; step = dt * 0.08; }
    this.stats.time += dt;
    this.pulse = damp(this.pulse, this.boss ? (this.boss.phase === 2 ? 0.55 : 0.22) : 0, 2, dt);
    this.timeScale = 1;

    this.updateTimers(step);
    this.player && this.player.update(step, this.engine.input);
    this.updateSpawns(step);
    for (const e of this.enemies) e.update(step);
    this.enemies = this.enemies.filter((e) => { if (!e.alive && e.deadT > 1.2) { e.dispose(); return false; } return true; });
    if (this.boss) this.boss.update(step);
    this.updateHazards(step);
    this.fx.update(step, this.engine.camera);
    this.updateProjectiles(step);
    this.world && this.world.update(step, this.time, this.pulse);
    this.engine.updatePointer();
    let camFocus = this.player && !this.player.dead ? this.player : null;
    if (this.boss && this.boss.alive && this.player) {
      const mx = this.player.x * 0.62 + this.boss.x * 0.38;
      const mz = this.player.z * 0.62 + this.boss.z * 0.38;
      camFocus = { x: mx, z: mz };
    }
    this.engine.updateCamera(dt, camFocus);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) { this.combo = 0; this.ui.combo(0); }
    }
    this.ui.updatePlayer(this.player);
    this.ui.updateSkills(this.player);
    if (this.boss && this.boss.alive) this.ui.updateBoss(this.boss);

    if (this.state === 'playing' && !this.boss) this.checkWave();
    this.engine.input.consume();
  }

  updateProjectiles(dt) {
    const p = this.player;
    for (const pr of this.fx.projectiles) {
      if (!pr.active) continue;
      if (pr.team === 'player') {
        const targets = [];
        for (const e of this.enemies) if (e.alive && !pr.hitSet.has(e)) targets.push(e);
        if (this.boss && this.boss.alive && !pr.hitSet.has(this.boss)) targets.push(this.boss);
        for (const e of targets) {
          if (dist2(pr.mesh.position, e) < (pr.radius + e.radius) ** 2) {
            this.damageEnemy(e, pr.damage, { element: 'thunder' });
            pr.hitSet.add(e);
            this.fx.spark(e.x, 1.2, e.z, pr.color, 8, 6, 0.35, 0.5);
            if (pr.pierce-- <= 0) { this.fx.killProjectile(pr); break; }
          }
        }
      } else {
        if (p && !p.dead && p.invuln <= 0 && dist2(pr.mesh.position, p) < (pr.radius + 0.55) ** 2) {
          this.hurtPlayer(pr.damage, pr);
          this.fx.killProjectile(pr);
        }
      }
    }
  }

  togglePause(on) { /* main handles UI */ }

  // ── 정산 ───────────────────────────────────────────────
  finishRun(kind) {
    const lines = ENDINGS[kind];
    this.state = 'clear';
    this.save.memory += this.run.memoryEarned + 120;
    this.save.clears = (this.save.clears || 0) + 1;
    if (!this.save.endings.includes(kind)) this.save.endings.push(kind);
    this.save.unlockedAscension = true;
    this.persist();
    this.sound.sfx('victory');
    this.ui.showClear(this, lines);
  }

  bankRun() {
    if (!this.run) return;
    const amt = this.run.memoryEarned - (this.run.bankedAmount || 0);
    if (amt <= 0) return;
    this.save.memory += amt;
    this.run.bankedAmount = this.run.memoryEarned;
    this.persist();
  }

  // ── UI 제어 ────────────────────────────────────────────
  uiStart() {
    if (this.onStart) this.onStart();
    this.sound.resume();
    this.ui.hideAllScreens();
    this.ui.showHud(true);
    this.newRun();
    this.sound.duck(1);
    if (!this.save.clears) {
      this.schedule(1.6, () => this.ui.hint('WASD · 방향키로 이동, 왼쪽 드래그로도 이동한다', 4200));
      this.schedule(5.4, () => this.ui.hint('마우스 클릭 / J 로 공격. 가까운 적을 자동으로 향한다', 4200));
      this.schedule(9.4, () => this.ui.hint('Space 로 회피. 붉은 경고가 꺼지기 직전에 구르면 피할 수 있다', 4200));
      this.schedule(13.6, () => this.ui.hint('Q · E · R 로 유물의 권능을 쓴다', 3800));
    }
  }

  uiPause() {
    if (!['playing', 'bossIntro', 'bossDead'].includes(this.state)) return;
    this.prevState = this.state;
    this.state = 'paused';
    this.sound.duck(0.35);
    this.ui.showPause(this);
  }

  uiResume() {
    this.state = this.prevState && this.prevState !== 'paused' ? this.prevState : 'playing';
    this.ui.closeScreen();
    this.ui.showHud(true);
    this.sound.duck(1);
  }

  uiAbandon() {
    this.bankRun();
    this.run = null;
    this.toTitle();
  }

  uiRetry() {
    const idx = this.realmIndex;
    this.ui.hideAllScreens();
    this.ui.showHud(true);
    this.sound.duck(1);
    this.loadRealm(idx, true);
  }

  uiToTitle() {
    this.bankRun();
    this.run = null;
    this.toTitle();
  }

  uiNGPlus() {
    this.save.ascension = (this.save.ascension || 0) + 1;
    this.save.memory += 200;
    this.persist();
    this.run = null;
    this.toTitle();
  }

  toTitle() {
    this.state = 'title';
    if (this.world) { this.world.dispose(); this.world = null; }
    this.clearEntities();
    this.fx.clear();
    this.hazards.forEach((h) => this.removeHazard(h));
    this.hazards = [];
    this.boss = null;
    this.enemies = [];
    if (this.player) this.player.rig.group.visible = false;
    this.save.memory += this.run ? this.run.memoryEarned : 0;
    this.persist();
    this.ui.showTitle();
    if (this.onTitle) this.onTitle();
  }
}

// ── 플레이어 ───────────────────────────────────────────────
class Player {
  constructor(g) {
    this.g = g;
    this.rig = buildRig('player');
    g.scene.add(this.rig.group);
    this.mesh = this.rig.group;
    const ringGeo = new THREE.RingGeometry(0.62, 0.72, 40);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xd9b878, transparent: true, opacity: .5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.mark = new THREE.Mesh(ringGeo, ringMat);
    this.mark.rotation.x = -Math.PI / 2; this.mark.position.y = 0.06;
    this.rig.group.add(this.mark);
    this.markMats = [ringGeo, ringMat];
    this.light = new THREE.PointLight(0xffe0b0, 1.2, 6, 2);
    this.light.position.set(0, 3.2, 0.8);
    this.rig.group.add(this.light);
    this.radius = 0.55;
    this.x = 0; this.z = 0;
    this.vx = 0; this.vz = 0;
    this.facing = -Math.PI / 2;
    this.headY = 1.8;
    this.maxHp = 120;
    this.hp = 120;
    this.ult = 0;
    this.relics = [];
    this.skills = [null, null, null];
    this.cooldowns = [0, 0, 0];
    this.element = 'none';
    this.stats = {};
    this.reset(true);
  }

  reset(fullHeal = true) {
    this.stats = {
      atkMul: 1, moveSpeed: 6.4, dashCd: 1.0, dashIframe: 0.28, damageReduction: 0,
      critChance: 0.05, critMult: 1.6, regen: 0, shieldRegen: 0, healOnKill: 0,
      skillCd: 1, revive: 0, bleed: 0, dashDamage: 0,
    };
    this.revived = false;
    this.ult = 0;
    this.ultT = 0;
    this.dead = false;
    this.hp = fullHeal ? this.maxHp : Math.max(this.hp, this.maxHp * 0.5);
    this.invuln = 0;
    this.attackCd = 0;
    this.combo = 0;
    this.comboT = 0;
    this.dashT = 0;
    this.dashCd = 0;
    this.attackT = 0;
    this.hurtT = 0;
    this.castT = 0;
    this.whirl = 0;
    this.shield = 0;
    this.shieldT = 12;
    this.regenT = 5;
    this.facing = -Math.PI / 2;
    this.moveAmt = 0;
    this.rig.group.visible = true;
    // 보유 유물 패시브 재적용
    for (const id of this.relics) { const r = RELICS[id]; if (r && r.apply) r.apply(this); }
    this.recalc();
  }

  recalc() {
    const run = this.g.run;
    this.stats.atkMul = (run ? run.atkBonus : 1);
    if (run) this.maxHp = run.maxHp;
    this.moveSpeed = this.stats.moveSpeed;
  }

  get alive() { return !this.dead; }

  update(dt, input) {
    if (this.dead) return;
    const g = this.g;
    this.invuln = Math.max(0, this.invuln - dt);
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    this.attackT = Math.max(0, this.attackT - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.castT = Math.max(0, this.castT - dt);
    this.ultT = Math.max(0, this.ultT - dt);
    for (let i = 0; i < 3; i++) this.cooldowns[i] = Math.max(0, this.cooldowns[i] - dt);
    if (this.comboT <= 0) this.combo = 0;

    // 회복
    if (this.stats.regen > 0) {
      this.regenT -= dt;
      if (this.regenT <= 0) { this.regenT = 5; this.heal(this.stats.regen); }
    }
    if (this.stats.shieldRegen > 0) {
      this.shieldT -= dt;
      if (this.shieldT <= 0) {
        this.shieldT = 12;
        this.shield = this.stats.shieldRegen;
        g.ui.toast('비늘이 다시 덮인다');
      }
    }

    // 이동
    const mv = input.move();
    let speed = this.stats.moveSpeed;
    if (this.dashT > 0) { speed = 17; }
    const dx = mv.x, dz = mv.z;
    if (this.dashT > 0) {
      this.dashT -= dt;
      this.x += Math.cos(this.dashDir) * speed * dt;
      this.z += Math.sin(this.dashDir) * speed * dt;
      g.fx.trail(this.x, this.z, 0xe8c98a, 0.9, 0.3);
    } else {
      this.x += dx * speed * dt;
      this.z += dz * speed * dt;
      this.vx = dx; this.vz = dz;
      this.moveAmt = damp(this.moveAmt, Math.min(1, Math.hypot(dx, dz)), 12, dt);
    }
    const r = Math.hypot(this.x, this.z);
    if (r > g.arenaR) { this.x = (this.x / r) * g.arenaR; this.z = (this.z / r) * g.arenaR; }

    // 조준
    const near = g.nearestEnemy(this.x, this.z, 8.5);
    let aim = this.facing;
    if (near) aim = Math.atan2(near.z - this.z, near.x - this.x);
    else if (g.engine.input.mouseActive) aim = Math.atan2(g.engine.pointerWorld.z - this.z, g.engine.pointerWorld.x - this.x);
    else if (mv.len > 0.1) aim = Math.atan2(dz, dx);
    if (this.castT > 0 || this.whirl > 0) aim = this.facing;
    if (this.dashT <= 0) this.facing = aim;

    // 회피
    const wantDash = input.tapped('Space') || input.tapped('ShiftLeft') || input.dashPressed;
    input.dashPressed = false;
    if (wantDash && this.dashCd <= 0 && this.dashT <= 0) {
      const dir = mv.len > 0.15 ? Math.atan2(dz, dx) : this.facing;
      this.dashDir = dir;
      this.dashT = 0.17;
      this.dashCd = 1.05 * this.stats.dashCd;
      this.invuln = Math.max(this.invuln, this.stats.dashIframe);
      g.sound.sfx('dash');
      g.fx.ring(this.x, this.z, 0xe8c98a, 1.2, 0.3);
      if (this.stats.dashDamage) {
        g.enemyTargetsNear(this.x, this.z, 2.0).forEach((e) => g.damageEnemy(e, this.stats.dashDamage, { element: 'storm' }));
      }
    }

    // 공격
    const attackHeld = input.mouseDown || input.down('KeyJ') || input.attackPressed;
    if (attackHeld && this.attackCd <= 0 && this.dashT <= 0 && this.whirl <= 0) this.attack();
    if (input.tapped('KeyJ') && this.attackCd > 0) { /* noop */ }

    // 스킬
    if (input.tapped('KeyQ')) this.useSkill(0);
    if (input.tapped('KeyE')) this.useSkill(1);
    if (input.tapped('KeyR')) this.useSkill(2);
    if (input.tapped('KeyF')) this.useUltimate();
    if (input.attackPressed) { /* 클릭 공격은 mouseDown으로 처리 */ }

    // 회전 베기
    if (this.whirl > 0) {
      this.whirl -= dt;
      this.whirlTick -= dt;
      if (this.whirlTick <= 0) {
        this.whirlTick = 0.2;
        g.fx.slash(this.x, this.z, this.facing, 0xd9a45b, 3.8, TAU * 0.95, 0.16);
        g.enemyTargetsNear(this.x, this.z, 4.2).forEach((e) => g.damageEnemy(e, this.whirlDmg, { element: 'earth' }));
      }
    }

    // 위치/애니메이션
    this.mesh.position.set(this.x, 0, this.z);
    this.mesh.rotation.y = -this.facing + Math.PI / 2;
    this.mark.rotation.z = g.time * 0.6;
    if (this.mark.material) { const ec = ELEMENTS[this.element]; this.mark.material.color.setHex(ec ? ec.color : 0xd9b878); }
    this.rig.update(dt, g.time, {
      moving: this.moveAmt, atk: this.attackT / 0.28, cast: this.castT > 0 ? 1 : 0,
      hurt: this.hurtT / 0.4, ult: this.ultT > 0, phase: 0,
    });
    this.rig.group.visible = this.invuln > 0 ? Math.sin(g.time * 40) > -0.35 : true;
    if (this.ultT > 0) g.fx.trail(this.x, this.z, 0xffd98a, 1.1, 0.25);
  }

  attack() {
    const g = this.g;
    this.attackCd = 0.34;
    this.attackT = 0.28;
    this.combo = (this.combo + 1) % 3;
    const third = this.combo === 0;
    const base = third ? 24 : 14;
    const dmg = base;
    g.sound.sfx('swing');
    g.fx.slash(this.x, this.z, this.facing, third ? 0xffe2a8 : 0xbfd4ff, third ? 2.9 : 2.3, third ? 1.9 : 1.4, 0.18);
    const hitAt = 0.09;
    const f = this.facing;
    g.schedule(hitAt, () => {
      if (this.dead) return;
      const range = third ? 3.4 : 2.9;
      for (const e of [...g.enemies]) {
        if (!e.alive) continue;
        const d = Math.hypot(e.x - this.x, e.z - this.z);
        if (d > range + e.radius) continue;
        const a = Math.atan2(e.z - this.z, e.x - this.x);
        let diff = Math.abs(((a - f + Math.PI * 3) % TAU) - Math.PI);
        if (diff < (third ? 1.5 : 1.1)) {
          g.damageEnemy(e, dmg, { element: this.element });
          if (third) e.knockback(this.x, this.z, 3.5);
        }
      }
      if (g.boss && g.boss.alive) {
        const d =Math.hypot(g.boss.x - this.x, g.boss.z - this.z);
        if (d < range + g.boss.radius) {
          const a = Math.atan2(g.boss.z - this.z, g.boss.x - this.x);
          let diff = Math.abs(((a - f + Math.PI * 3) % TAU) - Math.PI);
          if (diff < (third ? 1.5 : 1.1)) g.damageEnemy(g.boss, dmg, { element: this.element });
        }
      }
      g.hitstop = third ? 0.07 : 0.035;
      g.engine.shake(third ? 0.32 : 0.16, 0.16);
      g.sound.sfx(third ? 'heavy' : 'hit');
      g.fx.spark(this.x + Math.cos(f) * 1.6, 1.0, this.z + Math.sin(f) * 1.6, 0xffffff, 5, 4, 0.3, 0.4);
    });
    if (third) g.gainUlt(3);
    // 연격 표시
    this.chain = (this.chain || 0) + 1;
  }

  useSkill(i) {
    const g = this.g;
    const id = this.skills[i];
    if (!id || this.cooldowns[i] > 0) return;
    const relic = RELICS[id];
    if (!relic || !relic.cast) return;
    this.cooldowns[i] = relic.cd * this.stats.skillCd;
    relic.cast(g);
    g.ui.flashSkill(i);
    g.ui.toast(relic.name);
  }

  useUltimate() {
    if (this.ult < 100) return;
    const g = this.g;
    this.ult = 0;
    this.ultT = 3.0;
    g.ui.updateUlt(this);
    g.sound.sfx('ult');
    g.fx.screenFlash('#ffe9b0', 0.6);
    g.engine.shake(0.9, 0.6);
    g.fx.ring(this.x, this.z, 0xffd98a, 12, 0.9);
    g.fx.burst(this.x, this.z, 0xffd98a, 40, 15, 1.0);
    g.enemyTargetsNear(this.x, this.z, 8).forEach((e) => { g.damageEnemy(e, 90, { element: 'void', canCrit: false }); e.stun(1.0); });
    g.ui.toast('신명이 터진다');
  }

  heal(v) {
    if (this.dead) return;
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + v);
    if (this.hp > before) this.g.fx.damage(new THREE.Vector3(this.x, 2.1, this.z), '+' + Math.round(this.hp - before), 'heal');
  }

  onKill() {
    if (this.stats.healOnKill) this.heal(this.stats.healOnKill);
  }
}

