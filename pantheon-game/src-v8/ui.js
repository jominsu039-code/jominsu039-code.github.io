import { REALMS, FINAL_REALM, RELICS, ELEMENTS, META_UPGRADES, ENDINGS } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

export class UI {
  constructor(game, sound) {
    this.g = game;
    this.sound = sound;
    this.screen = 'title';
    this.currentRealm = REALMS[0];
    this.boss = null;
    this.hudOn = false;
    this.mobile = false;
    this.bind();
    this.buildCodex();
    this.applySettings();
    this.toastEl = document.createElement('div');
    this.toastEl.id = 'toast';
    this.toastEl.style.cssText = 'position:absolute;left:50%;bottom:19%;transform:translateX(-50%);font-family:var(--serif);font-size:13px;letter-spacing:.1em;color:#e9dfc9;background:rgba(6,6,10,.55);border:1px solid rgba(217,184,120,.2);padding:7px 18px;opacity:0;transition:opacity .3s;pointer-events:none;z-index:7;white-space:nowrap;max-width:88vw;text-align:center;';
    $('#app').appendChild(this.toastEl);
    this.memoryEl = document.createElement('div');
    this.memoryEl.style.cssText = 'position:absolute;left:50%;top:13%;transform:translateX(-50%);font-size:12px;letter-spacing:.14em;color:#d9b878;opacity:0;transition:opacity .4s, transform .4s;pointer-events:none;z-index:7;text-shadow:0 2px 10px #000;';
    $('#app').appendChild(this.memoryEl);
    this.memoryTimer = null;
    this.toastTimer = null;
    this.hintTimer = null;
    if (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window) this.mobile = true;
  }

