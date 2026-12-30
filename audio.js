// Dark Crime Thriller Music Score + SFX Engine for "Dark Morning"
// Plays IMMEDIATELY from 0:00 — D-minor noir bass, kick drum, piano stabs, suspense ticks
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
    this.master.gain.value = this.muted ? 0 : 0.88;
    this.master.connect(this.ctx.destination);

    // Route into MediaStreamDestination for 1-click video export
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.dest);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.85;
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
      this.master.gain.setTargetAtTime(muted ? 0 : 0.88, this.ctx.currentTime, 0.05);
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
      data[i] *= 1.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 320;
    filter.Q.value = 1.6;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.0;

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.master);
    noise.start();
  }

  _createDarkDrone() {
    const freqs = [73.42, 110.0, 87.31]; // D minor dark crime pad
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = 310;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.0;

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? "sawtooth" : "triangle";
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 7;
      osc.connect(lpf);
      osc.start();
    });

    lpf.connect(this.droneGain);
    this.droneGain.connect(this.musicGain);
  }

  _playCrimeKick(vol = 0.42) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  _playCrimeStep(step, t) {
    if (!this.ctx || t > 117.5) return;
    const now = this.ctx.currentTime;
    const s = step % 16;

    // 1. Punchy crime thriller kick drum on beats 0, 6, 8, 14
    if (s === 0 || s === 8 || (t > 42 && (s === 6 || s === 14))) {
      this._playCrimeKick(t > 84 ? 0.5 : 0.36);
    }

    // 2. Audible D-Phrygian / minor crime bass ostinato right from second 0.0!
    const bassPattern = [
      73.42, 0, 73.42, 0, 77.78, 0, 73.42, 0,
      65.41, 0, 73.42, 0, 55.0,  0, 58.27, 0
    ];
    const bFreq = bassPattern[s];
    if (bFreq > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(bFreq, now);

      filter.type = "lowpass";
      const cutoff = t > 84 ? 620 : t > 42 ? 500 : 380;
      filter.frequency.setValueAtTime(cutoff, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + 0.24);

      const vol = t > 84 ? 0.30 : 0.24;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    // 3. Sharp clock-tick suspense hi-hat / snare rim right from second 0.0!
    if (s % 2 === 0) {
      const bufSize = Math.floor(this.ctx.sampleRate * 0.04);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.009));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hpf = this.ctx.createBiquadFilter();
      hpf.type = "highpass";
      hpf.frequency.value = s % 4 === 0 ? 3800 : 6800;
      const gain = this.ctx.createGain();
      gain.gain.value = (t > 84 ? 0.13 : 0.085) * (s % 4 === 0 ? 1.25 : 0.75);
      src.connect(hpf);
      hpf.connect(gain);
      gain.connect(this.musicGain);
      src.start(now);
    }

    // 4. Haunting Noir Piano / Bell crime motif right from second 0.5!
    if (s === 0 || s === 6 || s === 12) {
      const notes = t > 66 ? [293.66, 311.13, 261.63] : [293.66, 349.23, 220.0];
      const f = notes[s === 0 ? 0 : s === 6 ? 1 : 2];
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc2.type = "sine";
      osc.frequency.value = f;
      osc2.frequency.value = f * 2;
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.95);
      osc2.stop(now + 0.95);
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

    gain.gain.setValueAtTime(0.14, now);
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
      gain.gain.setValueAtTime(0.11 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  _bassSting(vol = 0.65, dur = 1.4) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + dur);

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(920, now);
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
    gain.gain.setValueAtTime(0.32, now);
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

    // Keep wind subtle so crime music & English voiceover stay crisp and clear
    this.windGain.gain.setTargetAtTime(t < 22 ? 0.12 : 0.08, now, 0.2);
    this.droneGain.gain.setTargetAtTime(t < 116 ? 0.18 : 0.05, now, 0.2);

    // Crime thriller sequencer at ~104 BPM (0.288s per step)
    const musicStep = Math.floor(t / 0.288);
    if (musicStep !== this.lastMusicStep) {
      this.lastMusicStep = musicStep;
      this._playCrimeStep(musicStep, t);
    }

    // Key cinematic stings
    if (t >= 3 && t < 3.5) this._playOnce("introSwell", () => this._bassSting(0.35, 2.0));
    if (t >= 43.2 && t < 43.8) this._playOnce("katanaShing", () => this._katanaShing());
    if (t >= 54.0 && t < 54.6) this._playOnce("eyesReveal", () => this._bassSting(0.66, 1.8));
    if (t >= 60.0 && t < 60.6) this._playOnce("faceReveal", () => this._bassSting(0.50, 1.2));

    if ((t >= 42 && t < 53) || (t >= 66 && t < 84)) {
      const stepIdx = Math.floor(t / 1.15);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this._footstep(0.22, 92);
      }
    }

    if (t >= 43.5 && t < 53.5) {
      const dripIdx = Math.floor(t / 1.6);
      if (dripIdx !== this.lastDripIndex) {
        this.lastDripIndex = dripIdx;
        this._drip();
      }
    }

    if (t >= 85.2 && t < 85.7) this._playOnce("shockSting", () => this._bassSting(0.68, 1.1));
    if (t >= 86.2 && t < 86.7) this._playOnce("trayDrop", () => this._shatter());
    if (t >= 88.0 && t < 100.0) {
      const runIdx = Math.floor(t / 0.24);
      if (runIdx !== this.lastRunIndex) {
        this.lastRunIndex = runIdx;
        this._footstep(0.18, 165 + (runIdx % 2) * 24);
      }
    }

    if (t >= 100 && t < 115) {
      const beatIdx = Math.floor(t / 1.05);
      if (beatIdx !== this.lastBeatIndex) {
        this.lastBeatIndex = beatIdx;
        this._heartbeat();
      }
    }
    if (t >= 114.2 && t < 114.8) this._playOnce("finalSting", () => this._bassSting(0.64, 2.5));
  }
}
