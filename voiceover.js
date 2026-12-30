// Clear English Voiceover Engine using Web Speech API (100% free, zero external files)
const VO_SCRIPT = [
  { id: "vo1", s: 1.5,   e: 6.5,   role: "narrator", text: "A dark morning. Cold air hung motionless over the silent town." },
  { id: "vo2", s: 25.0,  e: 31.0,  role: "narrator", text: "Not a single soul remained on the streets." },
  { id: "vo3", s: 32.5,  e: 39.0,  role: "narrator", text: "Only crimson blood smeared across the walls and rooftops." },
  { id: "vo4", s: 43.8,  e: 50.0,  role: "narrator", text: "Heavy footsteps echoed through the mist, dragging a blood-soaked katana." },
  { id: "vo5", s: 69.5,  e: 76.0,  role: "narrator", text: "He entered the town capital. The grand white Royal Court." },
  { id: "vo6", s: 85.8,  e: 89.2,  role: "servant",  text: "Wait... who is that man?" },
  { id: "vo7", s: 101.2, e: 105.2, role: "servant",  text: "Sir! A person is holding a katana!" },
  { id: "vo8", s: 105.6, e: 109.4, role: "servant",  text: "He is filled with so much anger!" },
  { id: "vo9", s: 109.8, e: 114.0, role: "servant",  text: "I think he will kill you! Please, leave this place!" }
];

class VoiceoverEngine {
  constructor() {
    this.supported = typeof window !== "undefined" && "speechSynthesis" in window;
    this.enabled = true;
    this.muted = false;
    this.spoken = new Set();
    this.narratorVoice = null;
    this.servantVoice = null;

    if (this.supported) {
      this._pickVoices();
      window.speechSynthesis.onvoiceschanged = () => this._pickVoices();
    }
  }

  _pickVoices() {
    if (!this.supported) return;
    const voices = window.speechSynthesis.getVoices() || [];
    const enVoices = voices.filter(v => /^en(-|_)/i.test(v.lang));
    const pool = enVoices.length ? enVoices : voices;

    const preferredNarrator = [
      "Google UK English Male",
      "Microsoft Andrew Online (Natural)",
      "Microsoft Ryan Online (Natural)",
      "Microsoft Guy Online (Natural)",
      "Microsoft David",
      "Daniel",
      "Google US English"
    ];
    const preferredServant = [
      "Google US English",
      "Microsoft Mark",
      "Microsoft George",
      "Microsoft Aria Online (Natural)",
      "Microsoft Zira",
      "Alex"
    ];

    this.narratorVoice =
      pool.find(v => preferredNarrator.some(p => v.name.includes(p))) ||
      pool[0] || null;

    this.servantVoice =
      pool.find(v => preferredServant.some(p => v.name.includes(p)) && v !== this.narratorVoice) ||
      pool[1] || this.narratorVoice;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stop();
  }

  stop() {
    if (this.supported) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  reset() {
    this.spoken.clear();
    this.stop();
  }

  update(t, playing) {
    if (!this.supported || !this.enabled || this.muted || !playing) return;

    for (const line of VO_SCRIPT) {
      if (t >= line.s && t <= line.s + 0.9 && !this.spoken.has(line.id)) {
        this.spoken.add(line.id);
        this._speak(line);
      }
    }
  }

  _speak(line) {
    if (!this.supported) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(line.text);
      u.lang = "en-US";

      if (line.role === "servant") {
        if (this.servantVoice) u.voice = this.servantVoice;
        u.rate = 1.12;
        u.pitch = 1.16;
        u.volume = 1.0;
      } else {
        if (this.narratorVoice) u.voice = this.narratorVoice;
        u.rate = 0.94;
        u.pitch = 0.88;
        u.volume = 0.96;
      }

      window.speechSynthesis.speak(u);
    } catch (_) {
      // Ignore speech synthesis errors on restricted browsers
    }
  }
}