  // ── 공통 ───────────────────────────────────────────────
  bind() {
    const on = (sel, fn) => { const el = $(sel); if (el) el.addEventListener('click', (e) => { this.sound.sfx('ui'); fn(e); }); };
    on('#btn-start', () => this.g.uiStart());
    on('#btn-codex', () => this.openCodex());
    on('#btn-settings', () => this.openSettings());
    on('#btn-sound-title', () => this.toggleMute());
    on('#btn-mute', () => this.toggleMute());
    on('#btn-pause', () => this.g.uiPause());
    $$('.close-btn').forEach((b) => b.addEventListener('click', () => this.closePanel(b.dataset.close)));
    on('#btn-resume', () => this.g.uiResume());
    on('#btn-pause-settings', () => this.openSettings(true));
    on('#btn-abandon', () => { if (confirm('이번 여정을 포기하고 타이틀로 돌아갈까요? 획득한 기억은 유지됩니다.')) this.g.uiAbandon(); });
    on('#btn-retry', () => this.g.uiRetry());
    on('#btn-dead-title', () => this.g.uiToTitle());
    on('#btn-clear-title', () => this.g.uiToTitle());
    on('#btn-ngplus', () => this.g.uiNGPlus());
    on('#btn-end-return', () => this.g.finishRun('return'));
    on('#btn-end-take', () => this.g.finishRun('take'));
    on('#btn-reset', () => {
      if (confirm('저장된 기억·도감·강화가 모두 사라집니다. 계속할까요?')) {
        try { localStorage.removeItem('pantheon_save_v1'); } catch (e) {}
        location.reload();
      }
    });
    // 설정
    const vol = $('#set-volume'), mus = $('#set-music'), sfx = $('#set-sfx');
    vol.addEventListener('input', () => { this.g.save.settings.master = +vol.value; $('#set-volume-val').textContent = vol.value; this.applyAudio(); this.persistSoon(); });
    mus.addEventListener('input', () => { this.g.save.settings.music = +mus.value; $('#set-music-val').textContent = mus.value; this.applyAudio(); this.persistSoon(); });
    sfx.addEventListener('input', () => { this.g.save.settings.sfx = +sfx.value; $('#set-sfx-val').textContent = sfx.value; this.applyAudio(); this.persistSoon(); });
    const tgl = (sel, key, fn) => {
      const el = $(sel);
      el.addEventListener('click', () => {
        const cur = this.g.save.settings[key];
        this.g.save.settings[key] = !cur;
        el.classList.toggle('on', !cur); el.classList.toggle('off', cur);
        el.textContent = !cur ? '켜짐' : '꺼짐';
        this.sound.sfx('ui');
        if (fn) fn(!cur);
        this.persistSoon();
      });
    };
    tgl('#set-shake', 'shake', (v) => this.g.engine.setShake(v));
    tgl('#set-damage', 'damage', (v) => { this.g.fx.damageEnabled = v; });
    tgl('#set-bloom', 'bloom', (v) => this.g.engine.setBloom(v));
    tgl('#set-touch', 'touch', (v) => this.setMobileControls(v));

    // 키보드
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.screen === 'codex' || this.screen === 'settings') this.closePanel(this.screen);
        else if (this.screen === 'playing') this.g.uiPause();
        else if (this.screen === 'paused') this.g.uiResume();
      }
    });
  }

  persistSoon() { clearTimeout(this._pt); this._pt = setTimeout(() => this.g.persist(), 250); }

  applyAudio() {
    const s = this.g.save.settings;
    this.sound.setVolumes(s.master / 100, s.music / 100, s.sfx / 100);
    this.sound.setMuted(!!s.muted);
  }

  applySettings() {
    const s = this.g.save.settings;
    $('#set-volume').value = s.master; $('#set-volume-val').textContent = s.master;
    $('#set-music').value = s.music; $('#set-music-val').textContent = s.music;
    $('#set-sfx').value = s.sfx; $('#set-sfx-val').textContent = s.sfx;
    const setTgl = (sel, v) => { const el = $(sel); el.classList.toggle('on', !!v); el.classList.toggle('off', !v); el.textContent = v ? '켜짐' : '꺼짐'; };
    setTgl('#set-shake', s.shake); setTgl('#set-damage', s.damage); setTgl('#set-bloom', s.bloom); setTgl('#set-touch', s.touch);
    this.g.engine.setShake(s.shake);
    this.g.engine.setBloom(s.bloom);
    this.g.fx.damageEnabled = s.damage;
    this.applyAudio();
    if (s.muted) { $('#btn-mute').textContent = '×'; $('#btn-sound-title').textContent = '×'; }
    this.setMobileControls(s.touch || this.mobile);
  }

  setMobileControls(v) {
    const el = $('#mobile-controls');
    if (!el) return;
    if (v) el.classList.remove('hidden'); else el.classList.add('hidden');
    document.body.classList.toggle('touch', !!v);
  }

  toggleMute() {
    this.g.save.settings.muted = !this.g.save.settings.muted;
    this.sound.setMuted(this.g.save.settings.muted);
    const t = this.g.save.settings.muted ? '×' : '♪';
    $('#btn-mute').textContent = t; $('#btn-sound-title').textContent = t;
    this.persistSoon();
    if (!this.g.save.settings.muted) this.sound.sfx('ui');
  }

  hideAllScreens() { $$('.screen').forEach((s) => s.classList.add('hidden')); }

  showTitle() {
    this.screen = 'title';
    this.hideAllScreens();
    $('#screen-title').classList.remove('hidden');
    $('#hud').classList.add('hidden');
    this.updateTitleMeta();
  }

  updateTitleMeta() {
    const s = this.g.save;
    $('#title-memory').textContent = `기억의 파편 ${s.memory}`;
    $('#title-best').textContent = s.best ? `최고 기록 ${s.best}` : '최고 기록 —';
  }

  showHud(on) {
    this.hudOn = on;
    $('#hud').classList.toggle('hidden', !on);
  }

  openScreen(id, name) {
    this.screen = name;
    this.hideAllScreens();
    $('#screen-' + id).classList.remove('hidden');
  }

  closeScreen() {
    this.screen = 'playing';
    this.hideAllScreens();
    if (['playing', 'bossIntro', 'bossDead'].includes(this.g.state)) { $('#hud').classList.remove('hidden'); }
  }

  quietHud() {
    $('#hud').classList.add('hidden');
    this.toastEl.style.opacity = '0';
    const h = $('#hint'); if (h) h.classList.add('hidden');
  }

  closePanel(which) {
    if (which === 'settings' && this.fromPause) { this.fromPause = false; this.openScreen('pause', 'paused'); return; }
    if (this.g.state === 'playing' || this.g.state === 'bossIntro') { this.closeScreen(); return; }
    this.showTitle();
  }

  // ── 배너 ───────────────────────────────────────────────
  banner(realm, index, cb) {
    const b = $('#banner');
    $('#banner-ch').textContent = `CHAPTER ${realm.chapter}`;
    $('#banner-name').textContent = realm.name;
    $('#banner-en').textContent = realm.en;
    $('#banner-tag').textContent = realm.tagline;
    b.classList.remove('hidden');
    b.querySelector('.banner-inner').style.animation = 'none';
    void b.offsetWidth;
    b.querySelector('.banner-inner').style.animation = 'bannerIn 1s ease both';
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(() => {
      b.classList.add('hidden');
      cb && cb();
    }, 2500);
  }

  bossBanner(def, realm, cb) {
    const b = $('#boss-banner');
    $('#bb-kicker').textContent = realm.culture + ' · ' + realm.name;
    $('#bb-name').textContent = def.name;
    $('#bb-en').textContent = def.en;
    $('#bb-title').textContent = def.title;
    $('#bb-weak').textContent = '약점 · ' + ELEMENTS[def.weakness].name;
    b.classList.remove('hidden');
    this.sound.sfx('roar');
    clearTimeout(this._bossT);
    this._bossT = setTimeout(() => { b.classList.add('hidden'); cb && cb(); }, 2400);
  }

  waveBanner(n, total) {
    this.toast(`WAVE ${n} / ${total}`);
  }

  toast(text) {
    this.toastEl.textContent = text;
    this.toastEl.style.opacity = '1';
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toastEl.style.opacity = '0'; }, 1600);
  }

  memoryGain(n) {
    this.memoryEl.textContent = `+ ${n} 기억`;
    this.memoryEl.style.opacity = '1';
    this.memoryEl.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(this.memoryTimer);
    this.memoryTimer = setTimeout(() => {
      this.memoryEl.style.opacity = '0';
      this.memoryEl.style.transform = 'translateX(-50%) translateY(-8px)';
    }, 700);
  }

  hint(text, dur = 4000) {
    const el = $('#hint');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => el.classList.add('hidden'), dur);
  }

  // ── HUD ───────────────────────────────────────────────
  setRealm(realm, index, wave, total) {
    this.currentRealm = realm;
    $('#hud-chapter').textContent = realm.chapter;
    $('#hud-realm').textContent = realm.name;
    $('#hud-wave').textContent = index >= REALMS.length ? 'FINAL' : `WAVE ${wave + 1} / ${Math.max(1, total)}`;
    const e = ELEMENTS[realm.element];
    $('#hud-element').textContent = '무명';
    $('#hud-element').style.color = '#cfc4ad';
  }

  updatePlayer(p) {
    if (!p) return;
    const pct = Math.max(0, p.hp / p.maxHp) * 100;
    $('#hp-fill').style.width = pct + '%';
    $('#hp-text').textContent = `${Math.max(0, Math.ceil(p.hp))} / ${Math.round(p.maxHp)}`;
    $('#hp-fill').style.background = pct < 30 ? 'linear-gradient(90deg,#8a2a22,#e0574a)' : 'linear-gradient(90deg,#9c7b3f,#e6cb98)';
    const up = Math.min(100, p.ult);
    $('#ult-fill').style.width = up + '%';
    $('.ultbar').classList.toggle('ready', up >= 100);
    const el = ELEMENTS[p.element] || null;
    $('#hud-element').textContent = el ? el.name : '무명';
    $('#hud-element').style.color = el ? el.css : '#cfc4ad';
    $('#hud-element').style.borderColor = el ? el.css : 'rgba(207,196,173,.4)';
  }

  updateUlt(p) { this.updatePlayer(p); }

  clearSkills(p) {
    const bar = $('#skillbar');
    $$('.skill', bar).forEach((btn, i) => {
      const id = p && p.skills[i];
      const relic = id ? RELICS[id] : null;
      btn.classList.toggle('empty', !relic);
      btn.classList.toggle('ready', !!relic);
      btn.querySelector('.ico').textContent = relic ? relic.icon : '—';
      btn.title = relic ? `${relic.name} — ${relic.desc}` : '빈 슬롯';
      btn.querySelector('.cd').style.setProperty('--p', '0%');
    });
    if (p) this.updateRelics(p);
  }

  updateSkills(p) {
    if (!p) return;
    $$('#skillbar .skill').forEach((btn, i) => {
      const id = p.skills[i];
      const relic = id ? RELICS[id] : null;
      if (relic) {
        const cd = p.cooldowns[i];
        const max = relic.cd * p.stats.skillCd;
        const pct = cd > 0 ? Math.min(100, (cd / max) * 100) : 0;
        btn.querySelector('.cd').style.setProperty('--p', pct + '%');
        btn.classList.toggle('ready', cd <= 0);
      }
    });
  }

  flashSkill(i) {
    const btn = $$('#skillbar .skill')[i];
    if (!btn) return;
    btn.classList.remove('flash'); void btn.offsetWidth; btn.classList.add('flash');
  }

  updateRelics(p) {
    const wrap = $('#relic-icons');
    wrap.innerHTML = '';
    (p.relics || []).forEach((id) => {
      const r = RELICS[id];
      if (!r) return;
      const s = document.createElement('span');
      s.textContent = r.icon;
      s.title = r.name;
      s.style.color = ELEMENTS[r.element]?.css || '#cdbb95';
      s.style.borderColor = (ELEMENTS[r.element]?.css || '#cdbb95') + '66';
      wrap.appendChild(s);
    });
  }

  combo(n) {
    const el = $('#combo');
    if (n >= 3) {
      el.classList.remove('hidden');
      el.classList.add('show');
      el.querySelector('b').textContent = n;
      clearTimeout(this._comboT);
      this._comboT = setTimeout(() => el.classList.remove('show'), 1800);
    } else {
      el.classList.remove('show');
    }
  }

  // ── 보스 바 ────────────────────────────────────────────
  setBoss(b) {
    this.boss = b;
    const bar = $('#bossbar');
    bar.classList.remove('hidden');
    $('#boss-name').textContent = b.def.name;
    $('#boss-title').textContent = b.def.title;
    $('#boss-weak').textContent = '약점 · ' + ELEMENTS[b.def.weakness].name;
    $('#boss-hp').style.width = '100%';
    this.uiPhase = 1;
  }

  updateBoss(b) {
    if (!b) return;
    const pct = Math.max(0, b.hp / b.maxHp) * 100;
    $('#boss-hp').style.width = pct + '%';
    $('#boss-hp').style.background = b.phase === 2 ? 'linear-gradient(90deg,#6a1a5a,#c04a6a)' : 'linear-gradient(90deg,#8d2f2c,#d05a46)';
    const ph = $('#boss-phase');
    if (ph) ph.style.left = '55%';
  }

  phaseChange(b) {
    this.toast(`${b.def.name} — 2페이즈`);
    this.sound.sfx('roar');
    $('#boss-hp').style.background = 'linear-gradient(90deg,#6a1a5a,#c04a6a)';
  }

  clearBoss() {
    this.boss = null;
    $('#bossbar').classList.add('hidden');
  }

  // ── 결과 ───────────────────────────────────────────────
  statsGrid(el, g) {
    const s = g.stats || { kills: 0, damage: 0, taken: 0, time: 0 };
    el.innerHTML = `
      <div><b>${s.kills}</b><span>처치</span></div>
      <div><b>${Math.round(s.damage)}</b><span>가한 피해</span></div>
      <div><b>${Math.round(s.time / 60)}분</b><span>생존 시간</span></div>
      <div><b>${g.run ? g.run.memoryEarned : 0}</b><span>획득 기억</span></div>`;
  }

  showDead(g) {
    this.screen = 'dead';
    this.hideAllScreens();
    $('#screen-dead').classList.remove('hidden');
    $('#hud').classList.add('hidden');
    $('#dead-line').textContent = `${g.realm.name}에서 이름이 흩어졌다. 다시 그 신화부터 걸을 수 있다.`;
    this.statsGrid($('#dead-stats'), g);
    this.sound.duck(0.25);
  }

  showClear(g, lines) {
    this.screen = 'clear';
    this.hideAllScreens();
    $('#screen-clear').classList.remove('hidden');
    $('#hud').classList.add('hidden');
    $('#clear-title').textContent = lines.title;
    $('#clear-sub').textContent = lines.en;
    $('#ending-lines').innerHTML = lines.lines.map((l) => `<p>${l}</p>`).join('');
    this.statsGrid($('#clear-stats'), g);
    $('#ngplus-label').textContent = `균열 +1 · 현재 ${g.save.ascension || 0}`;
    this.sound.duck(0.3);
  }

  showEndingChoice() {
    this.screen = 'endingChoice';
    this.hideAllScreens();
    $('#screen-ending-choice').classList.remove('hidden');
    $('#hud').classList.add('hidden');
  }

  // ── 일시정지 ───────────────────────────────────────────
  showPause(g) {
    this.quietHud();
    this.screen = 'paused';
    this.hideAllScreens();
    $('#screen-pause').classList.remove('hidden');
    const s = g.stats;
    $('#pause-stats').innerHTML = `${g.realm.name} · ${g.boss ? '보스전' : 'WAVE ' + (g.waveIndex + 1)}<br/>처치 ${s.kills} · 가한 피해 ${Math.round(s.damage)} · 기억 ${g.run ? g.run.memoryEarned : 0}`;
  }

  // ── 유물 선택 ──────────────────────────────────────────
  showRelics(choices, onPick) {
    this.quietHud();
    this.screen = 'relic';
    this.hideAllScreens();
    $('#screen-relic').classList.remove('hidden');
    const wrap = $('#relic-cards');
    wrap.innerHTML = '';
    const p = this.g.player;
    const full = p.skills.every((s) => s);
    choices.forEach((r) => {
      const el = ELEMENTS[r.element];
      const card = document.createElement('button');
      card.className = 'relic-card';
      card.innerHTML = `
        <div class="rc-top"><span class="rc-icon">${r.icon}</span><span class="rc-kind">${r.kind === 'skill' ? '권능' : '패시브'}</span></div>
        <h3>${r.name}</h3>
        <div class="rc-en">${r.en}</div>
        <p>${r.desc}</p>
        <div class="rc-flavor">${r.flavor}</div>
        <div class="rc-elem" style="color:${el.css}">${el.name}</div>`;
      card.addEventListener('click', () => {
        this.sound.sfx('select');
        if (r.kind === 'skill' && full) {
          this.askSlot((slot) => { if (slot !== null) onPick(r, slot); });
        } else onPick(r, null);
      });
      wrap.appendChild(card);
    });
    $('#relic-slot-pick').classList.add('hidden');
  }

  askSlot(cb) {
    const box = $('#relic-slot-pick');
    box.classList.remove('hidden');
    const p = this.g.player;
    $$('button', box).forEach((b) => {
      b.onclick = () => {
        const s = b.dataset.slot;
        if (s === 'cancel') { box.classList.add('hidden'); cb(null); return;
        }
        this.sound.sfx('select');
        box.classList.add('hidden');
        cb(+s);
      };
      if (b.dataset.slot !== 'cancel') {
        const id = p.skills[+b.dataset.slot];
        b.textContent = `${b.dataset.slot === '0' ? 'Q' : b.dataset.slot === '1' ? 'E' : 'R'} · ${id ? RELICS[id].name.slice(0, 6) : '빈'}`;
      }
    });
  }

  // ── 도감 ───────────────────────────────────────────────
  buildCodex() {
    const tabs = $('#codex-tabs');
    tabs.innerHTML = '';
    const all = [...REALMS, FINAL_REALM];
    all.forEach((r) => {
      const b = document.createElement('button');
      b.className = 'codex-tab';
      b.dataset.id = r.id;
      b.innerHTML = `<b>${r.culture}</b><small>${r.chapter}</small>`;
      b.addEventListener('click', () => { this.sound.sfx('click'); this.renderCodex(r.id); });
      tabs.appendChild(b);
    });
    const altar = document.createElement('button');
    altar.className = 'codex-tab';
    altar.dataset.id = 'altar';
    altar.innerHTML = `<b>기억의 제단</b><small>ALTAR</small>`;
    altar.addEventListener('click', () => { this.sound.sfx('click'); this.renderAltar(); });
    tabs.appendChild(altar);
  }

  openCodex() {
    this.quietHud();
    this.screen = 'codex';
    this.hideAllScreens();
    $('#screen-codex').classList.remove('hidden');
    const seen = this.g.save.seen || [];
    const first = [...REALMS, FINAL_REALM].find((r) => seen.includes(r.id)) || REALMS[0];
    this.renderCodex(first.id);
  }

  renderCodex(id) {
    const all = [...REALMS, FINAL_REALM];
    const realm = all.find((r) => r.id === id) || REALMS[0];
    this.codexRealm = realm;
    $$('.codex-tab').forEach((t) => t.classList.toggle('active', t.dataset.id === realm.id));
    $('#codex-en').textContent = realm.en;
    $('#codex-name').textContent = realm.name;
    $('#codex-tagline').textContent = realm.tagline;
    const src = $('#codex-sources');
    src.innerHTML = '';
    (realm.sources || []).forEach((s) => {
      const a = document.createElement('a');
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = s.label;
      src.appendChild(a);
    });
    if (!(realm.sources || []).length) src.innerHTML = '<span style="font-size:10.5px;color:#6f685c">원전 출처 — 해당 없음(게임 오리지널)</span>';
    const seen = (this.g.save.seen || []).includes(realm.id);
    const list = $('#codex-list');
    list.innerHTML = '';
    realm.codex.forEach((entry) => {
      const unlocked = seen || entry.type === 'god' || entry.type === 'place' || entry.id.startsWith('h_');
      const b = document.createElement('button');
      b.className = 'codex-item';
      b.innerHTML = `<span class="ci-sigil">${'◇'}</span>
        <span><b>${unlocked ? entry.name : '??? '}</b><small>${unlocked ? entry.en : '미발견'}</small></span>
        ${unlocked ? '' : '<span class="lock">봉인</span>'}`;
      if (unlocked) b.addEventListener('click', () => { this.sound.sfx('click'); this.renderEntry(entry); $$('.codex-item').forEach((x) => x.classList.remove('active')); b.classList.add('active'); });
      else b.addEventListener('click', () => { this.sound.sfx('warn'); this.toast('그 신화의 영역을 걸어야 열린다'); });
      list.appendChild(b);
    });
    $('#codex-detail').innerHTML = '<div class="cd-empty">항목을 선택하세요.</div>';
    if (realm.codex.length) this.renderEntry(realm.codex[0]);
  }

  renderEntry(e) {
    const tag = e.type === 'god' ? '신격' : e.type === 'beast' ? '존재' : e.type === 'relic' ? '유물' : '장소';
    $('#codex-detail').innerHTML = `
      <div class="cd-kicker">${tag}</div>
      <h3 class="cd-name">${e.name}</h3>
      <div class="cd-en">${e.en}</div>
      <div class="cd-block"><span class="cd-tag tag-myth">원전</span><p>${e.myth}</p></div>
      <div class="cd-block"><span class="cd-tag tag-made">창작</span><p>${e.creation}</p></div>`;
  }

  renderAltar() {
    $$('.codex-tab').forEach((t) => t.classList.toggle('active', t.dataset.id === 'altar'));
    const realm = { name: '기억의 제단', en: 'ALTAR OF MEMORY', tagline: '모은 기억으로 육체와 손을 벼린다. 이 강화는 모든 여정에 적용된다.', sources: [], codex: [] };
    $('#codex-en').textContent = realm.en;
    $('#codex-name').textContent = realm.name;
    $('#codex-tagline').textContent = realm.tagline;
    $('#codex-sources').innerHTML = `<span style="font-size:11px;color:#d9b878">보유 기억의 파편 — ${this.g.save.memory}</span>`;
    const list = $('#codex-list');
    list.innerHTML = '';
    META_UPGRADES.forEach((u) => {
      const lvl = this.g.save.upgrades[u.id] || 0;
      const cost = u.cost[lvl];
      const maxed = lvl >= u.max;
      const b = document.createElement('button');
      b.className = 'codex-item';
      b.innerHTML = `<span class="ci-sigil">${maxed ? '◇' : '+'}</span><span><b>${u.name} ${lvl}/${u.max}</b><small>${u.desc}${maxed ? ' · 완료' : ' · ' + cost + ' 기억'}</small></span>`;
      b.addEventListener('click', () => {
        if (maxed) { this.toast('이미 완성된 강화다'); return; }
        if (this.g.save.memory < cost) { this.sound.sfx('warn'); this.toast('기억이 부족하다'); return; }
        this.g.save.memory -= cost;
        this.g.save.upgrades[u.id] = lvl + 1;
        this.g.persist();
        this.sound.sfx('level');
        this.renderAltar();
      });
      list.appendChild(b);
    });
    $('#codex-detail').innerHTML = `<div class="cd-kicker">META</div><h3 class="cd-name">강화</h3><div class="cd-en">영구 적용</div>
      <div class="cd-block"><span class="cd-tag tag-made">창작</span><p>기억의 파편은 적을 처치하고 신화를 돌파할 때 쌓인다. 강화는 이 기기에 저장되며, 균열이 열려도 유지된다.</p></div>
      <div class="cd-block"><span class="cd-tag tag-myth">기록</span><p>최고 기록 ${this.g.save.best || 0} · 클리어 ${this.g.save.clears || 0}회 · 균열 ${this.g.save.ascension || 0}</p></div>`;
  }

  openSettings(fromPause = false) {
    this.quietHud();
    this.fromPause = fromPause;
    this.prevScreen = this.screen;
    this.screen = 'settings';
    this.hideAllScreens();
    $('#screen-settings').classList.remove('hidden');
    this.applySettings();
  }

  // ── 시작 화면 연출 ─────────────────────────────────────
  showLoading(v) { $('#loading').classList.toggle('hidden', !v); }
}
