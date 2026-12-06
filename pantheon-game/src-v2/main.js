import * as THREE from 'three';
import { Engine } from './engine.js';
import { Sound } from './audio.js';
import { FX } from './fx.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { TitleScene } from './title.js';
import { REALMS } from './data.js';

const canvas = document.getElementById('gl');
const engine = new Engine(canvas);
const sound = new Sound();
const fx = new FX(engine.scene);
const game = new Game(engine, sound, fx, null);
const ui = new UI(game, sound);
game.ui = ui;

let titleScene = null;
let last = performance.now();
let fpsAcc = 0, fpsN = 0, fps = 60;

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
if (params.get('lowfx') === '1') { engine.setBloom(false); engine.renderer.setPixelRatio(0.7); }

function enterTitle() {
  if (titleScene) { titleScene.dispose(); titleScene = null; }
  game.state = 'title';
  titleScene = new TitleScene(engine.scene, REALMS[0]);
  titleScene.t = 0;
  ui.showTitle();
  engine.zoom = 1;
  $('#fade')?.classList.remove('on');
}
game.onTitle = enterTitle;

function disposeTitle() {
  if (titleScene) { titleScene.dispose(); titleScene = null; }
  engine.scene.fog = new THREE.FogExp2(0x05060a, 0.019);
}
game.onStart = disposeTitle;

// ── 오디오 잠금 해제 ─────────────────────────────────────
function unlockAudio() {
  sound.resume();
  if (game.state === 'title') sound.startMusic(0);
  else if (game.realmIndex != null) sound.setRealm(game.realmIndex);
}
addEventListener('pointerdown', unlockAudio, { once: true });
addEventListener('keydown', unlockAudio, { once: true });

// ── 터치/버튼 바인딩 ─────────────────────────────────────
const input = engine.input;
const holdBtn = (id, down, up) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); down(); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointerup', (e) => { e.preventDefault(); up && up(); });
  el.addEventListener('pointercancel', () => { up && up(); });
  el.addEventListener('pointerleave', () => { up && up(); });
};
holdBtn('tb-attack', () => { input.mouseDown = true; input.attackPressed = true; }, () => { input.mouseDown = false; });
holdBtn('tb-dash', () => { input.dashPressed = true; });
const ultBtn = document.getElementById('tb-ult');
if (ultBtn) ultBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (game.player) game.player.useUltimate(); });
document.querySelectorAll('#skillbar .skill').forEach((btn, i) => {
  btn.addEventListener('click', (e) => { e.stopPropagation(); if (game.player) game.player.useSkill(i); });
});

// ── 루프 ─────────────────────────────────────────────────
let started = false;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
  last = now;
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  engine.time += dt;

  if (!started) { started = true; }
  if (game.state === 'title' && titleScene) {
    titleScene.update(dt, engine.time, engine.camera);
    engine.scene.fog && (engine.scene.fog.color.setHex(0x05060a));
    engine.render();
    if (window.__PG) { window.__PG.fps = Math.round(fps); window.__PG.state = 'title'; }
    return;
  }
  game.update(dt);
  engine.render();
  if (window.__PG) { window.__PG.fps = Math.round(fps); window.__PG.state = game.state; }
}
requestAnimationFrame(frame);

// ── 부팅 ─────────────────────────────────────────────────
ui.showLoading(true);
setTimeout(() => {
  ui.showLoading(false);
  enterTitle();
  sound.setVolumes(game.save.settings.master / 100, game.save.settings.music / 100, game.save.settings.sfx / 100);
  sound.setMuted(!!game.save.settings.muted);
}, 550);

