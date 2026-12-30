// Playback Controller + 1-Click Video Exporter (.webm) for "Dark Morning"
const canvas = document.getElementById("stage");
const renderer = new DarkMorningRenderer(canvas);
const audio = new AnimeAudioEngine();
const vo = new VoiceoverEngine();

const startOverlay = document.getElementById("startOverlay");
const startBtn = document.getElementById("startBtn");
const testVoBtn = document.getElementById("testVoBtn");
const voBadge = document.getElementById("voBadge");
const voBadgeText = document.getElementById("voBadgeText");
const playPauseBtn = document.getElementById("playPauseBtn");
const restartBtn = document.getElementById("restartBtn");
const muteBtn = document.getElementById("muteBtn");
const voBtn = document.getElementById("voBtn");
const speedBtn = document.getElementById("speedBtn");
const exportBtn = document.getElementById("exportBtn");
const fullscreenBtn = document.getElementById("fullscreenBtn");
const scrubber = document.getElementById("scrubber");
const curTimeEl = document.getElementById("curTime");
const actLabelEl = document.getElementById("actLabel");
const actMarkers = document.getElementById("actMarkers");
const recBadge = document.getElementById("recBadge");
const recTimeEl = document.getElementById("recTime");
const theater = document.getElementById("theater");

let currentTime = 0;
let isPlaying = false;
let playbackSpeed = 1;
let lastTs = null;
let rafId = null;

let recorder = null;
let recordedChunks = [];
let isRecording = false;

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function buildActMarkers() {
  ACTS.forEach((act, i) => {
    if (i === 0) return;
    const tick = document.createElement("div");
    tick.className = "act-tick";
    tick.style.left = `${(act.start / DURATION) * 100}%`;
    tick.title = act.label;
    actMarkers.appendChild(tick);
  });
}

function updateUI() {
  scrubber.value = currentTime.toFixed(2);
  curTimeEl.textContent = formatTime(currentTime);
  const act = getAct(currentTime);
  actLabelEl.textContent = act.label;
  playPauseBtn.innerHTML = isPlaying ? "&#10074;&#10074;" : "&#9654;";
  muteBtn.innerHTML = audio.muted ? "&#128263;" : "&#128266;";
  voBtn.textContent = vo.enabled ? "VO: ON" : "VO: OFF";
  if (vo.speakingRole && isPlaying) {
    voBadge.classList.remove("hidden");
    voBadgeText.textContent = `VO • ${vo.speakingRole}`;
  } else {
    voBadge.classList.add("hidden");
  }
  if (isRecording) {
    recTimeEl.textContent = formatTime(currentTime);
  }
}

function tick(ts) {
  if (lastTs === null) lastTs = ts;
  const dt = Math.min(0.1, (ts - lastTs) / 1000);
  lastTs = ts;

  if (isPlaying) {
    currentTime += dt * playbackSpeed;
    if (currentTime >= DURATION) {
      currentTime = DURATION;
      isPlaying = false;
      audio.update(currentTime, false);
      vo.stop();
      if (isRecording) stopExport();
    } else {
      audio.update(currentTime, true);
      vo.update(currentTime, true);
    }
  }

  renderer.render(currentTime);
  updateUI();
  rafId = requestAnimationFrame(tick);
}

function play() {
  audio.resume();
  vo.unlock();
  if (currentTime >= DURATION) {
    currentTime = 0;
    audio.resetTriggers();
    vo.reset();
  }
  isPlaying = true;
  startOverlay.classList.add("hidden");
  updateUI();
}

function pause() {
  isPlaying = false;
  audio.update(currentTime, false);
  vo.stop();
  updateUI();
}

function togglePlay() {
  if (isPlaying) pause();
  else play();
}

function restart() {
  audio.resume();
  currentTime = 0;
  audio.resetTriggers();
  vo.reset();
  isPlaying = true;
  startOverlay.classList.add("hidden");
  updateUI();
}

function startExport() {
  if (isRecording) {
    stopExport();
    return;
  }
  if (!window.MediaRecorder) {
    alert("Your browser does not support MediaRecorder video export. Please use Chrome, Edge, or Brave.");
    return;
  }

  audio.resume();
  currentTime = 0;
  audio.resetTriggers();
  playbackSpeed = 1;
  speedBtn.textContent = "1x";
  recordedChunks = [];

  const canvasStream = canvas.captureStream(30);
  const audioStream = audio.getStream();
  const tracks = [...canvasStream.getVideoTracks()];
  if (audioStream) {
    tracks.push(...audioStream.getAudioTracks());
  }
  const combined = new MediaStream(tracks);

  const mimeTypes = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm"
  ];
  const chosenMime = mimeTypes.find(m => MediaRecorder.isTypeSupported(m)) || "video/webm";

  recorder = new MediaRecorder(combined, {
    mimeType: chosenMime,
    videoBitsPerSecond: 6_000_000
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) recordedChunks.push(e.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: chosenMime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dark_morning_anime_2min.webm";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  isRecording = true;
  exportBtn.textContent = "■ Stop Export";
  exportBtn.classList.add("recording");
  recBadge.classList.remove("hidden");

  recorder.start(500);
  play();
}

function stopExport() {
  isRecording = false;
  exportBtn.innerHTML = "&#9679; Export Video";
  exportBtn.classList.remove("recording");
  recBadge.classList.add("hidden");
  if (recorder && recorder.state !== "inactive") {
    recorder.stop();
  }
}

// Event bindings
startBtn.addEventListener("click", play);
if (testVoBtn) {
  testVoBtn.addEventListener("click", () => {
    audio.resume();
    vo.testVoice();
  });
}
playPauseBtn.addEventListener("click", togglePlay);
restartBtn.addEventListener("click", restart);
muteBtn.addEventListener("click", () => {
  audio.resume();
  const nextMuted = !audio.muted;
  audio.setMuted(nextMuted);
  vo.setMuted(nextMuted);
  updateUI();
});
voBtn.addEventListener("click", () => {
  vo.setEnabled(!vo.enabled);
  updateUI();
});
speedBtn.addEventListener("click", () => {
  if (isRecording) return;
  const speeds = [1, 2, 4];
  playbackSpeed = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length];
  speedBtn.textContent = `${playbackSpeed}x`;
});
exportBtn.addEventListener("click", startExport);
fullscreenBtn.addEventListener("click", () => {
  if (!document.fullscreenElement) theater.requestFullscreen?.();
  else document.exitFullscreen?.();
});

scrubber.addEventListener("input", () => {
  currentTime = parseFloat(scrubber.value);
  audio.resetTriggers();
  vo.reset();
  renderer.render(currentTime);
  updateUI();
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    togglePlay();
  } else if (e.key.toLowerCase() === "r") {
    restart();
  } else if (e.key.toLowerCase() === "m") {
    audio.resume();
    const nextMuted = !audio.muted;
    audio.setMuted(nextMuted);
    vo.setMuted(nextMuted);
    updateUI();
  } else if (e.key.toLowerCase() === "v") {
    vo.setEnabled(!vo.enabled);
    updateUI();
  } else if (e.key.toLowerCase() === "f") {
    if (!document.fullscreenElement) theater.requestFullscreen?.();
    else document.exitFullscreen?.();
  }
});

buildActMarkers();
renderer.render(0);
updateUI();
rafId = requestAnimationFrame(tick);
