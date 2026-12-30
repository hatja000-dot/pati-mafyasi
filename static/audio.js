/**
 * BATU BOARD — High-Impact Procedural Noir Foley & Weapon Sound Engine (Zero-Asset WebAudio DSP)
 *  - Built-in smoky speakeasy room reverb bus + master studio dynamics compressor
 *  - Unique per-pistol signature gunshots (.38 Revolver, Silenced 9mm, Chrome/Crimson 9mm + brass casing ping,
 *    Golden Desert Eagle .50 AE cannon, Sci-Fi Noir Laser Pulse)
 *  - Authentic two-stage Semi-Auto Slide Rack & Press-Check foley + Revolver Cylinder Ratchet & Snap
 *  - Tactile poker-card snap, weighted gun-drop wood/felt impact, metallic dry-fire click, casino coin cascade
 */

class PatiAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.reverbGain = null;
    this.noiseBuf = null;
    this.muted = localStorage.getItem("pati_muted") === "1";

    // Royalty-free chill speakeasy lounge background music (non-intrusive default 28% volume)
    this.bgmEnabled = localStorage.getItem("pati_bgm_enabled") !== "0";
    const savedVol = parseFloat(localStorage.getItem("pati_bgm_vol"));
    this.bgmVolume = Number.isFinite(savedVol) ? Math.max(0, Math.min(1, savedVol)) : 0.28;
    this.bgmAudio = null;
    this._bgmDuckMul = 1.0;
    this._bgmFadeMul = 0.0;
    this._bgmFadeRaf = null;
    this._bgmDuckTimer = null;
    this._bgmUnlocked = false;
    this._bindBgmLifecycle();
  }

  _bindBgmLifecycle() {
    if (typeof window === "undefined") return;
    const unlock = () => {
      this._bgmUnlocked = true;
      if (this.bgmEnabled && !this.muted && !document.hidden) {
        this._startBgm(true);
      }
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      window.removeEventListener("touchstart", unlock, true);
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
    window.addEventListener("touchstart", unlock, true);

    document.addEventListener("visibilitychange", () => {
      if (!this.bgmAudio) return;
      if (document.hidden) {
        this._stopBgm(true);
      } else if (this._bgmUnlocked && this.bgmEnabled && !this.muted) {
        this._startBgm(true);
      }
    });
  }

  _ensureBgmEl() {
    if (this.bgmAudio) return this.bgmAudio;
    const el = new Audio("/assets/bgm_chill_lounge.mp3");
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;
    this.bgmAudio = el;
    return el;
  }

  _applyBgmGain() {
    if (!this.bgmAudio) return;
    const target = (this.muted || !this.bgmEnabled) ? 0 : (this.bgmVolume * this._bgmFadeMul * this._bgmDuckMul);
    this.bgmAudio.volume = Math.max(0, Math.min(1, target));
  }

  _fadeBgmTo(targetMul, durationMs = 1400, pauseAtZero = false) {
    if (this._bgmFadeRaf) cancelAnimationFrame(this._bgmFadeRaf);
    const startMul = this._bgmFadeMul;
    const t0 = performance.now();
    const step = (now) => {
      const u = Math.min(1, (now - t0) / Math.max(40, durationMs));
      const eased = u * u * (3 - 2 * u);
      this._bgmFadeMul = startMul + (targetMul - startMul) * eased;
      this._applyBgmGain();
      if (u < 1) {
        this._bgmFadeRaf = requestAnimationFrame(step);
      } else {
        this._bgmFadeRaf = null;
        if (pauseAtZero && targetMul <= 0.001 && this.bgmAudio) {
          this.bgmAudio.pause();
        }
      }
    };
    this._bgmFadeRaf = requestAnimationFrame(step);
  }

  _startBgm(gentleFade = true) {
    if (this.muted || !this.bgmEnabled) return;
    const el = this._ensureBgmEl();
    this._applyBgmGain();
    const p = el.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        this._fadeBgmTo(1.0, gentleFade ? 1600 : 280, false);
      }).catch(() => {});
    } else {
      this._fadeBgmTo(1.0, gentleFade ? 1600 : 280, false);
    }
  }

  _stopBgm(immediate = false) {
    if (!this.bgmAudio) return;
    if (immediate) {
      if (this._bgmFadeRaf) cancelAnimationFrame(this._bgmFadeRaf);
      this._bgmFadeMul = 0;
      this._applyBgmGain();
      this.bgmAudio.pause();
    } else {
      this._fadeBgmTo(0.0, 320, true);
    }
  }

  /** Gently ducks chill lounge music briefly during loud gunshots so SFX stays crisp */
  _duckBgm(factor = 0.42, holdMs = 850) {
    if (!this.bgmAudio || this.bgmAudio.paused) return;
    this._bgmDuckMul = factor;
    this._applyBgmGain();
    if (this._bgmDuckTimer) clearTimeout(this._bgmDuckTimer);
    this._bgmDuckTimer = setTimeout(() => {
      const start = this._bgmDuckMul;
      const t0 = performance.now();
      const recover = (now) => {
        const u = Math.min(1, (now - t0) / 700);
        this._bgmDuckMul = start + (1.0 - start) * u;
        this._applyBgmGain();
        if (u < 1) requestAnimationFrame(recover);
      };
      requestAnimationFrame(recover);
    }, holdMs);
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = Boolean(enabled);
    localStorage.setItem("pati_bgm_enabled", this.bgmEnabled ? "1" : "0");
    if (this.bgmEnabled && !this.muted) {
      this._bgmUnlocked = true;
      this._startBgm(true);
    } else {
      this._stopBgm(false);
    }
    return this.bgmEnabled;
  }

  toggleBgm() {
    return this.setBgmEnabled(!this.bgmEnabled);
  }

  setBgmVolume(vol) {
    const v = Math.max(0, Math.min(1, Number(vol)));
    if (!Number.isFinite(v)) return this.bgmVolume;
    this.bgmVolume = v;
    localStorage.setItem("pati_bgm_vol", String(Math.round(v * 100) / 100));
    this._applyBgmGain();
    if (v > 0 && this.bgmEnabled && !this.muted && this.bgmAudio && this.bgmAudio.paused) {
      this._bgmUnlocked = true;
      this._startBgm(false);
    }
    return this.bgmVolume;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this._initBus(this.ctx);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _initBus(ctx) {
    // Master dynamics compressor so loud shootouts punch hard with zero harsh clipping
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 14;
    comp.ratio.value = 6;
    comp.attack.value = 0.002;
    comp.release.value = 0.14;
    comp.connect(ctx.destination);
    this.master = comp;

    // Procedural dark brick-and-wood speakeasy lounge impulse response (0.72s warm noir tail)
    const irLen = Math.floor(ctx.sampleRate * 0.72);
    const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = irBuf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < irLen; i++) {
        const decay = Math.pow(1 - i / irLen, 3.1);
        const raw = (Math.random() * 2 - 1) * decay;
        lp = lp * 0.62 + raw * 0.38; // Warm dark lounge absorption
        d[i] = lp;
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = irBuf;
    const rg = ctx.createGain();
    rg.gain.value = 0.28;
    conv.connect(rg).connect(this.master);
    this.reverb = conv;
    this.reverbGain = rg;

    // Reusable 1.2s white noise buffer for crisp zero-GC foley bursts
    const nLen = Math.floor(ctx.sampleRate * 1.2);
    const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nd = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = nBuf;
  }

  _send(node, wet = 0.18) {
    if (!this.master) return;
    node.connect(this.master);
    if (wet > 0 && this.reverb) {
      const w = this.ctx.createGain();
      w.gain.value = wet;
      node.connect(w).connect(this.reverb);
    }
  }

  _noiseBurst(ctx, startTime, duration, { filterType = "bandpass", freq = 1400, endFreq = null, q = 1.2, vol = 0.2, wet = 0.15 } = {}) {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== null) {
      filt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
    }
    filt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
    src.connect(filt).connect(g);
    this._send(g, wet);
    src.start(startTime, Math.random() * 0.35, duration + 0.02);
  }

  _brassShellDrop(ctx, startTime) {
    // Two tiny high-Q metallic brass pings as a spent 9mm/.50 shell bounces on mahogany & felt!
    [0, 0.145].forEach((offset, idx) => {
      const t = startTime + offset;
      const base = idx === 0 ? 4150 : 4420;
      [base, base * 1.48].forEach((f, hi) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f + Math.random() * 140, t);
        const amp = (idx === 0 ? 0.032 : 0.018) * (hi === 0 ? 1 : 0.6);
        g.gain.setValueAtTime(amp, t);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.055);
        osc.connect(g);
        this._send(g, 0.25);
        osc.start(t);
        osc.stop(t + 0.06);
      });
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem("pati_muted", this.muted ? "1" : "0");
    if (this.muted) {
      this._stopBgm(false);
    } else if (this.bgmEnabled) {
      this._bgmUnlocked = true;
      this._startBgm(true);
    }
    return this.muted;
  }

  /** Crisp tactile poker-card / luxury casino switch click */
  playTick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noiseBurst(ctx, now, 0.032, { filterType: "bandpass", freq: 2400, endFreq: 1100, q: 2.2, vol: 0.09, wet: 0.08 });
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.038);
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(g);
    this._send(g, 0.05);
    osc.start(now);
    osc.stop(now + 0.048);
  }

  /** Authentic dry-fire metallic firing pin strike (hollow chamber CLICK!) */
  playClick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sharp steel hammer fall + firing pin ping
    [2450, 3920, 1180].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? "square" : "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.004);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.34, now + 0.038 + i * 0.005);
      g.gain.setValueAtTime(i === 0 ? 0.095 : 0.065, now + i * 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.048);
      osc.connect(g);
      this._send(g, 0.22);
      osc.start(now + i * 0.004);
      osc.stop(now + 0.055);
    });
    this._noiseBurst(ctx, now, 0.025, { filterType: "highpass", freq: 2600, q: 1.0, vol: 0.11, wet: 0.18 });
  }

  /** Signature per-pistol visceral gunshot with smoky speakeasy room tail! */
  playBang(weaponId = "pistol-classic") {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this._duckBgm(0.40, 880);
    const now = ctx.currentTime;
    const w = weaponId || "pistol-classic";

    if (w === "pistol-silenced") {
      // Iconic tactical SUPPRESSED PFFFT-THWACK + crisp slide action clack + quiet shell ping
      this._noiseBurst(ctx, now, 0.105, { filterType: "bandpass", freq: 2100, endFreq: 420, q: 1.35, vol: 0.36, wet: 0.25 });
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(220, now);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.085);
      tg.gain.setValueAtTime(0.32, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      thump.connect(tg);
      this._send(tg, 0.18);
      thump.start(now);
      thump.stop(now + 0.10);
      // Mechanical slide bolt click right behind the suppressed puff
      const bolt = ctx.createOscillator();
      const bg = ctx.createGain();
      bolt.type = "triangle";
      bolt.frequency.setValueAtTime(2950, now + 0.018);
      bolt.frequency.exponentialRampToValueAtTime(920, now + 0.055);
      bg.gain.setValueAtTime(0.11, now + 0.018);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.062);
      bolt.connect(bg);
      this._send(bg, 0.22);
      bolt.start(now + 0.018);
      bolt.stop(now + 0.068);
      this._brassShellDrop(ctx, now + 0.24);
      return;
    }

    if (w === "pistol-laser") {
      // Dark sci-fi noir charged plasma snap + sub-punch + electric resonance
      const zap = ctx.createOscillator();
      const zg = ctx.createGain();
      zap.type = "sawtooth";
      zap.frequency.setValueAtTime(1950, now);
      zap.frequency.exponentialRampToValueAtTime(115, now + 0.19);
      const zf = ctx.createBiquadFilter();
      zf.type = "bandpass";
      zf.frequency.setValueAtTime(2400, now);
      zf.frequency.exponentialRampToValueAtTime(280, now + 0.19);
      zf.Q.value = 2.6;
      zg.gain.setValueAtTime(0.28, now);
      zg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      zap.connect(zf).connect(zg);
      this._send(zg, 0.42);
      zap.start(now);
      zap.stop(now + 0.22);

      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(155, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.18);
      sg.gain.setValueAtTime(0.32, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      sub.connect(sg);
      this._send(sg, 0.25);
      sub.start(now);
      sub.stop(now + 0.21);
      this._noiseBurst(ctx, now, 0.075, { filterType: "highpass", freq: 3400, q: 1.5, vol: 0.16, wet: 0.35 });
      return;
    }

    if (w === "pistol-gold") {
      // Heavy Golden Desert Eagle .50 AE thunderous cannon boom + huge noir hall tail + heavy brass shell
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(135, now);
      sub.frequency.exponentialRampToValueAtTime(24, now + 0.36);
      sg.gain.setValueAtTime(0.55, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      sub.connect(sg);
      this._send(sg, 0.52);
      sub.start(now);
      sub.stop(now + 0.40);

      this._noiseBurst(ctx, now, 0.30, { filterType: "lowpass", freq: 3600, endFreq: 240, q: 0.9, vol: 0.48, wet: 0.62 });
      this._noiseBurst(ctx, now, 0.055, { filterType: "bandpass", freq: 2400, q: 1.2, vol: 0.34, wet: 0.45 });
      this._brassShellDrop(ctx, now + 0.31);
      return;
    }

    if (w === "pistol-chrome" || w === "pistol-crimson") {
      // Sharp snappy 9mm semi-auto bark + crisp slide snap + bouncing brass casing!
      const punch = ctx.createOscillator();
      const pg = ctx.createGain();
      punch.type = "triangle";
      punch.frequency.setValueAtTime(185, now);
      punch.frequency.exponentialRampToValueAtTime(38, now + 0.19);
      pg.gain.setValueAtTime(0.42, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      punch.connect(pg);
      this._send(pg, 0.38);
      punch.start(now);
      punch.stop(now + 0.22);

      this._noiseBurst(ctx, now, 0.17, { filterType: "bandpass", freq: 1850, endFreq: 320, q: 0.85, vol: 0.44, wet: 0.46 });
      this._noiseBurst(ctx, now, 0.032, { filterType: "highpass", freq: 3200, q: 1.0, vol: 0.26, wet: 0.25 });
      this._brassShellDrop(ctx, now + 0.27);
      return;
    }

    // Classic .38 Mafia Revolver: deep smoky punchy crack + heavy iron barrel bark + warm lounge echo
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "sawtooth";
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(29, now + 0.26);
    const sf = ctx.createBiquadFilter();
    sf.type = "lowpass";
    sf.frequency.setValueAtTime(620, now);
    sf.frequency.exponentialRampToValueAtTime(95, now + 0.26);
    sg.gain.setValueAtTime(0.48, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    sub.connect(sf).connect(sg);
    this._send(sg, 0.44);
    sub.start(now);
    sub.stop(now + 0.30);

    this._noiseBurst(ctx, now, 0.24, { filterType: "lowpass", freq: 3200, endFreq: 260, q: 0.8, vol: 0.44, wet: 0.54 });
    this._noiseBurst(ctx, now, 0.042, { filterType: "bandpass", freq: 2100, q: 1.3, vol: 0.28, wet: 0.32 });
  }

  /** Heavy fabric swoop + chair scoot when ducking under the mahogany poker table */
  playDuck() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noiseBurst(ctx, now, 0.16, { filterType: "bandpass", freq: 640, endFreq: 220, q: 1.1, vol: 0.22, wet: 0.16 });
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.16);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    this._send(g, 0.14);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Shimmering metallic gold casino coin & crisp bill-stack chime */
  playCoin() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1174.66, 1567.98, 2349.32].forEach((freq, i) => {
      const t = now + i * 0.052;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(i === 2 ? 0.065 : 0.095, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
      osc.connect(g);
      this._send(g, 0.34);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  /** Rich smoky noir-jazz victory chord fanfare */
  playFanfare() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Warm Gm9 / C9 noir speakeasy arpeggio resolving into lush triumph chord
    [392.0, 493.88, 587.33, 739.99, 783.99].forEach((freq, i) => {
      const t = now + i * 0.095;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.58);
      osc.connect(g);
      this._send(g, 0.48);
      osc.start(t);
      osc.stop(t + 0.62);
    });
  }

  playDice() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.052;
      this._noiseBurst(ctx, t, 0.03, { filterType: "bandpass", freq: 1800 + i * 240, q: 3.0, vol: 0.14, wet: 0.18 });
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(320 + i * 95 + Math.random() * 60, t);
      g.gain.setValueAtTime(0.085, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
      osc.connect(g);
      this._send(g, 0.15);
      osc.start(t);
      osc.stop(t + 0.055);
    }
  }

  playBuild() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 440, 587].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.09, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.12);
      osc.connect(g);
      this._send(g, 0.2);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.13);
    });
  }

  playJail() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [420, 290, 195].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      g.gain.setValueAtTime(0.085, now + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.18);
      osc.connect(g);
      this._send(g, 0.3);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.19);
    });
  }

  /** Tactile leather-paw snatch + brushed steel gun draw sound */
  playGunGrab() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noiseBurst(ctx, now, 0.11, { filterType: "bandpass", freq: 920, endFreq: 2400, q: 1.8, vol: 0.18, wet: 0.15 });
    [1720, 2580].forEach((f, idx) => {
      const t = now + 0.042 + idx * 0.018;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.38, t + 0.048);
      g.gain.setValueAtTime(0.085, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
      osc.connect(g);
      this._send(g, 0.22);
      osc.start(t);
      osc.stop(t + 0.058);
    });
  }

  /** Physics-driven table impact sound (weighted felt/mahogany thud + steel rattle) */
  playGunDrop(impactSpeed = 2.5, isRim = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const norm = Math.max(0.18, Math.min(1.0, impactSpeed / 5.2));

    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = "sine";
    thud.frequency.setValueAtTime(isRim ? 245 : 155, now);
    thud.frequency.exponentialRampToValueAtTime(isRim ? 72 : 44, now + 0.095);
    tg.gain.setValueAtTime(0.24 * norm, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
    thud.connect(tg);
    this._send(tg, 0.18);
    thud.start(now);
    thud.stop(now + 0.11);

    this._noiseBurst(ctx, now, 0.045, { filterType: "bandpass", freq: isRim ? 1400 : 720, q: 1.5, vol: 0.14 * norm, wet: 0.16 });

    const clack = ctx.createOscillator();
    const cg = ctx.createGain();
    clack.type = "triangle";
    clack.frequency.setValueAtTime(isRim ? 1320 : 940, now + 0.006);
    clack.frequency.exponentialRampToValueAtTime(340, now + 0.052);
    cg.gain.setValueAtTime(0.08 * norm, now + 0.006);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.058);
    clack.connect(cg);
    this._send(cg, 0.22);
    clack.start(now + 0.006);
    clack.stop(now + 0.062);
  }

  /** Crisp mechanical hammer cock when locking aim on a rival */
  playHammerCock() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1950, 2850].forEach((freq, idx) => {
      const t = now + idx * 0.036;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, t + 0.024);
      g.gain.setValueAtTime(0.065, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
      osc.connect(g);
      this._send(g, 0.24);
      osc.start(t);
      osc.stop(t + 0.032);
    });
  }

  /** Crisp steel latch release when swinging revolver cylinder open */
  playCylinderOpen() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noiseBurst(ctx, now, 0.035, { filterType: "highpass", freq: 2400, q: 1.4, vol: 0.10, wet: 0.22 });
    [2350, 1520].forEach((f, i) => {
      const t = now + i * 0.032;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.34, t + 0.028);
      g.gain.setValueAtTime(0.10, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.034);
      osc.connect(g);
      this._send(g, 0.24);
      osc.start(t);
      osc.stop(t + 0.038);
    });
  }

  /** Tactile metallic pawl ratchet tick synchronized to each chamber spinning past */
  playCylinderRatchet(speedNorm = 0.7) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const s = Math.max(0.15, Math.min(1.0, speedNorm));
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(1800 + s * 1400, now);
    osc.frequency.exponentialRampToValueAtTime(520 + s * 220, now + 0.018);
    g.gain.setValueAtTime(0.048 + s * 0.042, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    osc.connect(g);
    this._send(g, 0.18);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  /** Heavy, deeply satisfying steel CLACK when snapping the revolver cylinder shut */
  playCylinderSnapShut() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const low = ctx.createOscillator();
    const lg = ctx.createGain();
    low.type = "triangle";
    low.frequency.setValueAtTime(260, now);
    low.frequency.exponentialRampToValueAtTime(68, now + 0.08);
    lg.gain.setValueAtTime(0.24, now);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.088);
    low.connect(lg);
    this._send(lg, 0.26);
    low.start(now);
    low.stop(now + 0.095);

    this._noiseBurst(ctx, now, 0.032, { filterType: "bandpass", freq: 2900, q: 1.8, vol: 0.16, wet: 0.25 });

    const hi = ctx.createOscillator();
    const hg = ctx.createGain();
    hi.type = "square";
    hi.frequency.setValueAtTime(2650, now + 0.010);
    hi.frequency.exponentialRampToValueAtTime(720, now + 0.056);
    hg.gain.setValueAtTime(0.11, now + 0.010);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.064);
    hi.connect(hg);
    this._send(hg, 0.28);
    hi.start(now + 0.010);
    hi.stop(now + 0.070);
  }

  /** John-Wick-style Semi-Auto Pistol Slide Pull-Back (metallic rail glide + chamber spring!) */
  playSlideRackPull() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Steel-on-steel rail friction scrape
    this._noiseBurst(ctx, now, 0.13, { filterType: "bandpass", freq: 1850, endFreq: 3400, q: 2.8, vol: 0.20, wet: 0.22 });
    // Spring latch click at full rear stop
    [2200, 3150].forEach((f, i) => {
      const t = now + 0.095 + i * 0.020;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.36, t + 0.03);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      osc.connect(g);
      this._send(g, 0.26);
      osc.start(t);
      osc.stop(t + 0.04);
    });
  }

  /** Crisp heavy Semi-Auto Slide Forward SLAM (chamber lock-in CLACK-CHIK!) */
  playSlideRackSlam() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Fast forward slide zip
    this._noiseBurst(ctx, now, 0.055, { filterType: "bandpass", freq: 3100, endFreq: 1400, q: 2.2, vol: 0.22, wet: 0.24 });
    // Heavy steel barrel-lock THWACK
    const low = ctx.createOscillator();
    const lg = ctx.createGain();
    low.type = "triangle";
    low.frequency.setValueAtTime(295, now + 0.03);
    low.frequency.exponentialRampToValueAtTime(74, now + 0.10);
    lg.gain.setValueAtTime(0.28, now + 0.03);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    low.connect(lg);
    this._send(lg, 0.28);
    low.start(now + 0.03);
    low.stop(now + 0.12);

    const hi = ctx.createOscillator();
    const hg = ctx.createGain();
    hi.type = "square";
    hi.frequency.setValueAtTime(2850, now + 0.035);
    hi.frequency.exponentialRampToValueAtTime(840, now + 0.085);
    hg.gain.setValueAtTime(0.12, now + 0.035);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.092);
    hi.connect(hg);
    this._send(hg, 0.30);
    hi.start(now + 0.035);
    hi.stop(now + 0.10);
  }
}

window.patiAudio = new PatiAudio();