// ── 디버그/검증 API ──────────────────────────────────────
window.__PG.game = game;
window.__PG.ui = ui;
window.__PG.snapshot = () => ({
  state: game.state,
  realm: game.realm ? game.realm.id : null,
  realmIndex: game.realmIndex,
  wave: game.waveIndex,
  enemies: game.enemies.filter((e) => e.alive).length,
  boss: game.boss ? { name: game.boss.def.name, hp: Math.round(game.boss.hp), max: game.boss.maxHp, phase: game.boss.phase } : null,
  player: game.player ? { hp: Math.round(game.player.hp), max: game.player.maxHp, ult: Math.round(game.player.ult), x: +game.player.x.toFixed(2), z: +game.player.z.toFixed(2), skills: game.player.skills.slice(), relics: game.player.relics.slice(), element: game.player.element } : null,
  memory: game.save.memory,
  fps: Math.round(fps),
  errors: window.__PG.errors.length,
});
window.__PG.resource404 = () => performance.getEntriesByType('resource').filter((r) => r.responseStatus === 404 || (r.transferSize === 0 && r.decodedBodySize === 0 && /\.(js|css|woff2|png|html)$/.test(r.name))).map((r) => r.name);

if (DEBUG) {
  window.__PG.debug = {
    god(v = true) { game.godMode = v; return game.godMode; },
    killAll() { game.enemies.forEach((e) => e.hurt(999999)); if (game.boss && game.boss.alive) game.boss.hurt(999999); return true; },
    clearWave() { game.spawnQueue = []; game.enemies.forEach((e) => e.hurt(999999)); return true; },
    realm(n) { game.loadRealm(n, true); return n; },
    boss() { game.startBoss(); return true; },
    relic(id) { game.acquireRelic(REALMS[0].relics ? (window.__PG.relicById(id)) : null); },
    give(ids) { ids.forEach((id) => { const r = window.__PG.relicById(id); if (r) game.acquireRelic(r); }); return game.player.relics; },
    skipToBoss() { game.enemies.forEach((e) => e.hurt(999999)); game.spawnQueue = []; game.waveIndex = game.realm.waves.length - 1; game.startBoss(); return true; },
    winBoss() { if (game.boss) game.boss.hurt(999999); return true; },
    hp(v) { game.player.hp = v; return v; },
    hurtBoss(n) { if (game.boss) { game.boss.invuln = 0; game.boss.hurt(n); } return game.boss ? Math.round(game.boss.hp) : null; },
    phase2() { if (game.boss) { game.boss.invuln = 0; game.boss.hurt(game.boss.hp * 0.5 + 1); } return game.boss ? game.boss.phase : null; },
    ult(v = 100) { game.player.ult = v; return v; },
    tick(sec) { const step = 1 / 60; for (let i = 0; i < sec * 60; i++) game.update(step); return true; },
    hideBanners() { document.getElementById('banner').classList.add('hidden'); document.getElementById('boss-banner').classList.add('hidden'); clearTimeout(ui._bannerT); clearTimeout(ui._bossT); game.timers = []; game.state = 'playing'; return true; },
    forceBoss() { game.spawnQueue = []; game.enemies.forEach((e) => e.hurt(999999)); game.ui.clearBoss(); game.spawnBoss(); game.state = 'playing'; return game.boss.def.id; },
    finishBoss() { if (game.boss) { game.boss.invuln = 0; game.boss.hurt(9999999); } return true; },
    relicScreen() { game.showRelics(); return true; },
    endingChoice() { game.showEndingChoice(); return true; },
    clearScreen(kind = 'return') { game.finishRun(kind); return true; },
    deadScreen() { game.playerDeath(); return true; },
    wave(n) { game.startWave(n); return true; },
  };
  // 편의: 유물 조회
  window.__PG.relicById = (id) => (window.__RELIC_MAP || {})[id];
  import('./data.js').then((m) => { window.__RELIC_MAP = m.RELICS; });
}

window.addEventListener('load', () => {
  if (window.__PG) {
    const imgs = performance.getEntriesByType('resource').filter((r) => r.responseStatus === 404);
    window.__PG.notFound = imgs.map((r) => r.name);
  }
});

function $ (s) { return document.querySelector(s); }
