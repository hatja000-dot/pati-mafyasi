/**
 * Pati Mafyası — Zero-asset Web Audio API Sound Synthesizer
 */

class PatiAudio {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem("pati_muted") === "1";
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem("pati_muted", this.muted ? "1" : "0");
    return this.muted;
  }

  playTick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  }

  playClick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(1400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.04);
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  }

  playBang() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy low boom
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.25);
    og.gain.setValueAtTime(0.28, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(og).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);

    // Noise burst
    const bufSize = ctx.sampleRate * 0.22;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    noise.connect(ng).connect(ctx.destination);
    noise.start(now);
  }

  playDuck() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(480, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
  }

  playCoin() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.1, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.2);
    });
  }

  playFanfare() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.12, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.36);
    });
  }

  playDice() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(280 + i * 95 + Math.random() * 60, now + i * 0.055);
      gain.gain.setValueAtTime(0.1, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.05);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.055);
    }
  }

  playBuild() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 440, 587].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.07, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.11);
    });
  }

  playJail() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [420, 290, 210].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      gain.gain.setValueAtTime(0.1, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.17);
    });
  }

  /** Tactile leather-paw + brushed-steel gun draw sound */
  playGunGrab() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Soft felt/leather friction whoosh
    const bufLen = Math.floor(ctx.sampleRate * 0.11);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.sin((i / bufLen) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(950, now);
    filt.frequency.exponentialRampToValueAtTime(2200, now + 0.1);
    filt.Q.value = 1.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.16, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filt).connect(ng).connect(ctx.destination);
    noise.start(now);

    // Crisp metallic cylinder settle click
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1650, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.095);
    og.gain.setValueAtTime(0.09, now + 0.045);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(og).connect(ctx.destination);
    osc.start(now + 0.045);
    osc.stop(now + 0.105);
  }

  /** Physics-driven table impact sound (felt thud + subtle gunmetal clack) */
  playGunDrop(impactSpeed = 2.5, isRim = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const norm = Math.max(0.15, Math.min(1.0, impactSpeed / 5.5));

    // Low felt/wood body thud
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = "sine";
    thud.frequency.setValueAtTime(isRim ? 230 : 145, now);
    thud.frequency.exponentialRampToValueAtTime(isRim ? 82 : 52, now + 0.09);
    tg.gain.setValueAtTime(0.16 * norm, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    thud.connect(tg).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.1);

    // Metallic revolver rattle overtone
    const clack = ctx.createOscillator();
    const cg = ctx.createGain();
    clack.type = "triangle";
    clack.frequency.setValueAtTime(isRim ? 1180 : 880, now);
    clack.frequency.exponentialRampToValueAtTime(320, now + 0.045);
    cg.gain.setValueAtTime(0.065 * norm, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    clack.connect(cg).connect(ctx.destination);
    clack.start(now);
    clack.stop(now + 0.055);
  }

  /** Crisp mechanical hammer cock when locking aim on a target */
  playHammerCock() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1850, 2650].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, now + idx * 0.038);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + idx * 0.038 + 0.025);
      gain.gain.setValueAtTime(0.065, now + idx * 0.038);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.038 + 0.03);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.038);
      osc.stop(now + idx * 0.038 + 0.032);
    });
  }

  /** Crisp steel latch release when swinging revolver cylinder open */
  playCylinderOpen() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [2200, 1450].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + i * 0.032);
      osc.frequency.exponentialRampToValueAtTime(f * 0.35, now + i * 0.032 + 0.028);
      gain.gain.setValueAtTime(0.085, now + i * 0.032);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.032 + 0.032);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.032);
      osc.stop(now + i * 0.032 + 0.035);
    });
  }

  /** Tactile metallic pawl ratchet tick synchronized to each chamber spinning past */
  playCylinderRatchet(speedNorm = 0.7) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const s = Math.max(0.15, Math.min(1.0, speedNorm));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(1700 + s * 1350, now);
    osc.frequency.exponentialRampToValueAtTime(480 + s * 220, now + 0.018);
    gain.gain.setValueAtTime(0.048 + s * 0.042, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  /** Heavy, deeply satisfying steel CLACK when snapping the cylinder shut */
  playCylinderSnapShut() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy metallic body clack
    const low = ctx.createOscillator();
    const lg = ctx.createGain();
    low.type = "triangle";
    low.frequency.setValueAtTime(240, now);
    low.frequency.exponentialRampToValueAtTime(75, now + 0.075);
    lg.gain.setValueAtTime(0.18, now);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    low.connect(lg).connect(ctx.destination);
    low.start(now);
    low.stop(now + 0.085);

    // Sharp steel latch lock chime
    const hi = ctx.createOscillator();
    const hg = ctx.createGain();
    hi.type = "square";
    hi.frequency.setValueAtTime(2450, now + 0.012);
    hi.frequency.exponentialRampToValueAtTime(680, now + 0.055);
    hg.gain.setValueAtTime(0.095, now + 0.012);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    hi.connect(hg).connect(ctx.destination);
    hi.start(now + 0.012);
    hi.stop(now + 0.065);
  }
}

window.patiAudio = new PatiAudio();
