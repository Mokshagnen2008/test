// Procedural Web Audio API soundscape for "Dark Morning" (100% free, zero external files)
class AnimeAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.dest = null; // MediaStreamDestination for video export
    this.muted = false;
    this.initialized = false;
    this.triggered = new Set();
    this.windGain = null;
    this.droneGain = null;
    this.lastStepIndex = -1;
    this.lastDripIndex = -1;
    this.lastRunIndex = -1;
    this.lastBeatIndex = -1;
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.72;
    this.master.connect(this.ctx.destination);

    // Also route into MediaStreamDestination so MediaRecorder captures audio
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.dest);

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
      this.master.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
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
      data[i] *= 2.4;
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
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = "sawtooth";
    osc2.type = "triangle";
    osc1.frequency.value = 55; // Low A1
    osc2.frequency.value = 82.41; // E2 eerie fifth

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = 190;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.0;

    osc1.connect(lpf);
    osc2.connect(lpf);
    lpf.connect(this.droneGain);
    this.droneGain.connect(this.master);

    osc1.start();
    osc2.start();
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
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);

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
    const freqs = [1840, 2760, 4120];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f * 0.92, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.35);
      gain.gain.setValueAtTime(0.08 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.1);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.15);
    });
  }

  _bassSting(vol = 0.55, dur = 1.4) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + dur);

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(900, now);
    lpf.frequency.exponentialRampToValueAtTime(110, now + dur);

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
      gain.gain.setValueAtTime(i === 0 ? 0.34 : 0.24, now + offset);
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
    const bufferSize = this.ctx.sampleRate * 0.25;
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
    gain.gain.setValueAtTime(0.28, now);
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

    // Dynamic ambient levels across the 6 acts
    let wind = 0.22;
    let drone = 0.08;
    if (t < 22) { wind = 0.36; drone = 0.07; }
    else if (t < 42) { wind = 0.24; drone = 0.14; }
    else if (t < 66) { wind = 0.18; drone = 0.2; }
    else if (t < 84) { wind = 0.28; drone = 0.17; }
    else if (t < 100) { wind = 0.16; drone = 0.22; }
    else if (t < 116) { wind = 0.14; drone = 0.24; }
    else { wind = 0.06; drone = 0.04; }

    this.windGain.gain.setTargetAtTime(wind, now, 0.25);
    this.droneGain.gain.setTargetAtTime(drone, now, 0.25);

    // Act 1 thunderous breeze swell
    if (t >= 3 && t < 3.5) this._playOnce("introSwell", () => this._bassSting(0.25, 2.2));

    // Act 3: katana close-up shing + drips + eyes reveal sting
    if (t >= 43.2 && t < 43.8) this._playOnce("katanaShing", () => this._katanaShing());
    if (t >= 54.0 && t < 54.6) this._playOnce("eyesReveal", () => this._bassSting(0.6, 1.8));
    if (t >= 60.0 && t < 60.6) this._playOnce("faceReveal", () => this._bassSting(0.42, 1.2));

    // Heavy villain footsteps (Act 3 & Act 4)
    if ((t >= 42 && t < 53) || (t >= 66 && t < 84)) {
      const stepIdx = Math.floor(t / 1.15);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this._footstep(0.22, 92);
      }
    }

    // Dripping blood plinks on stone during Act 3 katana shot
    if (t >= 43.5 && t < 53.5) {
      const dripIdx = Math.floor(t / 1.6);
      if (dripIdx !== this.lastDripIndex) {
        this.lastDripIndex = dripIdx;
        this._drip();
      }
    }

    // Act 5: Servant shock + dropped cup/tray + panicked sprint
    if (t >= 85.2 && t < 85.7) this._playOnce("shockSting", () => this._bassSting(0.65, 1.1));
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
