// "Dark Morning" — 2-Minute (120s) 2D Anime Storyboard Engine
// 1920x1080 cel-shaded anime canvas renderer

const DURATION = 120;
const ACTS = [
  { start: 0,   end: 22,  label: "ACT I • Dark Morning" },
  { start: 22,  end: 42,  label: "ACT II • Blood-Stained Town" },
  { start: 42,  end: 66,  label: "ACT III • Katana & Eyes" },
  { start: 66,  end: 84,  label: "ACT IV • Royal White Court" },
  { start: 84,  end: 100, label: "ACT V • The Witness" },
  { start: 100, end: 120, label: "ACT VI • The Warning" }
];

// Deterministic PRNG so splatters, rain, buildings never flicker randomly
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t);
}

function smooth(t) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  t = clamp(t);
  return 1 - Math.pow(1 - t, 3);
}

function getAct(t) {
  for (let i = ACTS.length - 1; i >= 0; i--) {
    if (t >= ACTS[i].start) return { index: i, ...ACTS[i] };
  }
  return { index: 0, ...ACTS[0] };
}

class DarkMorningRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.W = canvas.width;
    this.H = canvas.height;

    // Precompute deterministic particles & props
    const rand = mulberry32(4099);
    this.mistParticles = Array.from({ length: 120 }, () => ({
      x: rand() * 1920,
      y: rand() * 1080,
      len: 18 + rand() * 44,
      speed: 260 + rand() * 340,
      alpha: 0.08 + rand() * 0.22,
      w: 1 + rand() * 1.4
    }));

    this.rainDrops = Array.from({ length: 160 }, () => ({
      x: rand() * 2100 - 100,
      y: rand() * 1080,
      len: 22 + rand() * 36,
      speed: 680 + rand() * 420,
      alpha: 0.1 + rand() * 0.2
    }));

    this.clouds = Array.from({ length: 28 }, (_, i) => ({
      x: rand() * 2400 - 240,
      y: (i / 28) * 1150 - 100,
      r: 140 + rand() * 220,
      layer: i % 3,
      speed: 14 + (i % 3) * 12
    }));

    this.bloodSplatters = Array.from({ length: 42 }, () => ({
      x: rand() * 1920,
      y: 260 + rand() * 620,
      r: 10 + rand() * 42,
      drips: 2 + Math.floor(rand() * 5),
      seed: rand()
    }));

    this.crows = Array.from({ length: 7 }, (_, i) => ({
      x: rand() * 1920,
      y: 120 + rand() * 260,
      scale: 0.55 + rand() * 0.6,
      speed: 55 + rand() * 45,
      phase: i * 1.4
    }));

    // Precompute town skyline silhouettes
    this.townRowFar = Array.from({ length: 22 }, (_, i) => ({
      x: i * 95 - 40,
      w: 80 + rand() * 55,
      h: 110 + rand() * 120,
      roof: rand() > 0.3 ? "gable" : "pagoda"
    }));
    this.townRowNear = Array.from({ length: 14 }, (_, i) => ({
      x: i * 150 - 60,
      w: 130 + rand() * 65,
      h: 170 + rand() * 170,
      roof: rand() > 0.45 ? "pagoda" : "gable",
      windows: Math.floor(rand() * 3) + 1
    }));
  }

  render(t) {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.W, this.H);

    // Subtle handheld anime camera shake on impact beats
    const shake = this._getShake(t);
    if (shake > 0) {
      ctx.translate(
        Math.sin(t * 73) * shake,
        Math.cos(t * 89) * shake * 0.8
      );
    }

    if (t < 22) {
      this._renderAct1_CloudsToTown(ctx, t);
    } else if (t < 42) {
      this._renderAct2_BloodStainedTown(ctx, t - 22);
    } else if (t < 66) {
      this._renderAct3_KatanaEyesFace(ctx, t - 42);
    } else if (t < 84) {
      this._renderAct4_RoyalWhiteCourt(ctx, t - 66);
    } else if (t < 100) {
      this._renderAct5_ServantWitness(ctx, t - 84);
    } else {
      this._renderAct6_ChiefWarning(ctx, t - 100);
    }

    // Global cool dark-morning overlays
    this._drawVignette(ctx, 0.48);
    this._drawCameraHud(ctx, t);
    this._drawSubtitles(ctx, t);
    this._drawCrossfades(ctx, t);
    this._drawLetterbox(ctx);

    ctx.restore();
  }

  _drawCameraHud(ctx, t) {
    let cam = "CRANE DESCENT • ABOVE CLOUDS";
    if (t >= 22 && t < 42) cam = "DUTCH TILT • EMPTY STREET";
    else if (t >= 42 && t < 53.8) cam = "EXTREME CLOSE-UP • KATANA";
    else if (t >= 53.8 && t < 59.8) cam = "IMPACT ZOOM • EYES REVEAL";
    else if (t >= 59.8 && t < 66) cam = "DOLLY BACK • FACE REVEAL";
    else if (t >= 66 && t < 84) cam = "LOW ANGLE • ROYAL WHITE COURT";
    else if (t >= 84 && t < 88) cam = "DUTCH TILT • SERVANT SHOCK";
    else if (t >= 88 && t < 100) cam = "TRACKING PAN • SPRINT";
    else if (t >= 100 && t < 114.2) cam = "THRONE HALL • WARNING";
    else if (t >= 114.2) cam = "LOW ANGLE • CLIFFHANGER";

    ctx.save();
    ctx.font = "700 20px 'Segoe UI', monospace";
    ctx.fillStyle = "rgba(210, 228, 250, 0.58)";
    ctx.textAlign = "right";
    ctx.fillText(`CAM: ${cam}`, this.W - 44, 114);
    ctx.restore();
  }

  _getShake(t) {
    if (t >= 54.0 && t < 54.8) return (1 - (t - 54.0) / 0.8) * 14;
    if (t >= 60.0 && t < 60.5) return (1 - (t - 60.0) / 0.5) * 9;
    if (t >= 85.2 && t < 86.0) return (1 - (t - 85.2) / 0.8) * 18;
    if (t >= 114.2 && t < 115.0) return (1 - (t - 114.2) / 0.8) * 10;
    return 0;
  }

  // ------------------------------------------------------------
  // SHARED ANIME HELPERS
  // ------------------------------------------------------------
  _drawSky(ctx, top = "#070b14", mid = "#131d2f", bot = "#293b56") {
    const g = ctx.createLinearGradient(0, 0, 0, this.H);
    g.addColorStop(0, top);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.W, this.H);
  }

  _drawCoolAir(ctx, t, intensity = 1, angle = 0.22) {
    ctx.save();
    // Diagonal wind/cool morning air streaks
    for (const p of this.mistParticles) {
      const x = ((p.x + t * p.speed) % (this.W + 240)) - 120;
      const y = ((p.y + t * p.speed * angle) % (this.H + 120)) - 60;
      ctx.strokeStyle = `rgba(195, 220, 250, ${p.alpha * intensity})`;
      ctx.lineWidth = p.w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + p.len, y + p.len * angle);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawLightRain(ctx, t, alphaMul = 0.6) {
    ctx.save();
    ctx.lineCap = "round";
    for (const d of this.rainDrops) {
      const x = ((d.x - t * 180) % (this.W + 200) + this.W + 200) % (this.W + 200) - 100;
      const y = ((d.y + t * d.speed) % (this.H + 120)) - 60;
      ctx.strokeStyle = `rgba(175, 200, 232, ${d.alpha * alphaMul})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - d.len * 0.22, y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawCrows(ctx, t, alpha = 0.85, yOffset = 0) {
    ctx.save();
    ctx.fillStyle = `rgba(8, 10, 16, ${alpha})`;
    for (const c of this.crows) {
      const x = ((c.x + t * c.speed) % (this.W + 240)) - 120;
      const y = c.y + yOffset + Math.sin(t * 2 + c.phase) * 14;
      const flap = Math.sin(t * 7 + c.phase) * 10;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-18, -14 + flap, -34, -4 + flap);
      ctx.quadraticCurveTo(-14, 0, 0, 6);
      ctx.quadraticCurveTo(14, 0, 34, -4 + flap);
      ctx.quadraticCurveTo(18, -14 + flap, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawCloudPuff(ctx, x, y, r, color, highlight = null) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.arc(x - r * 0.65, y + r * 0.18, r * 0.72, 0, Math.PI * 2);
    ctx.arc(x + r * 0.68, y + r * 0.15, r * 0.78, 0, Math.PI * 2);
    ctx.arc(x + r * 0.22, y - r * 0.25, r * 0.65, 0, Math.PI * 2);
    ctx.fill();
    if (highlight) {
      ctx.fillStyle = highlight;
      ctx.beginPath();
      ctx.arc(x + r * 0.15, y - r * 0.35, r * 0.45, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBloodSplatter(ctx, x, y, r, drips = 3, seed = 0.5, alpha = 0.92) {
    ctx.save();
    const rng = mulberry32(Math.floor(seed * 99999));
    ctx.fillStyle = `rgba(148, 12, 24, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Irregular splash lobes
    for (let i = 0; i < 6; i++) {
      const a = rng() * Math.PI * 2;
      const dist = r * (0.65 + rng() * 0.95);
      const sr = r * (0.14 + rng() * 0.32);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wet drips running downward
    for (let i = 0; i < drips; i++) {
      const dx = (rng() - 0.5) * r * 1.5;
      const dl = r * (1.2 + rng() * 2.8);
      const dw = Math.max(2, r * (0.1 + rng() * 0.12));
      ctx.fillStyle = `rgba(128, 8, 20, ${alpha * 0.95})`;
      ctx.beginPath();
      ctx.roundRect(x + dx - dw / 2, y, dw, dl, dw / 2);
      ctx.fill();
      // Drop bead
      ctx.beginPath();
      ctx.arc(x + dx, y + dl, dw * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    // Specular wet sheen
    ctx.fillStyle = `rgba(255, 110, 125, ${alpha * 0.28})`;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.25, r * 0.32, r * 0.15, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawSpeedLines(ctx, cx, cy, count, alpha, innerR = 180, color = "rgba(255,255,255,") {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.sin(i * 19.3) * 0.04;
      const w = 1.2 + (i % 4) * 1.4;
      const r0 = innerR + (i % 5) * 45;
      const r1 = 1350;
      ctx.strokeStyle = `${color}${alpha * (0.4 + (i % 3) * 0.25)})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
      ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawVignette(ctx, strength = 0.5) {
    const g = ctx.createRadialGradient(
      this.W / 2, this.H / 2, this.H * 0.32,
      this.W / 2, this.H / 2, this.W * 0.65
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(2,4,10,${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.W, this.H);
  }

  _drawLetterbox(ctx) {
    const barH = 74;
    ctx.fillStyle = "#030408";
    ctx.fillRect(0, 0, this.W, barH);
    ctx.fillRect(0, this.H - barH, this.W, barH);
  }

  _drawCrossfades(ctx, t) {
    let black = 0;
    // Opening fade in
    if (t < 1.8) black = 1 - t / 1.8;
    // Smooth dark cuts between acts
    const cuts = [22, 42, 66, 84, 100];
    for (const c of cuts) {
      const d = Math.abs(t - c);
      if (d < 0.45) black = Math.max(black, 1 - d / 0.45);
    }
    // Ending fade to black
    if (t > 116.5) black = Math.max(black, (t - 116.5) / 2.2);

    if (black > 0.01) {
      ctx.fillStyle = `rgba(3, 4, 8, ${clamp(black)})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  _drawSubtitles(ctx, t) {
    const lines = [
      { s: 1.5,  e: 6.5,  speaker: "", text: "A dark morning… cold air hung motionless over the silent town." },
      { s: 25.0, e: 31.5, speaker: "", text: "Not a single soul remained on the streets." },
      { s: 32.5, e: 39.5, speaker: "", text: "Only crimson blood smeared across the walls and rooftops." },
      { s: 44.0, e: 49.5, speaker: "", text: "Heavy footsteps echoed through the mist… dragging a blood-soaked katana." },
      { s: 70.0, e: 76.5, speaker: "", text: "He stepped into the Town Capital — the grand white Royal Court." },
      { s: 86.0, e: 91.5, speaker: "SERVANT", text: "…Wait— who is that man?!" },
      { s: 101.5, e: 105.5, speaker: "SERVANT", text: "Sir! A person is holding a katana!" },
      { s: 105.8, e: 109.8, speaker: "SERVANT", text: "He is filled with so much anger—" },
      { s: 110.1, e: 114.2, speaker: "SERVANT", text: "I think he will kill you! Please, leave this place!" }
    ];

    const active = lines.find(l => t >= l.s && t <= l.e);
    if (!active) return;

    const fade = Math.min(clamp((t - active.s) / 0.35), clamp((active.e - t) / 0.35));
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = "center";

    // Subtle dark pill behind subtitle
    ctx.font = active.speaker ? "700 34px 'Segoe UI', sans-serif" : "italic 30px 'Segoe UI', sans-serif";
    const fullText = active.speaker ? `${active.speaker}:  “${active.text}”` : active.text;
    const tw = ctx.measureText(fullText).width;
    ctx.fillStyle = "rgba(4, 6, 12, 0.72)";
    ctx.beginPath();
    ctx.roundRect(this.W / 2 - tw / 2 - 34, this.H - 144, tw + 68, 58, 10);
    ctx.fill();

    // Crisp outline + fill
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#04060c";
    ctx.strokeText(fullText, this.W / 2, this.H - 104);

    if (active.speaker) {
      ctx.fillStyle = "#ffe3e6";
    } else {
      ctx.fillStyle = "#dce6f5";
    }
    ctx.fillText(fullText, this.W / 2, this.H - 104);
    ctx.restore();
  }

  // ------------------------------------------------------------
  // ACT I (0–22s): Camera descends from ABOVE dark clouds to town
  // ------------------------------------------------------------
  _renderAct1_CloudsToTown(ctx, t) {
    const p = smooth(t / 22); // 0 = high above clouds, 1 = overlooking town below
    this._drawSky(ctx, "#050811", "#0f192b", "#2a3f5e");

    // Faint cold pale dawn crescent glow behind storm clouds
    const glowY = lerp(340, 620, p);
    const dawn = ctx.createRadialGradient(960, glowY, 30, 960, glowY, 680);
    dawn.addColorStop(0, "rgba(130, 175, 225, 0.32)");
    dawn.addColorStop(0.5, "rgba(60, 95, 145, 0.14)");
    dawn.addColorStop(1, "rgba(10, 16, 28, 0)");
    ctx.fillStyle = dawn;
    ctx.fillRect(0, 0, this.W, this.H);

    // Distant moon / muted dawn disc hidden partially in clouds
    ctx.fillStyle = "rgba(210, 228, 250, 0.28)";
    ctx.beginPath();
    ctx.arc(1320, lerp(250, 420, p), 54, 0, Math.PI * 2);
    ctx.fill();

    // Camera descending BELOW cloud deck: town rises smoothly into frame!
    const townReveal = smooth((t - 8.5) / 13.5);
    const townBaseY = lerp(1420, 860, townReveal);

    if (townReveal > 0.01) {
      // Distant mountain ridge
      ctx.fillStyle = "#0e1626";
      ctx.beginPath();
      ctx.moveTo(0, townBaseY);
      ctx.lineTo(280, townBaseY - 260);
      ctx.lineTo(640, townBaseY - 170);
      ctx.lineTo(980, townBaseY - 310);
      ctx.lineTo(1360, townBaseY - 210);
      ctx.lineTo(1690, townBaseY - 280);
      ctx.lineTo(1920, townBaseY - 150);
      ctx.lineTo(1920, 1080);
      ctx.lineTo(0, 1080);
      ctx.closePath();
      ctx.fill();

      // Far royal white citadel silhouette gleaming faintly in the distance
      this._drawDistantCastle(ctx, 960, townBaseY - 150, 0.85);

      // Far town rooftops
      for (const b of this.townRowFar) {
        this._drawAnimeHouse(ctx, b.x, townBaseY - b.h + 40, b.w, b.h, b.roof, "#111927", "#1a2538", false);
      }

      // Near town rooftops emerging through mist
      for (const b of this.townRowNear) {
        this._drawAnimeHouse(ctx, b.x, townBaseY - b.h + 150, b.w, b.h, b.roof, "#0b101b", "#151e30", true);
      }

      // Ground mist pool at bottom
      const mist = ctx.createLinearGradient(0, townBaseY - 80, 0, this.H);
      mist.addColorStop(0, "rgba(110, 145, 190, 0)");
      mist.addColorStop(0.5, "rgba(95, 128, 168, 0.22)");
      mist.addColorStop(1, "rgba(8, 12, 22, 0.92)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, townBaseY - 80, this.W, this.H - (townBaseY - 80));
    }

    // Parallax storm clouds parting as camera dives from upside of clouds to below!
    for (const c of this.clouds) {
      const layerFactor = c.layer === 0 ? 1.45 : c.layer === 1 ? 1.05 : 0.72;
      const cx = ((c.x + t * c.speed) % 2400) - 240;
      const cy = c.y - p * 1120 * layerFactor + (c.layer * 60);
      const col = c.layer === 2 ? "rgba(14, 21, 36, 0.96)" : c.layer === 1 ? "rgba(22, 33, 52, 0.88)" : "rgba(38, 55, 82, 0.74)";
      const hi = c.layer === 0 ? "rgba(130, 168, 216, 0.16)" : null;
      if (cy > -400 && cy < 1380) {
        this._drawCloudPuff(ctx, cx, cy, c.r, col, hi);
      }
    }

    // Atmospheric crows flying under the cloud canopy
    if (t > 9) {
      this._drawCrows(ctx, t, clamp((t - 9) / 3) * 0.85, 180 - townReveal * 80);
    }

    this._drawCoolAir(ctx, t, 1.1);
    this._drawLightRain(ctx, t, 0.5);

    // Opening anime title card while floating over the dark clouds
    if (t > 1.8 && t < 8.5) {
      const a = Math.min(clamp((t - 1.8) / 1.2), clamp((8.5 - t) / 1.3));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = "center";
      ctx.fillStyle = "#d92638";
      ctx.font = "700 42px 'Segoe UI', sans-serif";
      ctx.fillText("暗 い 朝", this.W / 2, 415);
      ctx.fillStyle = "#eef4fc";
      ctx.font = "800 96px 'Segoe UI', sans-serif";
      ctx.fillText("DARK MORNING", this.W / 2, 515);
      ctx.restore();
    }
  }

  _drawDistantCastle(ctx, cx, baseY, scale = 1) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#607592";
    ctx.strokeStyle = "#162033";
    ctx.lineWidth = 3;
    // Central white royal tower
    ctx.fillRect(-110, -140, 220, 160);
    ctx.strokeRect(-110, -140, 220, 160);
    // Side spires
    ctx.fillRect(-190, -90, 80, 110);
    ctx.fillRect(110, -90, 80, 110);
    // Roofs
    ctx.fillStyle = "#95adc9";
    ctx.beginPath(); ctx.moveTo(-135, -140); ctx.lineTo(0, -250); ctx.lineTo(135, -140); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-210, -90); ctx.lineTo(-150, -170); ctx.lineTo(-90, -90); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(90, -90); ctx.lineTo(150, -170); ctx.lineTo(210, -90); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Glowing tall arch windows
    ctx.fillStyle = "#d9e7fa";
    ctx.fillRect(-28, -95, 56, 70);
    ctx.restore();
  }

  _drawAnimeHouse(ctx, x, y, w, h, roofType, bodyCol, roofCol, showLantern) {
    ctx.save();
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = "#04060b";
    ctx.lineWidth = 3;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = roofCol;
    ctx.beginPath();
    if (roofType === "pagoda") {
      ctx.moveTo(x - 24, y + 6);
      ctx.quadraticCurveTo(x + w / 2, y - 36, x + w + 24, y + 6);
      ctx.lineTo(x + w * 0.78, y - 34);
      ctx.lineTo(x + w * 0.22, y - 34);
    } else {
      ctx.moveTo(x - 16, y + 4);
      ctx.lineTo(x + w / 2, y - 46);
      ctx.lineTo(x + w + 16, y + 4);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Unlit cold windows (deserted town!)
    ctx.fillStyle = "#070a12";
    ctx.fillRect(x + w * 0.22, y + h * 0.32, w * 0.2, h * 0.22);
    ctx.fillRect(x + w * 0.58, y + h * 0.32, w * 0.2, h * 0.22);

    if (showLantern) {
      ctx.fillStyle = "#5b3b24";
      ctx.beginPath();
      ctx.arc(x + w * 0.12, y + 36, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------
  // ACT II (22–42s): Empty street & horrific blood on buildings
  // ------------------------------------------------------------
  _renderAct2_BloodStainedTown(ctx, lt) {
    const pan = smooth(lt / 20);
    // Subtle thriller Dutch tilt for psychological unease
    ctx.save();
    ctx.translate(this.W / 2, this.H / 2);
    ctx.rotate(Math.sin(lt * 0.35) * 0.025 + 0.032);
    ctx.scale(1.09, 1.09);
    ctx.translate(-this.W / 2, -this.H / 2);
    this._drawSky(ctx, "#05070e", "#121b2c", "#2a394e");

    // Distant perspective street vanishing point
    const vx = 960 - pan * 60;
    const vy = 490;

    // Ground cobblestones
    const gCol = ctx.createLinearGradient(0, vy, 0, this.H);
    gCol.addColorStop(0, "#182132");
    gCol.addColorStop(1, "#0a0e17");
    ctx.fillStyle = gCol;
    ctx.fillRect(0, vy, this.W, this.H - vy);

    // Perspective stone lines
    ctx.strokeStyle = "rgba(8, 12, 20, 0.7)";
    ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + i * 260, this.H);
      ctx.stroke();
    }

    // Left wall row (anime wood/plaster houses)
    ctx.fillStyle = "#1c2433";
    ctx.strokeStyle = "#06080f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.lineTo(vx - 190, vy - 120);
    ctx.lineTo(vx - 190, vy + 90);
    ctx.lineTo(0, 950);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right wall row
    ctx.fillStyle = "#18202e";
    ctx.beginPath();
    ctx.moveTo(this.W, 110);
    ctx.lineTo(vx + 190, vy - 120);
    ctx.lineTo(vx + 190, vy + 90);
    ctx.lineTo(this.W, 960);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved dark roofs overhanging street
    ctx.fillStyle = "#0d1320";
    ctx.beginPath(); ctx.moveTo(0, 80); ctx.lineTo(vx - 160, vy - 140); ctx.lineTo(vx - 210, vy - 110); ctx.lineTo(0, 210); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(this.W, 75); ctx.lineTo(vx + 160, vy - 140); ctx.lineTo(vx + 210, vy - 110); ctx.lineTo(this.W, 200); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Sliding wooden doors / ajar shutter for eerie empty vibe
    ctx.fillStyle = "#090c14";
    ctx.beginPath(); ctx.moveTo(220, 420); ctx.lineTo(390, 448); ctx.lineTo(390, 745); ctx.lineTo(220, 825); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1520, 440); ctx.lineTo(1710, 405); ctx.lineTo(1710, 835); ctx.lineTo(1520, 745); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Dramatic blood splatters across left wall, right wall, rooftops & street
    const splatReveal = smooth(lt / 7);
    ctx.save();
    // Left building wall smears
    this._drawBloodSplatter(ctx, 180, 390, 56, 5, 0.12, splatReveal);
    this._drawBloodSplatter(ctx, 360, 510, 38, 4, 0.31, splatReveal);
    this._drawBloodSplatter(ctx, 560, 450, 28, 3, 0.44, splatReveal);
    this._drawBloodSplatter(ctx, 120, 620, 46, 4, 0.59, splatReveal);
    // Right building wall smears
    this._drawBloodSplatter(ctx, 1680, 360, 62, 6, 0.22, splatReveal);
    this._drawBloodSplatter(ctx, 1480, 500, 42, 4, 0.67, splatReveal);
    this._drawBloodSplatter(ctx, 1300, 440, 26, 3, 0.81, splatReveal);
    // Crimson puddles reflecting on cobblestones
    ctx.fillStyle = `rgba(115, 8, 18, ${0.72 * splatReveal})`;
    ctx.beginPath(); ctx.ellipse(760, 790, 125, 24, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1160, 860, 155, 28, 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(940, 720, 92, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Articulated lone villain walking forward through thick morning fog (visible right away!)
    if (lt > 1.8) {
      const walkP = clamp((lt - 1.8) / 18.2);
      const mScale = lerp(0.28, 0.78, walkP);
      const my = lerp(vy + 65, vy + 225, walkP);
      this._drawArticulatedVillain(ctx, vx, my, mScale, "walk", lt);
    }

    // Thick low drifting mist
    const fog = ctx.createLinearGradient(0, 440, 0, 880);
    fog.addColorStop(0, "rgba(105, 132, 168, 0)");
    fog.addColorStop(0.5, "rgba(105, 132, 168, 0.16)");
    fog.addColorStop(1, "rgba(12, 16, 26, 0.4)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, 440, this.W, 440);

    this._drawCoolAir(ctx, lt, 0.9);
    this._drawLightRain(ctx, lt, 0.72);
    this._drawCrows(ctx, lt, 0.7, -20);
    ctx.restore();
  }

  // ------------------------------------------------------------
  // ARTICULATED ANIME CHARACTER RIGS (4-Phase Walk/Run/Idle)
  // ------------------------------------------------------------
  _drawArticulatedVillain(ctx, x, y, scale, mode, t) {
    const isWalk = mode === "walk";
    // 4-phase cycle: Contact -> Down -> Passing -> Up
    const phase = isWalk ? t * 4.8 : t * 1.4;
    const stride = isWalk ? Math.sin(phase) : 0;
    const bob = isWalk ? Math.abs(Math.sin(phase * 2)) * 9 - 4 : Math.sin(phase) * 3;
    const sway = Math.sin(t * 4.6) * (isWalk ? 18 : 26);

    ctx.save();
    ctx.translate(x, y + bob * scale);
    ctx.scale(scale, scale);

    // Contact shadow on ground
    ctx.fillStyle = "rgba(4, 6, 12, 0.48)";
    ctx.beginPath();
    ctx.ellipse(0, 126, 72, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Articulated hakama legs (left/right alternating stride)
    const leftLegX = stride * 28;
    const rightLegX = -stride * 28;
    const leftLift = isWalk ? Math.max(0, Math.cos(phase)) * 16 : 0;
    const rightLift = isWalk ? Math.max(0, -Math.cos(phase)) * 16 : 0;

    ctx.strokeStyle = "#080b12";
    ctx.lineCap = "round";
    ctx.lineWidth = 28;
    ctx.beginPath(); ctx.moveTo(-22, 12); ctx.lineTo(-22 + leftLegX * 0.5, 68 - leftLift * 0.4); ctx.lineTo(-22 + leftLegX, 118 - leftLift); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, 12); ctx.lineTo(22 + rightLegX * 0.5, 68 - rightLift * 0.4); ctx.lineTo(22 + rightLegX, 118 - rightLift); ctx.stroke();

    // Boots / wraps
    ctx.fillStyle = "#182030";
    ctx.fillRect(-34 + leftLegX, 108 - leftLift, 28, 16);
    ctx.fillRect(10 + rightLegX, 108 - rightLift, 28, 16);

    // Secondary-motion layered dark cloak / haori (trails with wind)
    ctx.fillStyle = "#090c14";
    ctx.strokeStyle = "#2b3b54";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-54, -125);
    ctx.lineTo(54, -125);
    ctx.lineTo(86 + sway, 68);
    ctx.lineTo(24 + sway * 0.5, 48);
    ctx.lineTo(-16 + sway * 0.4, 72);
    ctx.lineTo(-78 + sway * 0.85, 58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Torso & crimson obi sash
    ctx.fillStyle = "#121826";
    ctx.fillRect(-44, -120, 88, 134);
    ctx.fillStyle = "#7a1420";
    ctx.fillRect(-46, -8, 92, 22);

    // Left arm swinging naturally opposite to stride
    ctx.strokeStyle = "#0c101b";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-48, -108);
    ctx.lineTo(-66 - stride * 12, -48);
    ctx.lineTo(-62 - stride * 24, 6);
    ctx.stroke();

    // Right arm gripping katana low
    ctx.beginPath();
    ctx.moveTo(48, -108);
    ctx.lineTo(64 + stride * 10, -48);
    ctx.lineTo(58 + stride * 14, -4);
    ctx.stroke();

    // Detailed katana + scabbard & wet crimson edge
    ctx.strokeStyle = "#0f1420";
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-44, -2); ctx.lineTo(-125, -48); ctx.stroke(); // Scabbard at hip

    ctx.strokeStyle = "#dce8fa";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(58 + stride * 14, -6); ctx.lineTo(196 + stride * 18, 96); ctx.stroke();
    ctx.strokeStyle = "#d92638";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(126 + stride * 16, 44); ctx.lineTo(196 + stride * 18, 96); ctx.stroke();

    // Head & windswept dark anime hair
    ctx.fillStyle = "#080b12";
    ctx.beginPath(); ctx.arc(0, -162, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-36, -158);
    ctx.lineTo(-48 + sway * 0.35, -196);
    ctx.lineTo(-12, -206);
    ctx.lineTo(18 + sway * 0.25, -210);
    ctx.lineTo(44 + sway * 0.4, -184);
    ctx.lineTo(36, -154);
    ctx.closePath();
    ctx.fill();

    // Piercing crimson eyes visible in standing cliffhanger
    if (!isWalk) {
      ctx.fillStyle = "#ff2b44";
      ctx.beginPath(); ctx.arc(-11, -162, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(11, -162, 4.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // ------------------------------------------------------------
  // ACT III (42–66s): Katana focus -> Eyes reveal -> Face reveal
  // ------------------------------------------------------------
  _renderAct3_KatanaEyesFace(ctx, lt) {
    if (lt < 11.8) {
      // Shot 3A: Extreme close-up on blood-soaked KATANA dragged over stone
      this._renderShot_KatanaCloseUp(ctx, lt);
    } else if (lt < 17.8) {
      // Shot 3B: Dramatic ANIME EYES reveal with speedlines & crimson glare
      this._renderShot_EyesReveal(ctx, lt - 11.8);
    } else {
      // Shot 3C: Full shadowed FACE reveal of the furious villain
      this._renderShot_FaceReveal(ctx, lt - 17.8);
    }
  }

  _renderShot_KatanaCloseUp(ctx, lt) {
    this._drawSky(ctx, "#04060b", "#0e1522", "#1a2538");
    const slide = Math.sin(lt * 2.2) * 18;

    // Blurred cobblestone road background
    ctx.fillStyle = "#101622";
    ctx.fillRect(0, 620, this.W, 460);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(25,34,52,0.5)" : "rgba(10,14,22,0.6)";
      ctx.fillRect(((i * 260 - lt * 120) % 2100 + 2100) % 2100 - 150, 680 + (i % 3) * 60, 220, 42);
    }

    ctx.save();
    ctx.translate(960, 520 + slide);
    ctx.rotate(-0.22);

    // Katana handle (tsuka) & guard (tsuba) at top-left
    ctx.fillStyle = "#12151f";
    ctx.strokeStyle = "#04060a";
    ctx.lineWidth = 4;
    ctx.fillRect(-760, -24, 240, 48);
    ctx.strokeRect(-760, -24, 240, 48);
    // Diamond wrap pattern on handle
    ctx.fillStyle = "#7a1420";
    for (let i = 0; i < 6; i++) {
      const dx = -730 + i * 36;
      ctx.beginPath();
      ctx.moveTo(dx, 0); ctx.lineTo(dx + 14, -14); ctx.lineTo(dx + 28, 0); ctx.lineTo(dx + 14, 14);
      ctx.closePath(); ctx.fill();
    }
    // Hand gripping hilt
    ctx.fillStyle = "#c9a89a";
    ctx.beginPath(); ctx.roundRect(-640, -34, 96, 68, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0a0c12"; // Sleeve cuff
    ctx.fillRect(-840, -56, 210, 112);

    // Tsuba (guard)
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(-520, -68, 22, 136);
    ctx.strokeRect(-520, -68, 22, 136);

    // Gleaming curved anime steel blade
    const bladeGrad = ctx.createLinearGradient(0, -28, 0, 28);
    bladeGrad.addColorStop(0, "#4f5c73");
    bladeGrad.addColorStop(0.45, "#d8e5f7");
    bladeGrad.addColorStop(0.75, "#f8fbff");
    bladeGrad.addColorStop(1, "#6c7e98");
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(-498, -22);
    ctx.quadraticCurveTo(80, -34, 640, -6);
    ctx.lineTo(720, 6);
    ctx.quadraticCurveTo(80, 24, -498, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Specular glint sweeping down the blade
    const glintX = lerp(-480, 680, (lt * 0.42) % 1);
    ctx.save();
    ctx.clip();
    const gl = ctx.createLinearGradient(glintX - 80, -40, glintX + 80, 40);
    gl.addColorStop(0, "rgba(255,255,255,0)");
    gl.addColorStop(0.5, "rgba(255,255,255,0.85)");
    gl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(glintX - 90, -60, 180, 120);
    ctx.restore();

    // Heavy wet crimson BLOOD attached along the katana edge
    ctx.fillStyle = "rgba(155, 10, 22, 0.92)";
    ctx.beginPath();
    ctx.moveTo(-220, 4);
    ctx.quadraticCurveTo(-80, -8, 120, 2);
    ctx.quadraticCurveTo(360, -14, 712, 4);
    ctx.lineTo(695, 18);
    ctx.quadraticCurveTo(320, 26, 90, 20);
    ctx.quadraticCurveTo(-90, 28, -220, 16);
    ctx.closePath();
    ctx.fill();

    // Dripping blood beads hanging & falling from the blade
    for (let i = 0; i < 4; i++) {
      const bx = -40 + i * 195;
      const cycle = (lt * 0.95 + i * 0.37) % 1;
      const dropY = 18 + Math.pow(cycle, 2) * 320;
      ctx.fillStyle = "rgba(175, 14, 28, 0.95)";
      ctx.beginPath();
      ctx.moveTo(bx - 6, 16);
      ctx.quadraticCurveTo(bx, 34, bx + 6, 16);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bx, dropY, 7, 13, 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    this._drawCoolAir(ctx, lt, 0.7);
    this._drawLightRain(ctx, lt, 0.55);
  }

  _renderShot_EyesReveal(ctx, lt) {
    // Stark black & crimson anime shock backdrop
    ctx.fillStyle = "#06080f";
    ctx.fillRect(0, 0, this.W, this.H);

    // Subtle crimson aura behind eyes
    const aura = ctx.createRadialGradient(960, 540, 80, 960, 540, 900);
    aura.addColorStop(0, "rgba(185, 22, 38, 0.26)");
    aura.addColorStop(1, "rgba(4, 6, 12, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, this.W, this.H);

    // Sharp anime speedlines radiating from gaze
    this._drawSpeedLines(ctx, 960, 540, 68, 0.38, 280, "rgba(220, 45, 65,");

    // Wide cinematic horizontal face strip framing the EYES
    const open = smooth(clamp(lt / 0.85));
    ctx.save();
    ctx.fillStyle = "#d5b5a7";
    ctx.fillRect(0, 340, this.W, 400);

    // Shadow cast heavily over brow
    ctx.fillStyle = "rgba(12, 16, 28, 0.82)";
    ctx.fillRect(0, 340, this.W, 135);

    // Left & Right furious anime eyes
    const eyeSpecs = [
      { cx: 680, dir: 1 },
      { cx: 1240, dir: -1 }
    ];
    for (const e of eyeSpecs) {
      ctx.save();
      ctx.translate(e.cx, 548);
      // Fierce brow slanted sharply inward
      ctx.fillStyle = "#070910";
      ctx.beginPath();
      ctx.moveTo(-140 * e.dir, -72);
      ctx.lineTo(135 * e.dir, -22);
      ctx.lineTo(128 * e.dir, -4);
      ctx.lineTo(-148 * e.dir, -44);
      ctx.closePath();
      ctx.fill();

      // Eye socket / sclera
      ctx.fillStyle = "#f2f5fb";
      ctx.strokeStyle = "#04060b";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-120, 0);
      ctx.quadraticCurveTo(0, -56 * open, 120, 12 * e.dir * 0.4);
      ctx.quadraticCurveTo(0, 54 * open, -120, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Piercing crimson-cold iris
      const irisR = 38 * open;
      const ir = ctx.createRadialGradient(0, 0, 4, 0, 0, irisR);
      ir.addColorStop(0, "#ff4757");
      ir.addColorStop(0.55, "#b31226");
      ir.addColorStop(1, "#35060c");
      ctx.fillStyle = ir;
      ctx.beginPath();
      ctx.arc(0, 2, irisR, 0, Math.PI * 2);
      ctx.fill();

      // Contracted intense pupil
      ctx.fillStyle = "#05060a";
      ctx.beginPath();
      ctx.arc(0, 2, 12 * open, 0, Math.PI * 2);
      ctx.fill();

      // Sharp anime eye glint
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(-12, -11 * open, 9, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Wind-blown dark hair strands crossing across forehead/eyes
    ctx.fillStyle = "#070910";
    const sway = Math.sin(lt * 5.2) * 14;
    for (let i = 0; i < 6; i++) {
      const hx = 280 + i * 260;
      ctx.beginPath();
      ctx.moveTo(hx - 40, 320);
      ctx.quadraticCurveTo(hx + sway, 460, hx - 20 + sway * 1.4, 620 + (i % 2) * 40);
      ctx.lineTo(hx + 34 + sway, 460);
      ctx.lineTo(hx + 75, 320);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle crimson flash on entry
    if (lt < 0.25) {
      ctx.fillStyle = `rgba(255, 220, 225, ${(1 - lt / 0.25) * 0.65})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
    ctx.restore();
  }

  _renderShot_FaceReveal(ctx, lt) {
    this._drawSky(ctx, "#05070e", "#101829", "#1d293e");
    const zoom = lerp(1.12, 1.0, smooth(lt / 6));

    ctx.save();
    ctx.translate(960, 560);
    ctx.scale(zoom, zoom);

    // Cold dawn rim halo behind villain
    const rim = ctx.createRadialGradient(0, -100, 90, 0, -40, 540);
    rim.addColorStop(0, "rgba(130, 165, 215, 0.22)");
    rim.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(0, -60, 540, 0, Math.PI * 2); ctx.fill();

    // Flowing dark cloak & shoulders
    ctx.fillStyle = "#090c14";
    ctx.strokeStyle = "#2b3b54";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-420, 520);
    ctx.lineTo(-270, 90);
    ctx.lineTo(0, 30);
    ctx.lineTo(270, 90);
    ctx.lineTo(420, 520);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Neck
    ctx.fillStyle = "#b08e80";
    ctx.fillRect(-58, 10, 116, 130);

    // Sharp anime jawline face
    ctx.fillStyle = "#cfaea0";
    ctx.strokeStyle = "#05070c";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-142, -230);
    ctx.lineTo(142, -230);
    ctx.lineTo(132, -20);
    ctx.lineTo(70, 56);
    ctx.lineTo(0, 94);
    ctx.lineTo(-70, 56);
    ctx.lineTo(-132, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cel-shade shadow half of face
    ctx.fillStyle = "rgba(12, 16, 28, 0.42)";
    ctx.beginPath();
    ctx.moveTo(-142, -230);
    ctx.lineTo(8, -230);
    ctx.lineTo(-14, 94);
    ctx.lineTo(-70, 56);
    ctx.lineTo(-132, -20);
    ctx.closePath();
    ctx.fill();

    // Blood smudge across his cheek
    ctx.fillStyle = "rgba(150, 12, 24, 0.85)";
    ctx.beginPath(); ctx.ellipse(72, -16, 24, 7, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(92, -6, 6, 0, Math.PI * 2); ctx.fill();

    // Furious eyes
    [-58, 58].forEach((ex, i) => {
      const dir = i === 0 ? 1 : -1;
      ctx.fillStyle = "#f2f5fb";
      ctx.beginPath();
      ctx.moveTo(ex - 38, -86);
      ctx.quadraticCurveTo(ex, -104, ex + 38, -84);
      ctx.quadraticCurveTo(ex, -68, ex - 38, -86);
      ctx.fill();
      ctx.fillStyle = "#c9182b";
      ctx.beginPath(); ctx.arc(ex, -84, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#04060a";
      ctx.beginPath(); ctx.arc(ex, -84, 5, 0, Math.PI * 2); ctx.fill();
      // Angry angled brow
      ctx.strokeStyle = "#05070c";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(ex - 44 * dir, -118);
      ctx.lineTo(ex + 40 * dir, -98);
      ctx.stroke();
    });

    // Nose & grim scowl
    ctx.strokeStyle = "#5a4138";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -68); ctx.lineTo(-6, -24); ctx.lineTo(8, -18); ctx.stroke();
    ctx.strokeStyle = "#2b1616";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-36, 26); ctx.quadraticCurveTo(0, 12, 36, 26); ctx.stroke();

    // Spiky windswept dark anime hair
    const wind = Math.sin(lt * 4.5) * 18;
    ctx.fillStyle = "#06080f";
    ctx.beginPath();
    ctx.moveTo(-162, -160);
    ctx.lineTo(-225 + wind * 0.6, -245);
    ctx.lineTo(-140, -310);
    ctx.lineTo(-65 + wind * 0.4, -365);
    ctx.lineTo(35, -340);
    ctx.lineTo(135 + wind * 0.5, -360);
    ctx.lineTo(220 + wind * 0.8, -245);
    ctx.lineTo(162, -155);
    ctx.lineTo(118, -198);
    ctx.lineTo(30, -142);
    ctx.lineTo(-42, -188);
    ctx.lineTo(-110, -138);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    this._drawCoolAir(ctx, lt, 1.0);
    this._drawLightRain(ctx, lt, 0.55);
  }

  // ------------------------------------------------------------
  // ACT IV (66–84s): Town Capital — Royal White Court
  // ------------------------------------------------------------
  _renderAct4_RoyalWhiteCourt(ctx, lt) {
    const push = smooth(lt / 18);
    this._drawSky(ctx, "#070c17", "#182438", "#324766");

    // Majestic pure white royal palace court (cool morning blue-white cel-shading)
    const cx = 960;
    const baseY = 670;

    // Court floor (polished white marble tiles)
    const floorGrad = ctx.createLinearGradient(0, baseY, 0, this.H);
    floorGrad.addColorStop(0, "#cfd9e8");
    floorGrad.addColorStop(1, "#7b8ca6");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, baseY, this.W, this.H - baseY);

    // Grand marble floor grid lines
    ctx.strokeStyle = "rgba(30, 44, 68, 0.25)";
    ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 70, baseY);
      ctx.lineTo(cx + i * 240, this.H);
      ctx.stroke();
    }

    // Grand white staircase leading up to royal palace doors
    for (let s = 0; s < 6; s++) {
      const sw = 760 - s * 44;
      const sy = baseY - s * 22;
      ctx.fillStyle = s % 2 === 0 ? "#e8eef7" : "#d0daea";
      ctx.strokeStyle = "#52637c";
      ctx.lineWidth = 2;
      ctx.fillRect(cx - sw / 2, sy - 22, sw, 22);
      ctx.strokeRect(cx - sw / 2, sy - 22, sw, 22);
    }

    // Main white royal palace facade
    ctx.fillStyle = "#e4ecf7";
    ctx.strokeStyle = "#26344c";
    ctx.lineWidth = 4;
    ctx.fillRect(420, 175, 1080, 365);
    ctx.strokeRect(420, 175, 1080, 365);

    // Ornate triangular pediment roof
    ctx.fillStyle = "#cbd6e6";
    ctx.beginPath();
    ctx.moveTo(350, 180);
    ctx.lineTo(cx, 78);
    ctx.lineTo(1570, 180);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tall grand marble columns
    const colXs = [470, 620, 770, 1150, 1300, 1450];
    for (const x of colXs) {
      const cg = ctx.createLinearGradient(x - 28, 0, x + 28, 0);
      cg.addColorStop(0, "#aab8cc");
      cg.addColorStop(0.45, "#f4f8ff");
      cg.addColorStop(1, "#9aaac0");
      ctx.fillStyle = cg;
      ctx.fillRect(x - 26, 180, 52, 360);
      ctx.strokeRect(x - 26, 180, 52, 360);
      // Column cap
      ctx.fillStyle = "#dce5f2";
      ctx.fillRect(x - 36, 180, 72, 22);
      ctx.strokeRect(x - 36, 180, 72, 22);
    }

    // Tall arched entrance doors
    ctx.fillStyle = "#182234";
    ctx.beginPath();
    ctx.moveTo(cx - 110, 540);
    ctx.lineTo(cx - 110, 330);
    ctx.arc(cx, 330, 110, Math.PI, 0, false);
    ctx.lineTo(cx + 110, 540);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flowing royal blue & gold banners waving in cool morning wind
    const flutter = Math.sin(lt * 3.8) * 16;
    [545, 1375].forEach(bx => {
      ctx.fillStyle = "#1d3b6b";
      ctx.beginPath();
      ctx.moveTo(bx - 24, 210);
      ctx.lineTo(bx + 24, 210);
      ctx.lineTo(bx + 24 + flutter, 390);
      ctx.lineTo(bx + flutter * 0.8, 358);
      ctx.lineTo(bx - 24 + flutter, 390);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#d4b46a";
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Blood trail droplets left behind on the pristine WHITE marble floor!
    const numDrops = Math.floor(lerp(2, 10, push));
    for (let i = 0; i < numDrops; i++) {
      const dy = 1010 - i * 36;
      const dx = cx + Math.sin(i * 1.3) * 12;
      ctx.fillStyle = "rgba(165, 12, 24, 0.88)";
      ctx.beginPath(); ctx.ellipse(dx, dy, 12 + (i % 3) * 4, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Villain walking FROM foreground up toward the white royal court (Low-angle looming)
    const vy = lerp(915, 650, push);
    const vScale = lerp(1.22, 0.56, push);
    this._drawArticulatedVillain(ctx, cx, vy, vScale, "walk", lt);

    this._drawCoolAir(ctx, lt, 0.9);
  }

  // ------------------------------------------------------------
  // ACT V (84–100s): Servant spots villain -> terror -> sprints!
  // ------------------------------------------------------------
  _renderAct5_ServantWitness(ctx, lt) {
    if (lt < 4.0) {
      // Shot 5A: Shock close-up with thriller Dutch tilt — Servant freezes!
      ctx.save();
      ctx.translate(this.W / 2, this.H / 2);
      ctx.rotate(lt > 1.2 ? -0.065 : -0.02);
      ctx.scale(1.12, 1.12);
      ctx.translate(-this.W / 2, -this.H / 2);
      ctx.fillStyle = "#d4dfee";
      ctx.fillRect(0, 0, this.W, this.H);

      // Dramatic anime shock background lines
      this._drawSpeedLines(ctx, 960, 500, 72, lt > 1.2 ? 0.52 : 0.14, 180, "rgba(18, 28, 48,");

      // Huge white marble pillar behind servant
      ctx.fillStyle = "#b3c2d6";
      ctx.fillRect(140, 0, 260, this.H);

      // Terrified anime servant character
      const tremble = lt > 1.2 ? Math.sin(lt * 70) * 5 : 0;
      ctx.save();
      ctx.translate(960 + tremble, 570);

      // Robe shoulders
      ctx.fillStyle = "#314c75";
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-220, 440);
      ctx.lineTo(-140, 120);
      ctx.lineTo(140, 120);
      ctx.lineTo(220, 440);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = "#e3c5b4";
      ctx.beginPath(); ctx.ellipse(0, -40, 108, 132, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Hair
      ctx.fillStyle = "#222938";
      ctx.beginPath();
      ctx.arc(0, -82, 112, Math.PI, 0, false);
      ctx.lineTo(118, -32); ctx.lineTo(68, -68); ctx.lineTo(0, -56); ctx.lineTo(-76, -74); ctx.lineTo(-118, -32);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Wide terrified eyes with tiny pupils!
      [-42, 42].forEach(ex => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.ellipse(ex, -42, 28, lt > 1.2 ? 32 : 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0a0d16";
        ctx.beginPath(); ctx.arc(ex, -42, lt > 1.2 ? 6 : 10, 0, Math.PI * 2); ctx.fill();
      });

      // Open shocked mouth + anime sweat drop
      ctx.fillStyle = "#4d1a20";
      ctx.beginPath(); ctx.ellipse(0, 38, 22, lt > 1.2 ? 32 : 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (lt > 1.2) {
        ctx.fillStyle = "#9ad3ff";
        ctx.beginPath();
        ctx.moveTo(86, -120);
        ctx.quadraticCurveTo(106, -86, 86, -72);
        ctx.quadraticCurveTo(66, -86, 86, -120);
        ctx.fill();
      }
      ctx.restore();

      // Dropping ceramic cup at lower right on shock
      if (lt > 1.8) {
        const dropY = 660 + Math.pow((lt - 1.8) * 1.4, 2) * 280;
        ctx.fillStyle = "#f4f7fc";
        ctx.strokeStyle = "#3a4961";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(1220, dropY, 44, 34, 8); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else {
      // Shot 5B: Servant SPRINTING down the grand white corridor!
      const runT = lt - 4.0;
      const scroll = (runT * 420) % 420;

      // Corridor ceiling & floor
      ctx.fillStyle = "#bac7db";
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.fillStyle = "#8c9cb5";
      ctx.fillRect(0, 720, this.W, 360);

      // Passing tall white columns (parallax)
      for (let i = -1; i < 6; i++) {
        const px = i * 420 - scroll;
        ctx.fillStyle = "#eef4fc";
        ctx.strokeStyle = "#526582";
        ctx.lineWidth = 4;
        ctx.fillRect(px, 60, 120, 680);
        ctx.strokeRect(px, 60, 120, 680);
        // Dark archway between pillars
        ctx.fillStyle = "#162134";
        ctx.fillRect(px + 170, 180, 190, 480);
      }

      // Panic horizontal speedlines
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 16; i++) {
        const lx = ((i * 190 - runT * 1100) % 2100 + 2100) % 2100 - 150;
        const ly = 110 + (i * 57) % 820;
        ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 180, ly); ctx.stroke();
      }

      // Articulated anime SPRINT cycle (airborne peak, bent knees, pumping elbows, trailing scarf, dust)
      const phase = runT * 18;
      const stride = Math.sin(phase);
      const airLift = Math.max(0, Math.sin(phase * 2)) * 28;
      const dustCycle = (runT * 4.5) % 1;

      // Stone dust puffs behind running feet
      ctx.fillStyle = `rgba(220, 232, 248, ${(1 - dustCycle) * 0.55})`;
      ctx.beginPath(); ctx.arc(825 - dustCycle * 90, 815, 16 + dustCycle * 34, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(765 - dustCycle * 130, 825, 12 + dustCycle * 26, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(920, 625 - airLift);
      ctx.rotate(0.28); // Aggressive forward anime sprint lean

      // Trailing panic scarf / sash
      ctx.fillStyle = "#d9c28c";
      ctx.beginPath();
      ctx.moveTo(-18, -98);
      ctx.quadraticCurveTo(-110, -108 + Math.sin(phase) * 20, -190, -78 + Math.cos(phase) * 28);
      ctx.lineTo(-175, -52 + Math.cos(phase) * 24);
      ctx.quadraticCurveTo(-96, -84, -14, -76);
      ctx.closePath();
      ctx.fill();

      // Back bent leg
      ctx.strokeStyle = "#162134";
      ctx.lineWidth = 28;
      ctx.lineCap = "round";
      const knee1X = -stride * 58;
      const knee1Y = 104 - Math.max(0, -stride) * 22;
      const foot1X = knee1X - stride * 52;
      const foot1Y = 178 - Math.max(0, stride) * 32;
      ctx.beginPath(); ctx.moveTo(-8, 42); ctx.lineTo(knee1X, knee1Y); ctx.lineTo(foot1X, foot1Y); ctx.stroke();

      // Front bent leg
      const knee2X = stride * 58;
      const knee2Y = 104 - Math.max(0, stride) * 22;
      const foot2X = knee2X + stride * 52;
      const foot2Y = 178 - Math.max(0, -stride) * 32;
      ctx.beginPath(); ctx.moveTo(8, 42); ctx.lineTo(knee2X, knee2Y); ctx.lineTo(foot2X, foot2Y); ctx.stroke();

      // Back pumping arm
      ctx.strokeStyle = "#203657";
      ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(-16, -78); ctx.lineTo(-16 + stride * 54, -22); ctx.lineTo(-10 + stride * 92, -46); ctx.stroke();

      // Torso robe
      ctx.fillStyle = "#2d4870";
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-54, -110); ctx.lineTo(52, -110); ctx.lineTo(74, 72); ctx.lineTo(-74, 72);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Front pumping arm
      ctx.strokeStyle = "#3a5c8d";
      ctx.lineWidth = 22;
      ctx.beginPath(); ctx.moveTo(16, -78); ctx.lineTo(16 - stride * 58, -18); ctx.lineTo(28 - stride * 96, -54); ctx.stroke();

      // Head looking back with flying sweat drops
      ctx.fillStyle = "#e3c5b4";
      ctx.beginPath(); ctx.arc(10, -158, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#222938";
      ctx.beginPath(); ctx.arc(10, -168, 44, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#9ad3ff";
      ctx.beginPath(); ctx.arc(-44, -168, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-72, -148, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // ------------------------------------------------------------
  // ACT VI (100–120s): Warning the Chief & Final Cliffhanger
  // ------------------------------------------------------------
  _renderAct6_ChiefWarning(ctx, lt) {
    if (lt < 14.2) {
      // Royal Throne Hall interior (cool dark morning light pouring through tall windows)
      ctx.fillStyle = "#162033";
      ctx.fillRect(0, 0, this.W, this.H);

      // Tall palace windows casting cool diagonal shafts of dawn light
      for (let i = 0; i < 3; i++) {
        const wx = 320 + i * 520;
        ctx.fillStyle = "#3c5478";
        ctx.fillRect(wx, 110, 210, 440);
        // Light beam
        ctx.fillStyle = "rgba(180, 210, 248, 0.08)";
        ctx.beginPath();
        ctx.moveTo(wx, 110);
        ctx.lineTo(wx + 210, 110);
        ctx.lineTo(wx + 420, 960);
        ctx.lineTo(wx + 120, 960);
        ctx.closePath();
        ctx.fill();
      }

      // Elevated marble dais & red carpet
      ctx.fillStyle = "#d9e2f0";
      ctx.fillRect(1080, 580, 620, 320);
      ctx.fillStyle = "#7a1622";
      ctx.fillRect(0, 740, 1280, 220);

      // THE CHIEF seated on the grand royal throne
      ctx.save();
      ctx.translate(1420, 450);
      // Throne backrest
      ctx.fillStyle = "#e8eef7";
      ctx.strokeStyle = "#8a7038";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.roundRect(-110, -190, 220, 340, 24); ctx.fill(); ctx.stroke();
      // Chief robes (royal gold & navy)
      ctx.fillStyle = "#18294a";
      ctx.strokeStyle = "#d4b46a";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-105, 220); ctx.lineTo(-76, 10); ctx.lineTo(76, 10); ctx.lineTo(105, 220); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Chief head & royal crown
      ctx.fillStyle = "#d8b8a6";
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -52, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#d9b75b";
      ctx.beginPath(); ctx.moveTo(-48, -94); ctx.lineTo(-34, -142); ctx.lineTo(0, -112); ctx.lineTo(34, -142); ctx.lineTo(48, -94); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Chief startled eyes widening as he hears the warning!
      const shock = lt > 6 ? 1 : 0;
      [-18, 18].forEach(ex => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.ellipse(ex, -52, 11, shock ? 13 : 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0a0d16";
        ctx.beginPath(); ctx.arc(ex, -52, shock ? 3.5 : 5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // Kneeling servant pleading urgently toward the Chief
      const shake = Math.sin(lt * 18) * 3;
      ctx.save();
      ctx.translate(650 + shake, 675);
      ctx.fillStyle = "#2d4870";
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-90, 120); ctx.lineTo(-54, -40); ctx.lineTo(54, -40); ctx.lineTo(96, 120); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Outstretched pleading arm pointing back toward the gate
      ctx.strokeStyle = "#2d4870";
      ctx.lineWidth = 22;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-36, -12); ctx.lineTo(-148, -68); ctx.stroke();
      // Head
      ctx.fillStyle = "#e3c5b4";
      ctx.beginPath(); ctx.arc(8, -96, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#222938";
      ctx.beginPath(); ctx.arc(8, -108, 49, Math.PI, 0); ctx.fill();
      // Animated talking mouth while shouting warning
      const talk = Math.abs(Math.sin(lt * 16));
      ctx.fillStyle = "#5a1a22";
      ctx.beginPath(); ctx.ellipse(26, -78, 12, 4 + talk * 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      // Final ominous cliffhanger silhouette: Villain standing atop the white stairs!
      this._drawSky(ctx, "#04060c", "#111b2e", "#2b3f5e");
      // Cold dawn halo behind silhouette
      const g = ctx.createRadialGradient(960, 560, 60, 960, 560, 640);
      g.addColorStop(0, "rgba(180, 208, 245, 0.35)");
      g.addColorStop(0.5, "rgba(195, 28, 44, 0.14)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.W, this.H);

      // White royal stairs silhouette
      ctx.fillStyle = "#ccd6e6";
      ctx.fillRect(0, 740, this.W, 340);

      // Villain standing menacingly atop the white stairs (extreme low-angle silhouette)
      this._drawArticulatedVillain(ctx, 960, 620, 1.48, "stand", lt);

      // Closing title card
      if (lt > 15.6) {
        const a = clamp((lt - 15.6) / 1.2);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.textAlign = "center";
        ctx.fillStyle = "#d92638";
        ctx.font = "700 32px 'Segoe UI', sans-serif";
        ctx.fillText("TO BE CONTINUED…", this.W / 2, 240);
        ctx.restore();
      }
      this._drawCoolAir(ctx, lt, 1.0);
    }
  }
}
