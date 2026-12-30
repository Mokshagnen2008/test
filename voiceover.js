// Clear English Voiceover Engine (Chrome/Edge/Brave compatible)
const VO_SCRIPT = [
  { id: "vo1", s: 0.8,   e: 6.2,   role: "narrator", text: "A dark morning. Cold air hung motionless over the silent town." },
  { id: "vo2", s: 23.0,  e: 28.5,  role: "narrator", text: "Not a single soul remained on the streets." },
  { id: "vo3", s: 30.0,  e: 36.5,  role: "narrator", text: "Only crimson blood smeared across the walls and rooftops." },
  { id: "vo4", s: 43.2,  e: 49.5,  role: "narrator", text: "Heavy footsteps echoed through the mist, dragging a blood-soaked katana." },
  { id: "vo5", s: 68.0,  e: 74.5,  role: "narrator", text: "He entered the town capital. The grand white Royal Court." },
  { id: "vo6", s: 85.2,  e: 89.0,  role: "servant",  text: "Wait... who is that man?" },
  { id: "vo7", s: 100.8, e: 104.8, role: "servant",  text: "Sir! A person is holding a katana!" },
  { id: "vo8", s: 105.2, e: 109.0, role: "servant",  text: "He is filled with so much anger!" },
  { id: "vo9", s: 109.4, e: 113.8, role: "servant",  text: "I think he will kill you! Please, leave this place!" }
];

class VoiceoverEngine {
  constructor() {
    this.supported = typeof window !== "undefined" && "speechSynthesis" in window;
    this.enabled = true;
    this.muted = false;
    this.spoken = new Set();
    this.speakingRole = "";
    this.speakingText = "";
    this.narratorVoice = null;
    this.servantVoice = null;
    this.pendingTimer = null;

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
      "Microsoft Ryan Online",
      "Microsoft Guy Online",
      "Microsoft Andrew Online",
      "Microsoft David",
      "Daniel",
      "Google US English"
    ];
    const preferredServant = [
      "Google US English",
      "Microsoft Mark",
      "Microsoft George",
      "Microsoft Aria Online",
      "Microsoft Jenny Online",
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

  // Must be called inside a user click gesture so Chrome/Edge always allow speech
  unlock() {
    if (!this.supported) return;
    this._pickVoices();
    try {
      window.speechSynthesis.resume();
    } catch (_) {}
  }

  testVoice() {
    if (!this.supported) {
      alert("Speech synthesis is not supported in this browser.");
      return;
    }
    this.unlock();
    this._speak({
      role: "narrator",
      text: "Dark Morning voiceover is ready. Clear English audio active."
    });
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
    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    this.speakingRole = "";
    this.speakingText = "";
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
      if (t >= line.s && t <= line.s + 1.2 && !this.spoken.has(line.id)) {
        this.spoken.add(line.id);
        this._speak(line);
      }
    }
  }

  _speak(line) {
    if (!this.supported) return;
    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }

    const fire = () => {
      try {
        window.speechSynthesis.resume();
        const u = new SpeechSynthesisUtterance(line.text);
        u.lang = "en-US";
        u.volume = 1.0;

        if (line.role === "servant") {
          if (this.servantVoice) u.voice = this.servantVoice;
          u.rate = 1.1;
          u.pitch = 1.15;
        } else {
          if (this.narratorVoice) u.voice = this.narratorVoice;
          u.rate = 0.94;
          u.pitch = 0.88;
        }

        u.onstart = () => {
          this.speakingRole = line.role === "servant" ? "SERVANT" : "NARRATOR";
          this.speakingText = line.text;
        };
        u.onend = () => {
          if (this.speakingText === line.text) {
            this.speakingRole = "";
            this.speakingText = "";
          }
        };
        u.onerror = () => {
          this.speakingRole = "";
          this.speakingText = "";
        };

        window.speechSynthesis.speak(u);
      } catch (_) {}
    };

    // Important Chrome/Edge fix: never call cancel() + speak() synchronously
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
      this.pendingTimer = setTimeout(fire, 60);
    } else {
      fire();
    }
  }
}
