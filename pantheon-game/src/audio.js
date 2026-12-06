// 절차적 신화 음악·효과음 (Web Audio API). 외부 음원 없음.
export class Sound {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.masterVolume = 0.7;
    this.musicVolume = 0.55;
    this.sfxVolume = 0.8;
    this.muted = false;
    this.realmIndex = 0;
    this.bossMode = false;
    this.playing = false;
    this._timer = null;
    this._nextNote = 0;
    this._step = 0;
    this._bar = 0;
    this.enabled = true;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.enabled = false; return; }
    this.ctx = new AC();
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.masterVolume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22;
    this.master.connect(comp);
    comp.connect(ctx.destination);

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.musicVolume;
    this.musicGain.connect(this.master);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(this.master);

    // reverb
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this._impulse(2.1, 2.6);
    this.reverbGain = ctx.createGain();
    this.reverbGain.gain.value = 0.5;
    this.reverb.connect(this.reverbGain);
    this.reverbGain.connect(this.master);

    // noise buffer
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    this.ready = true;
    if (this.muted) this.master.gain.value = 0;
  }

  _impulse(duration, decay) {
    const ctx = this.ctx;
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setVolumes(master, music, sfx) {
    this.masterVolume = master; this.musicVolume = music; this.sfxVolume = sfx;
    if (!this.ready) return;
    this.master.gain.value = this.muted ? 0 : master;
    this.musicGain.gain.value = music;
    this.sfxGain.gain.value = sfx;
  }

  setMuted(m) {
    this.muted = m;
    if (this.ready) this.master.gain.setTargetAtTime(m ? 0 : this.masterVolume, this.ctx.currentTime, 0.08);
  }

  duck(v) {
    if (!this.ready) return;
    this.musicGain.gain.setTargetAtTime(this.musicVolume * v, this.ctx.currentTime, 0.15);
  }

  // ── 음악 ────────────────────────────────────────────────
  scales = [
    { root: 50, scale: [0, 2, 3, 5, 7, 8, 10], tempo: 82, mood: 'greek' },        // 도리안
    { root: 45, scale: [0, 2, 3, 5, 7, 9, 10], tempo: 74, mood: 'norse' },        // 에올리안
    { root: 52, scale: [0, 1, 4, 5, 7, 8, 11], tempo: 88, mood: 'egypt' },        // 히자즈
    { root: 48, scale: [0, 2, 3, 5, 7, 9, 11], tempo: 92, mood: 'korea' },        // 계면조풍
    { root: 47, scale: [0, 2, 3, 7, 8, 10, 11], tempo: 96, mood: 'japan' },       // 히라조시
    { root: 43, scale: [0, 1, 3, 5, 7, 8, 10], tempo: 70, mood: 'meso' },         // 프리지안
    { root: 45, scale: [0, 1, 3, 4, 6, 8, 10], tempo: 64, mood: 'void' },
  ];

  startMusic(realmIndex = 0) {
    this.init();
    if (!this.ready) return;
    this.realmIndex = realmIndex;
    this.playing = true;
    this._step = 0;
    this._bar = 0;
    this._nextNote = this.ctx.currentTime + 0.12;
    if (!this._timer) this._timer = setInterval(() => this._schedule(), 30);
  }

  setRealm(i) {
    this.realmIndex = i;
    this._step = 0;
    this._bar = 0;
    if (this.ready) this._nextNote = Math.max(this._nextNote, this.ctx.currentTime + 0.05);
  }

  setBoss(on) {
    this.bossMode = on;
  }

  stopMusic() { this.playing = false; }

  _schedule() {
    if (!this.playing || !this.ready) return;
    const s = this.scales[this.realmIndex % this.scales.length];
    const tempo = s.tempo * (this.bossMode ? 1.16 : 1);
    const spb = 60 / tempo / 2; // 8분음표
    while (this._nextNote < this.ctx.currentTime + 0.22) {
      this._playStep(this._nextNote, s, this._step);
      this._nextNote += spb;
      this._step++;
    }
  }

  _noteFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  _playStep(t, s, step) {
    const bar = Math.floor(step / 8);
    const beat = step % 8;
    const scl = s.scale;
    const root = s.root + (this.realmIndex === 6 ? 0 : 0);
    const scaleNote = (i) => {
      const oct = Math.floor(i / scl.length);
      return this._noteFreq(root + scl[((i % scl.length) + scl.length) % scl.length] + oct * 12);
    };

    // drone bass — every bar
    if (beat === 0) {
      this._tone(t, scaleNote(0) / 2, 0.9, 'sawtooth', 0.055, 900, 160);
      if (this.bossMode) this._tone(t + 0.02, scaleNote(4) / 2, 1.2, 'sawtooth', 0.04, 700, 140);
    }
    // frame drum
    if (this.bossMode) {
      if (beat === 0 || beat === 3 || beat === 4 || beat === 6) this._drum(t, 0.2, 70);
      if (beat === 2 || beat === 7) this._noiseHit(t, 0.06, 1800, 0.09);
    } else {
      if (beat === 0 || beat === 4) this._drum(t, 0.16, 62);
      if (beat === 3) this._drum(t, 0.09, 96);
    }
    // pluck melody
    const mel = [0, 2, 4, 2, 5, 4, 3, 1];
    if (beat % 2 === 0 || Math.random() < 0.22) {
      const idx = mel[(step + bar) % mel.length] + (bar % 2 ? 3 : 0);
      this._pluck(t, scaleNote(idx), 0.5, 0.12);
    }
    // pad chord every 2 bars
    if (beat === 0 && bar % 2 === 0) {
      const chord = [0, 2, 4];
      chord.forEach((c, k) => this._tone(t + k * 0.01, scaleNote(c) * 2, 2.6, 'triangle', 0.028, 1800, 900));
    }
    // distant bell / breath
    if (bar % 4 === 3 && beat === 6) {
      this._bell(t, scaleNote(6) * 2, 0.18);
    }
  }

  _tone(t, freq, dur, type, vol, cutStart, cutEnd) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutStart, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(80, cutEnd), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g);
    g.connect(this.musicGain); g.connect(this.reverb);
    o.start(t); o.stop(t + dur + 0.05);
  }

  _pluck(t, freq, dur, vol) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(4200, t);
    f.frequency.exponentialRampToValueAtTime(900, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g);
    g.connect(this.musicGain); g.connect(this.reverb);
    o.start(t); o.stop(t + dur + 0.02);
  }

  _bell(t, freq, vol) {
    const ctx = this.ctx;
    [1, 2.76, 5.4].forEach((m, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol / (i + 1.6), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o.connect(g); g.connect(this.musicGain); g.connect(this.reverb);
      o.start(t); o.stop(t + 2.3);
    });
  }

  _drum(t, vol, freq) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 2.2, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.28);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g); g.connect(this.musicGain); g.connect(this.reverb);
    o.start(t); o.stop(t + 0.35);
    this._noiseHit(t, 0.05, 420, vol * 0.5);
  }

  _noiseHit(t, dur, cut, vol) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = cut; f.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.musicGain); g.connect(this.reverb);
    src.start(t); src.stop(t + dur + 0.02);
  }

  // ── 효과음 ──────────────────────────────────────────────
  sfx(name, vol = 1) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + 0.001;
    const S = this.sfxGain;
    const N = this.noise;
    const mk = (type, f0, f1, dur, v, dest = S) => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v * vol, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + dur + 0.02);
    };
    const noise = (dur, cut, q, v, sweepTo) => {
      const src = this.ctx.createBufferSource(); src.buffer = N;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(cut, t); f.Q.value = q;
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(v * vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(S); g.connect(this.reverb);
      src.start(t); src.stop(t + dur + 0.03);
    };
    switch (name) {
      case 'swing': noise(0.16, 900, 1.4, 0.28, 2600); break;
      case 'hit': noise(0.09, 1800, 1.1, 0.4, 700); mk('square', 180, 60, 0.09, 0.16); break;
      case 'heavy': noise(0.26, 500, 0.7, 0.55, 120); mk('sine', 110, 38, 0.3, 0.5); break;
      case 'dash': noise(0.24, 400, 0.8, 0.28, 1800); break;
      case 'hurt': mk('sawtooth', 220, 70, 0.28, 0.22); noise(0.14, 700, 0.7, 0.25, 200); break;
      case 'cast': [660, 880, 1320].forEach((f, i) => this._sfxBlip(f, 0.06, 0.14 / (i + 1), i * 60)); break;
      case 'beam': mk('sawtooth', 1400, 300, 0.4, 0.14); noise(0.35, 3200, 1.2, 0.2, 900); break;
      case 'explode': noise(0.5, 320, 0.6, 0.6, 80); mk('sine', 90, 30, 0.5, 0.4); break;
      case 'heal': [520, 780, 1040].forEach((f, i) => this._sfxBlip(f, 0.35, 0.1, i * 90)); break;
      case 'ui': this._sfxBlip(1100, 0.05, 0.1, 0); break;
      case 'select': this._sfxBlip(520, 0.12, 0.12, 0); this._sfxBlip(780, 0.2, 0.08, 60); break;
      case 'boss': mk('sawtooth', 70, 45, 1.4, 0.4); noise(1.2, 180, 0.6, 0.25, 60); break;
      case 'roar': mk('sawtooth', 120, 55, 0.9, 0.32); mk('square', 62, 41, 0.9, 0.14); break;
      case 'death': mk('sine', 180, 30, 1.6, 0.3); noise(1.4, 300, 0.5, 0.2, 60); break;
      case 'victory': [523, 659, 784, 1047].forEach((f, i) => this._sfxBlip(f, 1.4, 0.09, i * 120)); break;
      case 'level': [440, 554, 659, 880].forEach((f, i) => this._sfxBlip(f, 0.6, 0.09, i * 70)); break;
      case 'ult': mk('sawtooth', 300, 900, 0.5, 0.2); noise(0.7, 1200, 1.0, 0.35, 4000); break;
      case 'warn': this._sfxBlip(300, 0.14, 0.08, 0); break;
      case 'click': this._sfxBlip(1800, 0.03, 0.05, 0); break;
    }
  }

  _sfxBlip(freq, dur, vol, delayMs = 0) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + delayMs / 1000;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.sfxGain); g.connect(this.reverb);
    o.start(t); o.stop(t + dur + 0.02);
  }
}
