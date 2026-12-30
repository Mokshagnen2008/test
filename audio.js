// Procedural Web Audio API Crime Thriller Music & SFX for "Dark Morning"
// 100% free, zero external files, routed into MediaStreamDestination for video export
class AnimeAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.dest = null;
    this.muted = false;
    this.initialized = false;
    this.triggered = new Set();

    this.windGain = null;
    this.droneGain = null;
    this.musicGain = null;

    this.lastStepIndex = -1;
    this.lastDripIndex = -1;
    this.lastRunIndex = -1;
    this.lastBeatIndex = -1;
    this.lastMusicStep = -1;
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.78;
    this.master.connect(this.ctx.destination);

    // Capture full crime soundtrack + SFX when exporting video
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.dest);

    // Sub-bus for crime score so VO stays crystal clear
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.65;
    this.musicGain.connect(this.master);

    this._createWindBed();
    this._createDarkDrone();
    this.initialized = true;
  }

  resume() {
    if (!this.initialized) this.init();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.78, this.ctx.currentTime, 0.05);
    }
  }

  getStream() {
    return this.dest ? this.dest.stream : null;
  }

  resetTriggers() {
    this.triggered.clear();
    this.lastStepIndex = -1;
    this.lastDripIndex = -1;
    this.lastRunIndex = -1;
    this.lastBeatIndex = -1;
    this.lastMusicStep = -1;
  }

  _createWindBed() {
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.02 * white) / 1.02;
      last = data[i];
      data[i] *= 2.2;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 340;
    filter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.0;

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.master);
    noise.start();
  }

  _createDarkDrone() {
    // Tense D-minor crime string pad (D2 + A2 + F2 slightly detuned)
    const freqs = [73.42, 110.0, 87.31];
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = 240;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.0;

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? "sawtooth" : "triangle";
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 6;
      osc.connect(lpf);
      osc.start();
    });

    lpf.connect(this.droneGain);
    this.droneGain.connect(this.musicGain);
  }

  // Dark Crime Thriller Bass Ostinato + Ticking Tension + Noir Piano Stabs
  _playCrimeStep(step, t) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const stepInBar = step % 16;

    // 1. Driving D-Phrygian / minor crime bass pulse
    const bassPattern = [
      73.42, 0, 73.42, 0, 77.78, 0, 73.42, 0,
      65.41, 0, 73.42, 0, 55.0,  0, 58.27, 0
    ];
    const bFreq = bassPattern[stepInBar];
    if (bFreq > 0 && t > 2 && t < 117) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(bFreq, now);

      filter.type = "lowpass";
      const cutoff = t > 84 ? 460 : t > 42 ? 360 : 250;
      filter.frequency.setValueAtTime(cutoff, now);
      filter.frequency.exponentialRampToValueAtTime(95, now + 0.24);

      const vol = t > 84 ? 0.24 : t > 42 ? 0.20 : 0.14;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    // 2. Suspenseful clock-tick / crime hi-hat pulse
    if (t > 12 && t < 116 && stepInBar % 2 === 0) {
      const bufSize = Math.floor(this.ctx.sampleRate * 0.035);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.008));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hpf = this.ctx.createBiquadFilter();
      hpf.type = "highpass";
      hpf.frequency.value = stepInBar % 4 === 0 ? 4800 : 7200;
      const gain = this.ctx.createGain();
      gain.gain.value = (t > 84 ? 0.08 : 0.045) * (stepInBar % 4 === 0 ? 1.2 : 0.7);
      src.connect(hpf);
      hpf.connect(gain);
      gain.connect(this.musicGain);
      src.start(now);
    }

    // 3. Eerie Noir Piano / Bell crime motif stabs (sparse, memorable)
    if (t > 18 && t < 115 && (stepInBar === 0 || stepInBar === 6 || stepInBar === 12)) {
      const notes = t > 66 ? [293.66, 311.13, 261.63] : [293.66, 349.23, 220.0];
      const f = notes[(stepInBar === 0 ? 0 : stepInBar === 6 ? 1 : 2)];
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc2.type = "sine";
      osc.frequency.value = f;
      osc2.frequency.value = f * 2;
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.9);
      osc2.stop(now + 0.9);
    }
  }

  _playOnce(id, fn) {
    if (this.triggered.has(id)) return;
    this.triggered.add(id);
    fn();
  }

  _footstep(vol = 0.25, pitch = 110) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.09);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  _drip() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.06);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  _katanaShing() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [1840, 2760, 4120].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f * 0.92, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.35);
      gain.gain.setValueAtTime(0.085 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  _bassSting(vol = 0.55, dur = 1.4) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + dur);

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(850, now);
    lpf.frequency.exponentialRampToValueAtTime(95, now + dur);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  _heartbeat() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.22].forEach((offset, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(i === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);
      gain.gain.setValueAtTime(i === 0 ? 0.30 : 0.20, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  }

  _shatter() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.05));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const hpf = this.ctx.createBiquadFilter();
    hpf.type = "highpass";
    hpf.frequency.value = 1800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    src.connect(hpf);
    hpf.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }

  update(t, playing) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (!playing) {
      this.windGain.gain.setTargetAtTime(0, now, 0.08);
      this.droneGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    // Dynamic ambient & crime pad levels across the 6 acts
    let wind = 0.20;
    let drone = 0.11;
    if (t < 22) { wind = 0.30; drone = 0.10; }
    else if (t < 42) { wind = 0.20; drone = 0.16; }
    else if (t < 66) { wind = 0.15; drone = 0.22; }
    else if (t < 84) { wind = 0.24; drone = 0.19; }
    else if (t < 100) { wind = 0.14; drone = 0.25; }
    else if (t < 116) { wind = 0.10; drone = 0.26; }
    else { wind = 0.05; drone = 0.04; }

    this.windGain.gain.setTargetAtTime(wind, now, 0.25);
    this.droneGain.gain.setTargetAtTime(drone, now, 0.25);

    // Crime thriller sequencer at ~104 BPM (16th-note step = 0.288s)
    const musicStep = Math.floor(t / 0.288);
    if (musicStep !== this.lastMusicStep) {
      this.lastMusicStep = musicStep;
      this._playCrimeStep(musicStep, t);
    }

    // Key cinematic stings
    if (t >= 3 && t < 3.5) this._playOnce("introSwell", () => this._bassSting(0.28, 2.2));
    if (t >= 43.2 && t < 43.8) this._playOnce("katanaShing", () => this._katanaShing());
    if (t >= 54.0 && t < 54.6) this._playOnce("eyesReveal", () => this._bassSting(0.62, 1.8));
    if (t >= 60.0 && t < 60.6) this._playOnce("faceReveal", () => this._bassSting(0.45, 1.2));

    // Heavy villain footsteps (Act 3 & Act 4)
    if ((t >= 42 && t < 53) || (t >= 66 && t < 84)) {
      const stepIdx = Math.floor(t / 1.15);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this._footstep(0.20, 92);
      }
    }

    // Dripping blood plinks during Act 3 katana shot
    if (t >= 43.5 && t < 53.5) {
      const dripIdx = Math.floor(t / 1.6);
      if (dripIdx !== this.lastDripIndex) {
        this.lastDripIndex = dripIdx;
        this._drip();
      }
    }

    // Act 5: Servant shock + dropped cup + panicked sprint
    if (t >= 85.2 && t < 85.7) this._playOnce("shockSting", () => this._bassSting(0.64, 1.1));
    if (t >= 86.2 && t < 86.7) this._playOnce("trayDrop", () => this._shatter());
    if (t >= 88.0 && t < 100.0) {
      const runIdx = Math.floor(t / 0.24);
      if (runIdx !== this.lastRunIndex) {
        this.lastRunIndex = runIdx;
        this._footstep(0.16, 165 + (runIdx % 2) * 24);
      }
    }

    // Act 6: heartbeat tension + final cliffhanger sting
    if (t >= 100 && t < 115) {
      const beatIdx = Math.floor(t / 1.05);
      if (beatIdx !== this.lastBeatIndex) {
        this.lastBeatIndex = beatIdx;
        this._heartbeat();
      }
    }
    if (t >= 114.2 && t < 114.8) this._playOnce("finalSting", () => this._bassSting(0.58, 2.5));
  }
}
