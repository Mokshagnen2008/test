// "Dark Morning" — v4 EXTREME Studio-Anime Edition
// 1920x1080 multi-layered cel-shaded 2D anime renderer

const DURATION = 120;
const ACTS = [
  { start: 0,   end: 22,  label: "ACT I • Dark Morning" },
  { start: 22,  end: 42,  label: "ACT II • Blood-Stained Town" },
  { start: 42,  end: 66,  label: "ACT III • Katana & Eyes" },
  { start: 66,  end: 84,  label: "ACT IV • Royal White Court" },
  { start: 84,  end: 100, label: "ACT V • The Witness" },
  { start: 100, end: 120, label: "ACT VI • The Warning" }
];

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

    const rand = mulberry32(8191);
    this.mistParticles = Array.from({ length: 140 }, () => ({
      x: rand() * 1920,
      y: rand() * 1080,
      len: 24 + rand() * 56,
      speed: 240 + rand() * 360,
      alpha: 0.06 + rand() * 0.22,
      w: 0.8 + rand() * 1.5
    }));

    this.rainDrops = Array.from({ length: 220 }, () => ({
      x: rand() * 2100 - 100,
      y: rand() * 1080,
      len: 22 + rand() * 44,
      speed: 740 + rand() * 480,
      alpha: 0.08 + rand() * 0.22
    }));

    this.clouds = Array.from({ length: 34 }, (_, i) => ({
      x: rand() * 2500 - 300,
      y: (i / 34) * 1200 - 120,
      r: 130 + rand() * 230,
      layer: i % 3,
      speed: 12 + (i % 3) * 14
    }));

    this.crows = Array.from({ length: 9 }, (_, i) => ({
      x: rand() * 1920,
      y: 110 + rand() * 280,
      scale: 0.5 + rand() * 0.65,
      speed: 55 + rand() * 55,
      phase: i * 1.3
    }));

    this.townRowFar = Array.from({ length: 26 }, (_, i) => ({
      x: i * 82 - 50,
      w: 72 + rand() * 52,
      h: 95 + rand() * 130,
      roof: rand() > 0.35 ? "pagoda" : "gable"
    }));

    this.townRowMid = Array.from({ length: 18 }, (_, i) => ({
      x: i * 118 - 60,
      w: 108 + rand() * 56,
      h: 135 + rand() * 155,
      roof: rand() > 0.4 ? "pagoda" : "gable",
      lantern: rand() > 0.45
    }));

    this.townRowNear = Array.from({ length: 13 }, (_, i) => ({
      x: i * 162 - 60,
      w: 145 + rand() * 68,
      h: 185 + rand() * 175,
      roof: rand() > 0.38 ? "pagoda" : "gable",
      lantern: true
    }));

    this.stars = Array.from({ length: 45 }, () => ({
      x: rand() * 1920,
      y: rand() * 420,
      r: 0.7 + rand() * 1.6,
      a: 0.15 + rand() * 0.35
    }));
  }

  render(t) {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.W, this.H);

    // Handheld anime camera shake on impact cues
    const shake = this._getShake(t);
    if (shake > 0) {
      ctx.translate(
        Math.sin(t * 78) * shake,
        Math.cos(t * 94) * shake * 0.75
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

    this._drawAtmospherePass(ctx, t);
    this._drawVignette(ctx, 0.52);
    this._drawCameraHud(ctx, t);
    this._drawSubtitles(ctx, t);
    this._drawCrossfades(ctx, t);
    this._drawLetterbox(ctx);

    ctx.restore();
  }

  _getShake(t) {
    if (t >= 54.0 && t < 54.85) return (1 - (t - 54.0) / 0.85) * 16;
    if (t >= 60.0 && t < 60.55) return (1 - (t - 60.0) / 0.55) * 10;
    if (t >= 85.2 && t < 86.1) return (1 - (t - 85.2) / 0.9) * 20;
    if (t >= 114.2 && t < 115.2) return (1 - (t - 114.2) / 1.0) * 12;
    return 0;
  }

  // ------------------------------------------------------------
  // SHARED ANIME ENVIRONMENT & FX HELPERS
  // ------------------------------------------------------------
  _drawSky(ctx, top = "#04070f", mid = "#101b30", bot = "#293e5d") {
    const g = ctx.createLinearGradient(0, 0, 0, this.H);
    g.addColorStop(0, top);
    g.addColorStop(0.52, mid);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.W, this.H);
  }

  _drawAtmospherePass(ctx, t) {
    // Subtle dark-morning cold color grade + occasional distant lightning flicker
    if (
      (t > 12.2 && t < 12.36) ||
      (t > 34.4 && t < 34.55) ||
      (t > 76.1 && t < 76.24) ||
      (t > 115.4 && t < 115.58)
    ) {
      ctx.fillStyle = "rgba(195, 220, 255, 0.22)";
      ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  _drawCoolAir(ctx, t, intensity = 1, angle = 0.2) {
    ctx.save();
    for (const p of this.mistParticles) {
      const x = ((p.x + t * p.speed) % (this.W + 280)) - 140;
      const y = ((p.y + t * p.speed * angle) % (this.H + 140)) - 70;
      ctx.strokeStyle = `rgba(195, 222, 252, ${p.alpha * intensity})`;
      ctx.lineWidth = p.w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + p.len, y + p.len * angle);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawLightRain(ctx, t, alphaMul = 0.65) {
    ctx.save();
    ctx.lineCap = "round";
    for (const d of this.rainDrops) {
      const x = ((d.x - t * 210) % (this.W + 220) + this.W + 220) % (this.W + 220) - 110;
      const y = ((d.y + t * d.speed) % (this.H + 140)) - 70;
      ctx.strokeStyle = `rgba(182, 208, 240, ${d.alpha * alphaMul})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - d.len * 0.24, y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawCrows(ctx, t, alpha = 0.85, yOffset = 0) {
    ctx.save();
    ctx.fillStyle = `rgba(5, 7, 13, ${alpha})`;
    for (const c of this.crows) {
      const x = ((c.x + t * c.speed) % (this.W + 260)) - 130;
      const y = c.y + yOffset + Math.sin(t * 2.1 + c.phase) * 15;
      const flap = Math.sin(t * 7.8 + c.phase) * 12;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-20, -16 + flap, -38, -5 + flap);
      ctx.quadraticCurveTo(-15, -1, 0, 7);
      ctx.quadraticCurveTo(15, -1, 38, -5 + flap);
      ctx.quadraticCurveTo(20, -16 + flap, 0, 0);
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
    ctx.arc(x - r * 0.65, y + r * 0.2, r * 0.74, 0, Math.PI * 2);
    ctx.arc(x + r * 0.7, y + r * 0.16, r * 0.8, 0, Math.PI * 2);
    ctx.arc(x + r * 0.24, y - r * 0.28, r * 0.68, 0, Math.PI * 2);
    ctx.arc(x - r * 0.25, y - r * 0.24, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    if (highlight) {
      ctx.fillStyle = highlight;
      ctx.beginPath();
      ctx.arc(x + r * 0.15, y - r * 0.38, r * 0.52, Math.PI * 1.05, Math.PI * 1.95);
      ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.34, Math.PI * 1.1, Math.PI * 1.9);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBloodSplatter(ctx, x, y, r, drips = 4, seed = 0.5, alpha = 0.94) {
    ctx.save();
    const rng = mulberry32(Math.floor(seed * 99999));
    // Dark dried blood outer halo
    ctx.fillStyle = `rgba(74, 4, 12, ${alpha * 0.72})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.16, 0, Math.PI * 2);
    ctx.fill();

    // Fresh crimson core
    ctx.fillStyle = `rgba(162, 10, 24, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Directional splatter droplets fanning outward
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2;
      const dist = r * (0.65 + rng() * 1.45);
      const sr = r * (0.1 + rng() * 0.3);
      ctx.beginPath();
      ctx.ellipse(
        x + Math.cos(a) * dist,
        y + Math.sin(a) * dist,
        sr * 1.35,
        sr * 0.85,
        a,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Thick wet drips running down vertical wall
    for (let i = 0; i < drips; i++) {
      const dx = (rng() - 0.5) * r * 1.65;
      const dl = r * (1.4 + rng() * 3.4);
      const dw = Math.max(2.5, r * (0.09 + rng() * 0.13));
      ctx.fillStyle = `rgba(130, 7, 18, ${alpha * 0.96})`;
      ctx.beginPath();
      ctx.roundRect(x + dx - dw / 2, y, dw, dl, dw / 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + dx, y + dl, dw * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wet specular highlight
    ctx.fillStyle = `rgba(255, 130, 145, ${alpha * 0.32})`;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.28, y - r * 0.28, r * 0.32, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawBloodHandprint(ctx, x, y, scale = 1, alpha = 0.85) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(-0.18);
    ctx.fillStyle = `rgba(138, 8, 20, ${alpha})`;
    // Palm smear
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // 5 finger smears
    [[-16, -24, -0.3], [-7, -34, -0.1], [4, -36, 0.04], [14, -31, 0.18], [24, -12, 0.55]].forEach(([fx, fy, rot]) => {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(rot);
      ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    // Vertical drag streak
    ctx.fillRect(-10, 18, 6, 48);
    ctx.fillRect(4, 16, 5, 62);
    ctx.restore();
  }

  _drawSpeedLines(ctx, cx, cy, count, alpha, innerR = 180, color = "rgba(255,255,255,") {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.sin(i * 19.3) * 0.04;
      const w = 1.4 + (i % 4) * 1.6;
      const r0 = innerR + (i % 5) * 42;
      const r1 = 1400;
      ctx.strokeStyle = `${color}${alpha * (0.45 + (i % 3) * 0.25)})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
      ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawVignette(ctx, strength = 0.52) {
    const g = ctx.createRadialGradient(
      this.W / 2, this.H / 2, this.H * 0.30,
      this.W / 2, this.H / 2, this.W * 0.67
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(2,4,10,${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.W, this.H);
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
    ctx.font = "700 18px 'Segoe UI', monospace";
    ctx.fillStyle = "rgba(210, 228, 250, 0.52)";
    ctx.textAlign = "right";
    ctx.fillText(`CAM: ${cam}`, this.W - 44, 112);
    ctx.restore();
  }

  _drawLetterbox(ctx) {
    const barH = 74;
    ctx.fillStyle = "#030408";
    ctx.fillRect(0, 0, this.W, barH);
    ctx.fillRect(0, this.H - barH, this.W, barH);
  }

  _drawCrossfades(ctx, t) {
    let black = 0;
    if (t < 1.5) black = 1 - t / 1.5;
    for (const c of [22, 42, 66, 84, 100]) {
      const d = Math.abs(t - c);
      if (d < 0.42) black = Math.max(black, 1 - d / 0.42);
    }
    if (t > 116.8) black = Math.max(black, (t - 116.8) / 2.2);
    if (black > 0.01) {
      ctx.fillStyle = `rgba(3, 4, 8, ${clamp(black)})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  _drawSubtitles(ctx, t) {
    const lines = [
      { s: 0.8,  e: 6.2,  speaker: "", text: "A dark morning… cold air hung motionless over the silent town." },
      { s: 23.0, e: 28.5, speaker: "", text: "Not a single soul remained on the streets." },
      { s: 30.0, e: 36.5, speaker: "", text: "Only crimson blood smeared across the walls and rooftops." },
      { s: 43.2, e: 49.5, speaker: "", text: "Heavy footsteps echoed through the mist… dragging a blood-soaked katana." },
      { s: 68.0, e: 74.5, speaker: "", text: "He entered the town capital — the grand white Royal Court." },
      { s: 85.2, e: 89.0, speaker: "SERVANT", text: "…Wait— who is that man?!" },
      { s: 100.8, e: 104.8, speaker: "SERVANT", text: "Sir! A person is holding a katana!" },
      { s: 105.2, e: 109.0, speaker: "SERVANT", text: "He is filled with so much anger—" },
      { s: 109.4, e: 113.8, speaker: "SERVANT", text: "I think he will kill you! Please, leave this place!" }
    ];

    const active = lines.find(l => t >= l.s && t <= l.e);
    if (!active) return;

    const fade = Math.min(clamp((t - active.s) / 0.3), clamp((active.e - t) / 0.3));
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = "center";
    ctx.font = active.speaker ? "700 34px 'Segoe UI', sans-serif" : "italic 30px 'Segoe UI', sans-serif";
    const fullText = active.speaker ? `${active.speaker}:  “${active.text}”` : active.text;
    const tw = ctx.measureText(fullText).width;
    ctx.fillStyle = "rgba(4, 6, 12, 0.78)";
    ctx.beginPath();
    ctx.roundRect(this.W / 2 - tw / 2 - 36, this.H - 144, tw + 72, 58, 10);
    ctx.fill();
    ctx.strokeStyle = active.speaker ? "rgba(217, 38, 56, 0.55)" : "rgba(130, 165, 215, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.strokeStyle = "#04060c";
    ctx.strokeText(fullText, this.W / 2, this.H - 104);
    ctx.fillStyle = active.speaker ? "#ffe6e9" : "#e3ecf8";
    ctx.fillText(fullText, this.W / 2, this.H - 104);
    ctx.restore();
  }

  // ------------------------------------------------------------
  // STUDIO-QUALITY ARTICULATED ANIME CHARACTERS
  // ------------------------------------------------------------
  _drawDetailedVillain(ctx, x, y, scale, mode, t) {
    const isWalk = mode === "walk";
    const phase = isWalk ? t * 4.8 : t * 1.4;
    const stride = isWalk ? Math.sin(phase) : 0;
    const bob = isWalk ? Math.abs(Math.sin(phase * 2)) * 9 - 4 : Math.sin(phase) * 3;
    const sway = Math.sin(t * 4.4) * (isWalk ? 22 : 34);

    ctx.save();
    ctx.translate(x, y + bob * scale);
    ctx.scale(scale, scale);

    // Grounded contact shadow
    ctx.fillStyle = "rgba(2, 4, 10, 0.56)";
    ctx.beginPath();
    ctx.ellipse(0, 134, 82, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Articulated hakama trousers (deep slate + crisp ink lines + fold highlights)
    const lX = stride * 30;
    const rX = -stride * 30;
    const lLift = isWalk ? Math.max(0, Math.cos(phase)) * 18 : 0;
    const rLift = isWalk ? Math.max(0, -Math.cos(phase)) * 18 : 0;

    // Back leg
    ctx.fillStyle = "#101624";
    ctx.strokeStyle = "#04060c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-36, 4); ctx.lineTo(-4, 4);
    ctx.lineTo(2 + lX, 118 - lLift); ctx.lineTo(-34 + lX, 118 - lLift);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Front leg
    ctx.fillStyle = "#151d30";
    ctx.beginPath();
    ctx.moveTo(4, 4); ctx.lineTo(38, 4);
    ctx.lineTo(34 + rX, 118 - rLift); ctx.lineTo(-4 + rX, 118 - rLift);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Leg shin wraps & dark boots
    ctx.fillStyle = "#0a0d16";
    ctx.fillRect(-35 + lX, 108 - lLift, 38, 22);
    ctx.fillRect(-4 + rX, 108 - rLift, 39, 22);

    // Flowing layered haori cloak (outer tattered tails with cool blue dawn rim light)
    ctx.fillStyle = "#080b13";
    ctx.strokeStyle = "#3c5478";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-62, -132);
    ctx.lineTo(62, -132);
    ctx.quadraticCurveTo(96 + sway * 0.4, -30, 106 + sway, 82);
    ctx.lineTo(54 + sway * 0.7, 62);
    ctx.lineTo(14 + sway * 0.5, 92);
    ctx.lineTo(-36 + sway * 0.65, 68);
    ctx.lineTo(-92 + sway * 0.9, 86);
    ctx.quadraticCurveTo(-84 + sway * 0.3, -24, -62, -132);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // High samurai collar + dark kimono torso
    ctx.fillStyle = "#141c2c";
    ctx.strokeStyle = "#04060b";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-48, -124); ctx.lineTo(48, -124); ctx.lineTo(44, 14); ctx.lineTo(-44, 14);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // V-neck kimono lapel folds & crimson inner shirt accent
    ctx.strokeStyle = "#324563";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-26, -122); ctx.lineTo(6, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -122); ctx.lineTo(-10, -10); ctx.stroke();

    // Ornate crimson obi sash with knot tail
    ctx.fillStyle = "#8a1120";
    ctx.strokeStyle = "#05070c";
    ctx.lineWidth = 3;
    ctx.fillRect(-46, -12, 92, 24);
    ctx.strokeRect(-46, -12, 92, 24);
    // Sash fluttering tail
    ctx.beginPath();
    ctx.moveTo(-20, 12);
    ctx.quadraticCurveTo(-28 + sway * 0.35, 52, -12 + sway * 0.55, 76);
    ctx.lineTo(4 + sway * 0.5, 72);
    ctx.lineTo(-6, 12);
    ctx.closePath(); ctx.fill();

    // Katana scabbard (saya) slung across left hip
    ctx.save();
    ctx.strokeStyle = "#161d2c";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-36, 4); ctx.lineTo(-136, -54); ctx.stroke();
    ctx.strokeStyle = "#c9a45c"; // Gold end-cap
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-130, -50); ctx.lineTo(-138, -55); ctx.stroke();
    ctx.restore();

    // Left arm (swings opposite to stride) + wrapped glove
    ctx.strokeStyle = "#0d121f";
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-50, -110);
    ctx.lineTo(-70 - stride * 12, -52);
    ctx.lineTo(-66 - stride * 24, 6);
    ctx.stroke();
    ctx.fillStyle = "#c7a495";
    ctx.beginPath(); ctx.arc(-66 - stride * 24, 12, 10, 0, Math.PI * 2); ctx.fill();

    // Right arm holding gleaming blood-drenched katana
    ctx.beginPath();
    ctx.moveTo(50, -110);
    ctx.lineTo(68 + stride * 10, -48);
    ctx.lineTo(62 + stride * 14, 0);
    ctx.stroke();
    // Wrapped handle + golden guard
    ctx.strokeStyle = "#6e101c";
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(42 + stride * 14, -18); ctx.lineTo(66 + stride * 14, 6); ctx.stroke();
    ctx.strokeStyle = "#d1af64";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(62 + stride * 14, -4); ctx.lineTo(74 + stride * 14, 12); ctx.stroke();
    // Razor curved blade
    ctx.strokeStyle = "#e6f0fc";
    ctx.lineWidth = 8.5;
    ctx.beginPath(); ctx.moveTo(68 + stride * 14, 4); ctx.lineTo(220 + stride * 20, 108); ctx.stroke();
    // Crimson blood along blade tip + falling drop
    ctx.strokeStyle = "#db1d30";
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(132 + stride * 16, 48); ctx.lineTo(220 + stride * 20, 108); ctx.stroke();
    const dropT = (t * 0.9) % 1;
    ctx.fillStyle = "#e01a2d";
    ctx.beginPath(); ctx.ellipse(216 + stride * 20, 114 + dropT * dropT * 62, 3.8, 6.5, 0, 0, Math.PI * 2); ctx.fill();

    // Neck & crisp shadowed anime head
    ctx.fillStyle = "#080b12";
    ctx.beginPath(); ctx.arc(0, -166, 36, 0, Math.PI * 2); ctx.fill();
    // Layered spiky hair clumps with steel-blue dawn rim light
    ctx.strokeStyle = "#486894";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-40, -158);
    ctx.lineTo(-56 + sway * 0.35, -198);
    ctx.lineTo(-28, -192);
    ctx.lineTo(-14 + sway * 0.25, -218);
    ctx.lineTo(8, -198);
    ctx.lineTo(30 + sway * 0.35, -214);
    ctx.lineTo(52 + sway * 0.45, -184);
    ctx.lineTo(40, -156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing crimson anime eyes on standing cliffhanger
    if (!isWalk) {
      ctx.save();
      ctx.shadowColor = "#ff2b44";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#ff3b52";
      ctx.beginPath(); ctx.ellipse(-12, -164, 6.2, 2.8, 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, -164, 6.2, 2.8, -0.14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------
  // ACT I (0–22s): Dark Morning Clouds -> Sprawling Town Below
  // ------------------------------------------------------------
  _renderAct1_CloudsToTown(ctx, t) {
    const p = smooth(t / 22);
    this._drawSky(ctx, "#040710", "#0e182d", "#2c4366");

    // Subtle cold dawn stars fading as we descend into clouds
    if (p < 0.65) {
      ctx.save();
      ctx.globalAlpha = (1 - p / 0.65) * 0.7;
      for (const s of this.stars) {
        ctx.fillStyle = `rgba(210, 228, 255, ${s.a})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Crepuscular dawn light shafts piercing through storm clouds
    const glowY = lerp(320, 620, p);
    const dawn = ctx.createRadialGradient(980, glowY, 40, 980, glowY, 760);
    dawn.addColorStop(0, "rgba(150, 192, 240, 0.36)");
    dawn.addColorStop(0.5, "rgba(70, 108, 160, 0.14)");
    dawn.addColorStop(1, "rgba(10, 16, 28, 0)");
    ctx.fillStyle = dawn;
    ctx.fillRect(0, 0, this.W, this.H);

    // Volumetric diagonal sunbeam rays
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const rx = 560 + i * 280;
      const g = ctx.createLinearGradient(rx, 0, rx - 180, 920);
      g.addColorStop(0, "rgba(165, 200, 245, 0.09)");
      g.addColorStop(1, "rgba(165, 200, 245, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(rx, 0); ctx.lineTo(rx + 120, 0); ctx.lineTo(rx - 140, 920); ctx.lineTo(rx - 280, 920);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Pale dawn moon glowing weakly above cloud canopy
    ctx.fillStyle = "rgba(220, 236, 255, 0.34)";
    ctx.beginPath();
    ctx.arc(1340, lerp(230, 410, p), 58, 0, Math.PI * 2);
    ctx.fill();

    // Sprawling town below rising smoothly as camera dives BELOW dark clouds
    const townReveal = smooth((t - 7.5) / 14.5);
    const townBaseY = lerp(1440, 880, townReveal);

    if (townReveal > 0.01) {
      // Multi-layered distant mountain ridges
      ctx.fillStyle = "#141f35";
      ctx.beginPath();
      ctx.moveTo(0, townBaseY);
      ctx.lineTo(240, townBaseY - 310); ctx.lineTo(540, townBaseY - 190);
      ctx.lineTo(880, townBaseY - 360); ctx.lineTo(1260, townBaseY - 230);
      ctx.lineTo(1620, townBaseY - 320); ctx.lineTo(1920, townBaseY - 170);
      ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = "#0e1628";
      ctx.beginPath();
      ctx.moveTo(0, townBaseY);
      ctx.lineTo(340, townBaseY - 230); ctx.lineTo(720, townBaseY - 150);
      ctx.lineTo(1060, townBaseY - 250); ctx.lineTo(1480, townBaseY - 180);
      ctx.lineTo(1920, townBaseY - 120);
      ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080);
      ctx.closePath(); ctx.fill();

      // Gleaming distant Royal White Capital towering over the small town
      this._drawDistantCastle(ctx, 960, townBaseY - 165, 1.0);

      for (const b of this.townRowFar) {
        this._drawAnimeHouse(ctx, b.x, townBaseY - b.h + 15, b.w, b.h, b.roof, "#111a2c", "#1c2a42", false);
      }
      for (const b of this.townRowMid) {
        this._drawAnimeHouse(ctx, b.x, townBaseY - b.h + 90, b.w, b.h, b.roof, "#0d1424", "#172238", b.lantern);
      }
      for (const b of this.townRowNear) {
        this._drawAnimeHouse(ctx, b.x, townBaseY - b.h + 165, b.w, b.h, b.roof, "#090e1a", "#121c30", true);
      }

      // Cool drifting valley mist
      const mist = ctx.createLinearGradient(0, townBaseY - 100, 0, this.H);
      mist.addColorStop(0, "rgba(115, 152, 200, 0)");
      mist.addColorStop(0.45, "rgba(105, 138, 182, 0.24)");
      mist.addColorStop(1, "rgba(8, 12, 22, 0.94)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, townBaseY - 100, this.W, this.H - (townBaseY - 100));
    }

    // Parallax storm clouds parting around camera as it descends
    for (const c of this.clouds) {
      const layerFactor = c.layer === 0 ? 1.5 : c.layer === 1 ? 1.08 : 0.72;
      const cx = ((c.x + t * c.speed) % 2500) - 300;
      const cy = c.y - p * 1160 * layerFactor + c.layer * 65;
      const col = c.layer === 2 ? "rgba(11, 17, 30, 0.96)" : c.layer === 1 ? "rgba(21, 32, 52, 0.89)" : "rgba(38, 56, 86, 0.76)";
      const hi = c.layer === 0 ? "rgba(155, 192, 238, 0.20)" : "rgba(110, 145, 192, 0.08)";
      if (cy > -420 && cy < 1420) {
        this._drawCloudPuff(ctx, cx, cy, c.r, col, hi);
      }
    }

    if (t > 8) this._drawCrows(ctx, t, clamp((t - 8) / 3) * 0.88, 185 - townReveal * 85);
    this._drawCoolAir(ctx, t, 1.15);
    this._drawLightRain(ctx, t, 0.52);

    // Opening anime title card
    if (t > 1.4 && t < 8.2) {
      const a = Math.min(clamp((t - 1.4) / 1.1), clamp((8.2 - t) / 1.2));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(217, 38, 56, 0.65)";
      ctx.shadowBlur = 24;
      ctx.fillStyle = "#e02438";
      ctx.font = "700 44px 'Segoe UI', sans-serif";
      ctx.fillText("暗 い 朝", this.W / 2, 410);
      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 30;
      ctx.fillStyle = "#f2f7ff";
      ctx.font = "800 100px 'Segoe UI', sans-serif";
      ctx.fillText("DARK MORNING", this.W / 2, 515);
      ctx.restore();
    }
  }

  _drawDistantCastle(ctx, cx, baseY, scale = 1) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);
    ctx.strokeStyle = "#162134";
    ctx.lineWidth = 3;
    // Main white keep + tiered wings
    ctx.fillStyle = "#8da4c2";
    ctx.fillRect(-130, -145, 260, 175); ctx.strokeRect(-130, -145, 260, 175);
    ctx.fillStyle = "#adc2dc";
    ctx.fillRect(-220, -95, 90, 125); ctx.strokeRect(-220, -95, 90, 125);
    ctx.fillRect(130, -95, 90, 125); ctx.strokeRect(130, -95, 90, 125);
    ctx.fillStyle = "#b8cbe3";
    ctx.fillRect(-68, -225, 136, 84); ctx.strokeRect(-68, -225, 136, 84);
    // Spire roofs
    ctx.fillStyle = "#6c84a6";
    ctx.beginPath(); ctx.moveTo(-150, -145); ctx.lineTo(0, -185); ctx.lineTo(150, -145); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-88, -225); ctx.lineTo(0, -305); ctx.lineTo(88, -225); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-240, -95); ctx.lineTo(-175, -185); ctx.lineTo(-110, -95); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(110, -95); ctx.lineTo(175, -185); ctx.lineTo(240, -95); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Lit tall royal windows
    ctx.fillStyle = "#e3efff";
    ctx.fillRect(-24, -198, 48, 44);
    ctx.fillRect(-34, -108, 68, 72);
    ctx.restore();
  }

  _drawAnimeHouse(ctx, x, y, w, h, roofType, bodyCol, roofCol, showLantern) {
    ctx.save();
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = "#04060c";
    ctx.lineWidth = 3;
    ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);

    // Timber cross-beams
    ctx.strokeStyle = "rgba(38, 52, 76, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + h * 0.45); ctx.lineTo(x + w, y + h * 0.45); ctx.stroke();

    // Tiled roof with curved pagoda eaves
    ctx.fillStyle = roofCol;
    ctx.strokeStyle = "#04060c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (roofType === "pagoda") {
      ctx.moveTo(x - 28, y + 8);
      ctx.quadraticCurveTo(x + w / 2, y - 40, x + w + 28, y + 8);
      ctx.lineTo(x + w * 0.78, y - 36);
      ctx.lineTo(x + w * 0.22, y - 36);
    } else {
      ctx.moveTo(x - 18, y + 5);
      ctx.lineTo(x + w / 2, y - 50);
      ctx.lineTo(x + w + 18, y + 5);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Dark abandoned slatted windows
    ctx.fillStyle = "#060911";
    ctx.fillRect(x + w * 0.2, y + h * 0.28, w * 0.22, h * 0.24);
    ctx.fillRect(x + w * 0.58, y + h * 0.28, w * 0.22, h * 0.24);

    if (showLantern) {
      ctx.fillStyle = "#3b281c";
      ctx.beginPath(); ctx.arc(x + w * 0.14, y + 34, 6.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------
  // ACT II (22–42s): Empty Blood-Stained Town (Dutch Tilt!)
  // ------------------------------------------------------------
  _renderAct2_BloodStainedTown(ctx, lt) {
    const pan = smooth(lt / 20);
    ctx.save();
    ctx.translate(this.W / 2, this.H / 2);
    ctx.rotate(Math.sin(lt * 0.35) * 0.024 + 0.032);
    ctx.scale(1.10, 1.10);
    ctx.translate(-this.W / 2, -this.H / 2);

    this._drawSky(ctx, "#04070e", "#10192c", "#2b3d57");
    const vx = 960 - pan * 68;
    const vy = 485;

    // Wet cobblestone road with cold dawn reflection
    const gCol = ctx.createLinearGradient(0, vy, 0, this.H);
    gCol.addColorStop(0, "#1c283d");
    gCol.addColorStop(0.5, "#111826");
    gCol.addColorStop(1, "#070a12");
    ctx.fillStyle = gCol;
    ctx.fillRect(0, vy, this.W, this.H - vy);

    // Perspective stone paving lines & horizontal cross-joints
    ctx.strokeStyle = "rgba(6, 9, 16, 0.72)";
    ctx.lineWidth = 2.4;
    for (let i = -9; i <= 9; i++) {
      ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx + i * 265, this.H); ctx.stroke();
    }
    for (let r = 0; r < 8; r++) {
      const ry = vy + Math.pow(r / 7, 1.65) * (this.H - vy);
      ctx.strokeStyle = "rgba(110, 138, 178, 0.14)";
      ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(this.W, ry); ctx.stroke();
    }

    // Left detailed plaster & timber town walls
    ctx.fillStyle = "#202b3e";
    ctx.strokeStyle = "#05070e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 90); ctx.lineTo(vx - 195, vy - 135); ctx.lineTo(vx - 195, vy + 95); ctx.lineTo(0, 980);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Right detailed plaster & timber town walls
    ctx.fillStyle = "#1b2436";
    ctx.beginPath();
    ctx.moveTo(this.W, 85); ctx.lineTo(vx + 195, vy - 135); ctx.lineTo(vx + 195, vy + 95); ctx.lineTo(this.W, 990);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Vertical dark wooden support beams along walls
    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 8;
    for (let k = 1; k <= 4; k++) {
      const f = k / 5;
      const lx = lerp(0, vx - 195, f);
      const rx = lerp(this.W, vx + 195, f);
      ctx.beginPath(); ctx.moveTo(lx, lerp(90, vy - 135, f)); ctx.lineTo(lx, lerp(980, vy + 95, f)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx, lerp(85, vy - 135, f)); ctx.lineTo(rx, lerp(990, vy + 95, f)); ctx.stroke();
    }

    // Curved overhanging dark tiled roofs
    ctx.fillStyle = "#0d1322";
    ctx.strokeStyle = "#04060b";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(vx - 155, vy - 155); ctx.lineTo(vx - 218, vy - 118); ctx.lineTo(0, 215); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(this.W, 45); ctx.lineTo(vx + 155, vy - 155); ctx.lineTo(vx + 218, vy - 118); ctx.lineTo(this.W, 210); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Ajar wooden doorways + hanging torn lantern swaying in cool air
    ctx.fillStyle = "#070a12";
    ctx.beginPath(); ctx.moveTo(210, 415); ctx.lineTo(395, 448); ctx.lineTo(395, 760); ctx.lineTo(210, 845); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1515, 438); ctx.lineTo(1720, 398); ctx.lineTo(1720, 855); ctx.lineTo(1515, 760); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Torn noren cloth fluttering at left doorway
    const flutter = Math.sin(lt * 4.5) * 14;
    ctx.fillStyle = "#26334a";
    ctx.beginPath();
    ctx.moveTo(222, 420); ctx.lineTo(382, 448); ctx.lineTo(382 + flutter, 530); ctx.lineTo(322 + flutter, 512);
    ctx.lineTo(286 + flutter * 0.7, 526); ctx.lineTo(222 + flutter * 0.5, 504);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Graphic blood splatters, smears & handprint appearing on walls/houses
    const splatReveal = smooth(lt / 5.5);
    this._drawBloodSplatter(ctx, 165, 375, 62, 6, 0.12, splatReveal);
    this._drawBloodSplatter(ctx, 355, 520, 42, 5, 0.31, splatReveal);
    this._drawBloodSplatter(ctx, 560, 450, 32, 4, 0.44, splatReveal);
    this._drawBloodSplatter(ctx, 118, 635, 50, 5, 0.59, splatReveal);
    this._drawBloodHandprint(ctx, 290, 625, 1.25, splatReveal * 0.9);
    this._drawBloodSplatter(ctx, 1690, 350, 68, 7, 0.22, splatReveal);
    this._drawBloodSplatter(ctx, 1485, 510, 46, 5, 0.67, splatReveal);
    this._drawBloodSplatter(ctx, 1295, 445, 30, 4, 0.81, splatReveal);
    this._drawBloodHandprint(ctx, 1595, 585, 1.18, splatReveal * 0.88);

    // Reflective crimson puddles on cobblestones
    ctx.fillStyle = `rgba(128, 8, 20, ${0.78 * splatReveal})`;
    ctx.beginPath(); ctx.ellipse(740, 800, 145, 26, -0.07, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1180, 875, 175, 30, 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(945, 720, 105, 18, 0, 0, Math.PI * 2); ctx.fill();

    // Articulated Villain striding straight down the empty street right from 1.8s
    if (lt > 1.8) {
      const walkP = clamp((lt - 1.8) / 18.2);
      const mScale = lerp(0.30, 0.86, walkP);
      const my = lerp(vy + 68, vy + 235, walkP);
      this._drawDetailedVillain(ctx, vx, my, mScale, "walk", lt);
    }

    const fog = ctx.createLinearGradient(0, 440, 0, 920);
    fog.addColorStop(0, "rgba(105, 132, 168, 0)");
    fog.addColorStop(0.55, "rgba(105, 132, 168, 0.18)");
    fog.addColorStop(1, "rgba(8, 12, 22, 0.45)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, 440, this.W, 480);

    this._drawCoolAir(ctx, lt, 0.95);
    this._drawLightRain(ctx, lt, 0.78);
    this._drawCrows(ctx, lt, 0.75, -18);
    ctx.restore();
  }

  // ------------------------------------------------------------
  // ACT III (42–66s): Katana Close-Up -> Eyes Reveal -> Face Reveal
  // ------------------------------------------------------------
  _renderAct3_KatanaEyesFace(ctx, lt) {
    if (lt < 11.8) this._renderShot_KatanaCloseUp(ctx, lt);
    else if (lt < 17.8) this._renderShot_EyesReveal(ctx, lt - 11.8);
    else this._renderShot_FaceReveal(ctx, lt - 17.8);
  }

  _renderShot_KatanaCloseUp(ctx, lt) {
    this._drawSky(ctx, "#04060b", "#0d1524", "#1b2840");
    const slide = Math.sin(lt * 2.1) * 16;

    // Wet cobblestone road scrolling underneath blade
    ctx.fillStyle = "#0e1422";
    ctx.fillRect(0, 620, this.W, 460);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(32,44,68,0.52)" : "rgba(10,14,22,0.65)";
      const sx = ((i * 250 - lt * 145) % 2200 + 2200) % 2200 - 160;
      ctx.beginPath(); ctx.roundRect(sx, 670 + (i % 3) * 68, 210, 46, 8); ctx.fill();
    }

    ctx.save();
    ctx.translate(960, 515 + slide);
    ctx.rotate(-0.20);

    // Handle (tsuka) with crisp diamond cord wrap (tsuka-ito)
    ctx.fillStyle = "#0c0f18";
    ctx.strokeStyle = "#04060a";
    ctx.lineWidth = 4;
    ctx.fillRect(-780, -28, 270, 56); ctx.strokeRect(-780, -28, 270, 56);
    ctx.fillStyle = "#8a1220";
    for (let i = 0; i < 7; i++) {
      const dx = -756 + i * 36;
      ctx.beginPath();
      ctx.moveTo(dx, 0); ctx.lineTo(dx + 14, -18); ctx.lineTo(dx + 28, 0); ctx.lineTo(dx + 14, 18);
      ctx.closePath(); ctx.fill();
    }

    // Gloved anime hand & fingers gripping hilt tightly
    ctx.fillStyle = "#c9a596";
    ctx.strokeStyle = "#05070c";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-650, -40, 108, 80, 18); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = "#5c3f36";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-638 + i * 24, -36); ctx.lineTo(-638 + i * 24, 36); ctx.stroke();
    }
    ctx.fillStyle = "#090c14";
    ctx.fillRect(-860, -64, 218, 128);

    // Ornate circular gold-trimmed tsuba guard
    ctx.fillStyle = "#262b36";
    ctx.strokeStyle = "#c9a458";
    ctx.lineWidth = 5;
    ctx.fillRect(-515, -78, 26, 156); ctx.strokeRect(-515, -78, 26, 156);

    // Gleaming curved steel blade with wavy hamon temper line
    const bladeGrad = ctx.createLinearGradient(0, -30, 0, 30);
    bladeGrad.addColorStop(0, "#415068");
    bladeGrad.addColorStop(0.42, "#dce8f8");
    bladeGrad.addColorStop(0.72, "#ffffff");
    bladeGrad.addColorStop(1, "#697d99");
    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = "#05070c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-489, -24);
    ctx.quadraticCurveTo(90, -38, 660, -7);
    ctx.lineTo(745, 7);
    ctx.quadraticCurveTo(90, 28, -489, 24);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Wavy hamon line along the steel
    ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = -470; x < 700; x += 28) {
      const y = 8 + Math.sin(x * 0.09) * 4;
      if (x === -470) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Moving bright metallic specular glint
    const glintX = lerp(-480, 720, (lt * 0.45) % 1);
    ctx.save();
    ctx.clip();
    const gl = ctx.createLinearGradient(glintX - 85, -45, glintX + 85, 45);
    gl.addColorStop(0, "rgba(255,255,255,0)");
    gl.addColorStop(0.5, "rgba(255,255,255,0.9)");
    gl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(glintX - 95, -60, 190, 120);
    ctx.restore();

    // Heavy wet crimson BLOOD clinging & dripping off the razor edge
    ctx.fillStyle = "rgba(155, 8, 22, 0.94)";
    ctx.beginPath();
    ctx.moveTo(-250, 4);
    ctx.quadraticCurveTo(-80, -10, 130, 3);
    ctx.quadraticCurveTo(380, -16, 738, 4);
    ctx.lineTo(718, 20);
    ctx.quadraticCurveTo(340, 30, 100, 22);
    ctx.quadraticCurveTo(-110, 30, -250, 18);
    ctx.closePath(); ctx.fill();

    // Wet specular streak on the blood
    ctx.strokeStyle = "rgba(255, 135, 150, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-120, 10); ctx.quadraticCurveTo(220, 16, 620, 12); ctx.stroke();

    // Animated falling blood drops
    for (let i = 0; i < 5; i++) {
      const bx = -90 + i * 185;
      const cycle = (lt * 1.05 + i * 0.31) % 1;
      const dropY = 20 + Math.pow(cycle, 2) * 350;
      ctx.fillStyle = "rgba(182, 12, 26, 0.96)";
      ctx.beginPath(); ctx.moveTo(bx - 6, 18); ctx.quadraticCurveTo(bx, 38, bx + 6, 18); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx, dropY, 7.5, 14, 0.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    this._drawCoolAir(ctx, lt, 0.78);
    this._drawLightRain(ctx, lt, 0.62);
  }

  _renderShot_EyesReveal(ctx, lt) {
    ctx.fillStyle = "#05070e";
    ctx.fillRect(0, 0, this.W, this.H);

    const aura = ctx.createRadialGradient(960, 540, 80, 960, 540, 920);
    aura.addColorStop(0, "rgba(205, 22, 38, 0.30)");
    aura.addColorStop(1, "rgba(4, 6, 12, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, this.W, this.H);

    this._drawSpeedLines(ctx, 960, 540, 76, 0.44, 270, "rgba(225, 42, 62,");

    const open = smooth(clamp(lt / 0.8));
    ctx.save();
    ctx.fillStyle = "#d5b4a4";
    ctx.fillRect(0, 332, this.W, 416);

    // Dramatic brow shadow gradient
    const bg = ctx.createLinearGradient(0, 332, 0, 505);
    bg.addColorStop(0, "rgba(6, 9, 18, 0.92)");
    bg.addColorStop(1, "rgba(14, 18, 32, 0.22)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 332, this.W, 180);

    // Expressive detailed crimson anime eyes
    [{ cx: 675, dir: 1 }, { cx: 1245, dir: -1 }].forEach(e => {
      ctx.save();
      ctx.translate(e.cx, 548);
      // Heavy fierce eyebrow
      ctx.fillStyle = "#06080f";
      ctx.beginPath();
      ctx.moveTo(-148 * e.dir, -78);
      ctx.lineTo(140 * e.dir, -22);
      ctx.lineTo(132 * e.dir, -2);
      ctx.lineTo(-154 * e.dir, -48);
      ctx.closePath(); ctx.fill();

      // Sclera & bold upper anime lash line
      ctx.fillStyle = "#f4f7fc";
      ctx.strokeStyle = "#04060b";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-126, 0);
      ctx.quadraticCurveTo(0, -58 * open, 126, 12 * e.dir * 0.4);
      ctx.quadraticCurveTo(0, 56 * open, -126, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Detailed glowing crimson iris with radial striations
      const irisR = 40 * open;
      const ir = ctx.createRadialGradient(0, 0, 5, 0, 0, irisR);
      ir.addColorStop(0, "#ff5c6c");
      ir.addColorStop(0.5, "#c01228");
      ir.addColorStop(1, "#2f040b");
      ctx.fillStyle = ir;
      ctx.beginPath(); ctx.arc(0, 2, irisR, 0, Math.PI * 2); ctx.fill();

      // Radial iris lines
      ctx.strokeStyle = "rgba(255, 160, 170, 0.35)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14 * open, Math.sin(a) * 14 * open + 2);
        ctx.lineTo(Math.cos(a) * irisR * 0.9, Math.sin(a) * irisR * 0.9 + 2);
        ctx.stroke();
      }

      // Pinpoint intense pupil
      ctx.fillStyle = "#040509";
      ctx.beginPath(); ctx.arc(0, 2, 12 * open, 0, Math.PI * 2); ctx.fill();
      // Dual specular eye highlights
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(-13, -12 * open, 10, 5.5, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(13, 14 * open, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Wind-blown foreground hair strands
    ctx.fillStyle = "#06080f";
    const sway = Math.sin(lt * 5.4) * 16;
    for (let i = 0; i < 7; i++) {
      const hx = 210 + i * 245;
      ctx.beginPath();
      ctx.moveTo(hx - 42, 310);
      ctx.quadraticCurveTo(hx + sway, 465, hx - 24 + sway * 1.4, 635 + (i % 2) * 45);
      ctx.lineTo(hx + 34 + sway, 465);
      ctx.lineTo(hx + 76, 310);
      ctx.closePath(); ctx.fill();
    }

    if (lt < 0.25) {
      ctx.fillStyle = `rgba(255, 225, 230, ${(1 - lt / 0.25) * 0.7})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
    ctx.restore();
  }

  _renderShot_FaceReveal(ctx, lt) {
    this._drawSky(ctx, "#04070e", "#101a2e", "#20314b");
    const zoom = lerp(1.14, 1.0, smooth(lt / 6));

    ctx.save();
    ctx.translate(960, 560);
    ctx.scale(zoom, zoom);

    // Cold steel-blue dawn rim glow halo
    const rim = ctx.createRadialGradient(0, -100, 90, 0, -40, 560);
    rim.addColorStop(0, "rgba(145, 185, 235, 0.26)");
    rim.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(0, -60, 560, 0, Math.PI * 2); ctx.fill();

    // High-collared dark cloak & layered shoulder armor folds
    ctx.fillStyle = "#080b13";
    ctx.strokeStyle = "#3a5275";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-460, 530); ctx.lineTo(-290, 88); ctx.lineTo(-108, -28); ctx.lineTo(0, 26);
    ctx.lineTo(108, -28); ctx.lineTo(290, 88); ctx.lineTo(460, 530);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Neck with sharp shadow cast under jaw
    ctx.fillStyle = "#a88576";
    ctx.fillRect(-60, 8, 120, 140);
    ctx.fillStyle = "rgba(14, 18, 30, 0.45)";
    ctx.beginPath(); ctx.moveTo(-60, 8); ctx.lineTo(60, 8); ctx.lineTo(0, 86); ctx.closePath(); ctx.fill();

    // Sculpted anime face contour & ears
    ctx.fillStyle = "#d1b0a1";
    ctx.strokeStyle = "#05070c";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(-144, -68, 22, 40, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(144, -68, 22, 40, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-144, -230); ctx.lineTo(144, -230); ctx.lineTo(132, -18);
    ctx.lineTo(72, 60); ctx.lineTo(0, 98); ctx.lineTo(-72, 60); ctx.lineTo(-132, -18);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Bold cel-shaded shadow plane across left half of face
    ctx.fillStyle = "rgba(12, 17, 30, 0.46)";
    ctx.beginPath();
    ctx.moveTo(-144, -230); ctx.lineTo(12, -230); ctx.lineTo(-12, 98);
    ctx.lineTo(-72, 60); ctx.lineTo(-132, -18);
    ctx.closePath(); ctx.fill();

    // Fresh blood smear & tiny scar across cheek
    ctx.fillStyle = "rgba(158, 10, 22, 0.9)";
    ctx.beginPath(); ctx.ellipse(76, -16, 26, 7.5, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(98, -4, 6.5, 0, Math.PI * 2); ctx.fill();

    // Piercing furious eyes
    [-58, 58].forEach((ex, i) => {
      const dir = i === 0 ? 1 : -1;
      ctx.fillStyle = "#f4f7fc";
      ctx.beginPath();
      ctx.moveTo(ex - 40, -86); ctx.quadraticCurveTo(ex, -106, ex + 40, -84);
      ctx.quadraticCurveTo(ex, -68, ex - 40, -86); ctx.fill();
      ctx.fillStyle = "#cf192d";
      ctx.beginPath(); ctx.arc(ex, -84, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#04060a";
      ctx.beginPath(); ctx.arc(ex, -84, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(ex - 4, -88, 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#05070c";
      ctx.lineWidth = 7.5;
      ctx.beginPath(); ctx.moveTo(ex - 46 * dir, -120); ctx.lineTo(ex + 42 * dir, -98); ctx.stroke();
    });

    // Nose bridge shadow & grim scowl
    ctx.strokeStyle = "#5a4138";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(-7, -22); ctx.lineTo(9, -15); ctx.stroke();
    ctx.strokeStyle = "#2b1616";
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(-38, 28); ctx.quadraticCurveTo(0, 12, 38, 28); ctx.stroke();

    // Layered windswept dark anime hair with crisp blue-steel rim edge
    const wind = Math.sin(lt * 4.5) * 20;
    ctx.fillStyle = "#06080f";
    ctx.strokeStyle = "#3f5a80";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-166, -156);
    ctx.lineTo(-235 + wind * 0.65, -248); ctx.lineTo(-144, -316);
    ctx.lineTo(-68 + wind * 0.4, -372); ctx.lineTo(36, -346);
    ctx.lineTo(140 + wind * 0.55, -368); ctx.lineTo(232 + wind * 0.85, -246);
    ctx.lineTo(166, -152); ctx.lineTo(118, -200); ctx.lineTo(34, -138);
    ctx.lineTo(-42, -190); ctx.lineTo(-114, -136);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    this._drawCoolAir(ctx, lt, 1.0);
    this._drawLightRain(ctx, lt, 0.58);
  }

  // ------------------------------------------------------------
  // ACT IV (66–84s): Grand Royal White Court (Town Capital)
  // ------------------------------------------------------------
  _renderAct4_RoyalWhiteCourt(ctx, lt) {
    const push = smooth(lt / 18);
    this._drawSky(ctx, "#060b16", "#16233a", "#344b6e");

    const cx = 960;
    const baseY = 670;

    // Polished white marble courtyard floor with cool dawn reflections
    const floorGrad = ctx.createLinearGradient(0, baseY, 0, this.H);
    floorGrad.addColorStop(0, "#d7e0ee");
    floorGrad.addColorStop(0.55, "#b3c2d8");
    floorGrad.addColorStop(1, "#6d7f9c");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, baseY, this.W, this.H - baseY);

    // Grand marble floor perspective tile lines
    ctx.strokeStyle = "rgba(35, 50, 78, 0.28)";
    ctx.lineWidth = 2.2;
    for (let i = -9; i <= 9; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * 68, baseY); ctx.lineTo(cx + i * 255, this.H); ctx.stroke();
    }

    // Sweeping royal crimson carpet runner up to the doors
    ctx.fillStyle = "#7a1422";
    ctx.beginPath();
    ctx.moveTo(cx - 108, baseY); ctx.lineTo(cx + 108, baseY);
    ctx.lineTo(cx + 225, this.H); ctx.lineTo(cx - 225, this.H);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#d9b75b";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Grand white marble staircase with carved side balustrades
    for (let s = 0; s < 6; s++) {
      const sw = 800 - s * 46;
      const sy = baseY - s * 22;
      ctx.fillStyle = s % 2 === 0 ? "#eef3fa" : "#d1dceb";
      ctx.strokeStyle = "#485a75";
      ctx.lineWidth = 2;
      ctx.fillRect(cx - sw / 2, sy - 22, sw, 22);
      ctx.strokeRect(cx - sw / 2, sy - 22, sw, 22);
    }

    // Main gleaming white royal palace facade
    ctx.fillStyle = "#e8effa";
    ctx.strokeStyle = "#24334a";
    ctx.lineWidth = 4;
    ctx.fillRect(390, 175, 1140, 365); ctx.strokeRect(390, 175, 1140, 365);

    // Ornate triangular pediment with royal gold emblem
    ctx.fillStyle = "#d0dceb";
    ctx.beginPath(); ctx.moveTo(320, 180); ctx.lineTo(cx, 72); ctx.lineTo(1600, 180); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d4b460";
    ctx.beginPath(); ctx.arc(cx, 138, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Fluted classical white columns
    [450, 600, 755, 1165, 1320, 1470].forEach(x => {
      const cg = ctx.createLinearGradient(x - 28, 0, x + 28, 0);
      cg.addColorStop(0, "#9eb0c8");
      cg.addColorStop(0.42, "#f8fbff");
      cg.addColorStop(1, "#8ea1bc");
      ctx.fillStyle = cg;
      ctx.fillRect(x - 28, 180, 56, 360); ctx.strokeRect(x - 28, 180, 56, 360);
      // Fluting lines
      ctx.strokeStyle = "rgba(80, 98, 128, 0.28)";
      ctx.lineWidth = 2;
      [-12, 0, 12].forEach(dx => {
        ctx.beginPath(); ctx.moveTo(x + dx, 204); ctx.lineTo(x + dx, 520); ctx.stroke();
      });
      ctx.strokeStyle = "#24334a";
      ctx.lineWidth = 3.5;
      ctx.fillStyle = "#e0e8f5";
      ctx.fillRect(x - 38, 180, 76, 22); ctx.strokeRect(x - 38, 180, 76, 22);
    });

    // Grand recessed arched entrance doors
    ctx.fillStyle = "#141d2e";
    ctx.beginPath();
    ctx.moveTo(cx - 118, 540); ctx.lineTo(cx - 118, 325);
    ctx.arc(cx, 325, 118, Math.PI, 0, false); ctx.lineTo(cx + 118, 540);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Fluttering royal blue & gold banners
    const flutter = Math.sin(lt * 3.8) * 18;
    [525, 1395].forEach(bx => {
      ctx.fillStyle = "#1b3a6e";
      ctx.beginPath();
      ctx.moveTo(bx - 26, 206); ctx.lineTo(bx + 26, 206);
      ctx.lineTo(bx + 26 + flutter, 398); ctx.lineTo(bx + flutter * 0.8, 362);
      ctx.lineTo(bx - 26 + flutter, 398);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#d9b75b"; ctx.lineWidth = 3.5; ctx.stroke();
    });

    // Fresh crimson blood trail droplets contrasting starkly on white marble
    const numDrops = Math.floor(lerp(2, 11, push));
    for (let i = 0; i < numDrops; i++) {
      const dy = 1020 - i * 36;
      const dx = cx + Math.sin(i * 1.4) * 14;
      ctx.fillStyle = "rgba(175, 10, 24, 0.9)";
      ctx.beginPath(); ctx.ellipse(dx, dy, 13 + (i % 3) * 4, 5, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Looming detailed Villain walking up toward the palace
    const vy = lerp(915, 650, push);
    const vScale = lerp(1.25, 0.58, push);
    this._drawDetailedVillain(ctx, cx, vy, vScale, "walk", lt);
    this._drawCoolAir(ctx, lt, 0.92);
  }

  // ------------------------------------------------------------
  // ACT V (84–100s): Servant Spots Villain -> Panic Sprint!
  // ------------------------------------------------------------
  _renderAct5_ServantWitness(ctx, lt) {
    if (lt < 4.0) {
      // Shock close-up with thriller Dutch tilt
      ctx.save();
      ctx.translate(this.W / 2, this.H / 2);
      ctx.rotate(lt > 1.2 ? -0.068 : -0.02);
      ctx.scale(1.13, 1.13);
      ctx.translate(-this.W / 2, -this.H / 2);

      ctx.fillStyle = "#d4dfee";
      ctx.fillRect(0, 0, this.W, this.H);
      this._drawSpeedLines(ctx, 960, 500, 78, lt > 1.2 ? 0.55 : 0.14, 175, "rgba(18, 28, 48,");

      // Fluted white marble pillar beside servant
      ctx.fillStyle = "#b8c7dc";
      ctx.strokeStyle = "#485a75";
      ctx.lineWidth = 4;
      ctx.fillRect(110, 0, 270, this.H); ctx.strokeRect(110, 0, 270, this.H);

      const tremble = lt > 1.2 ? Math.sin(lt * 74) * 6 : 0;
      ctx.save();
      ctx.translate(960 + tremble, 575);

      // Layered indigo servant robe with crisp white collar & sash
      ctx.fillStyle = "#2b4772";
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-240, 450); ctx.lineTo(-150, 118); ctx.lineTo(150, 118); ctx.lineTo(240, 450);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#eef4fc";
      ctx.beginPath(); ctx.moveTo(-58, 118); ctx.lineTo(0, 210); ctx.lineTo(58, 118); ctx.closePath(); ctx.fill(); ctx.stroke();

      // Detailed trembling head & hair
      ctx.fillStyle = "#e6c6b5";
      ctx.beginPath(); ctx.ellipse(0, -40, 112, 136, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1e2536";
      ctx.beginPath();
      ctx.arc(0, -84, 116, Math.PI, 0, false);
      ctx.lineTo(122, -28); ctx.lineTo(72, -72); ctx.lineTo(4, -52); ctx.lineTo(-78, -78); ctx.lineTo(-122, -28);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Wide horrified eyes with shrunk pupils & sweat beads
      [-44, 44].forEach(ex => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.ellipse(ex, -42, 30, lt > 1.2 ? 35 : 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0a0d16";
        ctx.beginPath(); ctx.arc(ex, -42, lt > 1.2 ? 5.5 : 10, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = "#4f1820";
      ctx.beginPath(); ctx.ellipse(0, 42, 24, lt > 1.2 ? 36 : 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (lt > 1.2) {
        ctx.fillStyle = "#8cd0ff";
        ctx.beginPath();
        ctx.moveTo(90, -124); ctx.quadraticCurveTo(112, -88, 90, -70); ctx.quadraticCurveTo(68, -88, 90, -124);
        ctx.fill();
      }
      ctx.restore();

      // Falling porcelain tea cup + splashing water
      if (lt > 1.8) {
        const dropY = 650 + Math.pow((lt - 1.8) * 1.45, 2) * 300;
        ctx.fillStyle = "#f4f8ff";
        ctx.strokeStyle = "#3a4961";
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.roundRect(1230, dropY, 48, 38, 10); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else {
      // Dynamic anime corridor sprint with diagonal dawn light beams
      const runT = lt - 4.0;
      const scroll = (runT * 450) % 450;

      ctx.fillStyle = "#b8c7dc";
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.fillStyle = "#8294b0";
      ctx.fillRect(0, 725, this.W, 355);

      for (let i = -1; i < 6; i++) {
        const px = i * 450 - scroll;
        ctx.fillStyle = "#f2f7ff";
        ctx.strokeStyle = "#4e6280";
        ctx.lineWidth = 4;
        ctx.fillRect(px, 56, 128, 690); ctx.strokeRect(px, 56, 128, 690);
        // Dark arched window opening + cool morning light beam
        ctx.fillStyle = "#162238";
        ctx.fillRect(px + 180, 175, 200, 485);
        ctx.fillStyle = "rgba(210, 232, 255, 0.14)";
        ctx.beginPath();
        ctx.moveTo(px + 180, 175); ctx.lineTo(px + 380, 175); ctx.lineTo(px + 540, 1020); ctx.lineTo(px + 260, 1020);
        ctx.closePath(); ctx.fill();
      }

      // Panic horizontal speedlines
      ctx.strokeStyle = "rgba(255,255,255,0.48)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 18; i++) {
        const lx = ((i * 190 - runT * 1200) % 2100 + 2100) % 2100 - 150;
        const ly = 105 + (i * 55) % 830;
        ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 195, ly); ctx.stroke();
      }

      // High-energy articulated anime sprint cycle
      const phase = runT * 18.5;
      const stride = Math.sin(phase);
      const airLift = Math.max(0, Math.sin(phase * 2)) * 30;
      const dustCycle = (runT * 4.8) % 1;

      ctx.fillStyle = `rgba(225, 236, 252, ${(1 - dustCycle) * 0.6})`;
      ctx.beginPath(); ctx.arc(820 - dustCycle * 96, 820, 18 + dustCycle * 38, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(755 - dustCycle * 140, 830, 14 + dustCycle * 28, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(920, 622 - airLift);
      ctx.rotate(0.30);

      // Trailing scarf
      ctx.fillStyle = "#e0c489";
      ctx.strokeStyle = "#3a2e18";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-18, -100);
      ctx.quadraticCurveTo(-115, -112 + Math.sin(phase) * 22, -205, -76 + Math.cos(phase) * 30);
      ctx.lineTo(-188, -48 + Math.cos(phase) * 26);
      ctx.quadraticCurveTo(-96, -84, -14, -76);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Back & front bent legs
      ctx.lineCap = "round";
      ctx.strokeStyle = "#162134";
      ctx.lineWidth = 29;
      const k1x = -stride * 62, k1y = 104 - Math.max(0, -stride) * 24;
      ctx.beginPath(); ctx.moveTo(-8, 42); ctx.lineTo(k1x, k1y); ctx.lineTo(k1x - stride * 56, 182 - Math.max(0, stride) * 34); ctx.stroke();
      const k2x = stride * 62, k2y = 104 - Math.max(0, stride) * 24;
      ctx.beginPath(); ctx.moveTo(8, 42); ctx.lineTo(k2x, k2y); ctx.lineTo(k2x + stride * 56, 182 - Math.max(0, -stride) * 34); ctx.stroke();

      // Back pumping arm
      ctx.strokeStyle = "#1d3252";
      ctx.lineWidth = 21;
      ctx.beginPath(); ctx.moveTo(-16, -78); ctx.lineTo(-16 + stride * 56, -22); ctx.lineTo(-10 + stride * 96, -48); ctx.stroke();

      // Detailed torso tunic & obi belt
      ctx.fillStyle = "#2b4772";
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-56, -112); ctx.lineTo(54, -112); ctx.lineTo(76, 74); ctx.lineTo(-76, 74); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#c8ab72";
      ctx.fillRect(-66, 12, 134, 18);

      // Front pumping arm
      ctx.strokeStyle = "#3a5e94";
      ctx.lineWidth = 22;
      ctx.beginPath(); ctx.moveTo(16, -78); ctx.lineTo(16 - stride * 62, -18); ctx.lineTo(28 - stride * 100, -56); ctx.stroke();

      // Head + terrified sweat drops
      ctx.fillStyle = "#e6c6b5";
      ctx.beginPath(); ctx.arc(10, -160, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1e2536";
      ctx.beginPath(); ctx.arc(10, -170, 46, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#8cd0ff";
      ctx.beginPath(); ctx.arc(-48, -172, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-78, -150, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // ------------------------------------------------------------
  // ACT VI (100–120s): Warning the Chief & Final Cliffhanger
  // ------------------------------------------------------------
  _renderAct6_ChiefWarning(ctx, lt) {
    if (lt < 14.2) {
      // Grand vaulted royal throne hall
      ctx.fillStyle = "#121b2e";
      ctx.fillRect(0, 0, this.W, this.H);

      // Tall arched stained-glass windows casting dawn rays
      for (let i = 0; i < 3; i++) {
        const wx = 290 + i * 540;
        const wg = ctx.createLinearGradient(wx, 100, wx, 560);
        wg.addColorStop(0, "#4c6a94");
        wg.addColorStop(1, "#273b59");
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(wx, 550); ctx.lineTo(wx, 190);
        ctx.arc(wx + 110, 190, 110, Math.PI, 0); ctx.lineTo(wx + 220, 550);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#0e1524"; ctx.lineWidth = 5; ctx.stroke();

        ctx.fillStyle = "rgba(185, 215, 252, 0.09)";
        ctx.beginPath();
        ctx.moveTo(wx, 110); ctx.lineTo(wx + 220, 110); ctx.lineTo(wx + 460, 980); ctx.lineTo(wx + 110, 980);
        ctx.closePath(); ctx.fill();
      }

      // Elevated marble dais & royal crimson carpet
      ctx.fillStyle = "#dce5f2";
      ctx.strokeStyle = "#485a75";
      ctx.lineWidth = 4;
      ctx.fillRect(1060, 580, 680, 320); ctx.strokeRect(1060, 580, 680, 320);
      ctx.fillStyle = "#7a1422";
      ctx.fillRect(0, 740, 1280, 220);

      // Noble seated CHIEF with crown, royal beard & startled recoil
      const recoil = lt > 6 ? 1 : 0;
      ctx.save();
      ctx.translate(1420 + recoil * 14, 448);
      ctx.fillStyle = "#eef4fc";
      ctx.strokeStyle = "#a3833e";
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.roundRect(-122, -205, 244, 365, 28); ctx.fill(); ctx.stroke();
      // Royal navy & gold mantle
      ctx.fillStyle = "#16284a";
      ctx.strokeStyle = "#d9b75b";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-116, 225); ctx.lineTo(-82, 8); ctx.lineTo(82, 8); ctx.lineTo(116, 225); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Head, royal beard & jewelled gold crown
      ctx.fillStyle = "#dcbca8";
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -54, 58, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2b303d";
      ctx.beginPath(); ctx.arc(0, -28, 42, 0.1, Math.PI - 0.1); ctx.fill();
      ctx.fillStyle = "#e0bd5e";
      ctx.beginPath(); ctx.moveTo(-54, -98); ctx.lineTo(-36, -152); ctx.lineTo(0, -118); ctx.lineTo(36, -152); ctx.lineTo(54, -98); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Shocked eyes widening
      [-19, 19].forEach(ex => {
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.ellipse(ex, -58, 12, recoil ? 14 : 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0a0d16";
        ctx.beginPath(); ctx.arc(ex, -58, recoil ? 3.5 : 5, 0, Math.PI * 2); ctx.fill();
      });
      if (recoil) {
        ctx.fillStyle = "#8cd0ff";
        ctx.beginPath(); ctx.moveTo(48, -96); ctx.quadraticCurveTo(60, -76, 48, -66); ctx.quadraticCurveTo(36, -76, 48, -96); ctx.fill();
      }
      ctx.restore();

      // Kneeling SERVANT pleading urgently with animated speaking mouth
      const shake = Math.sin(lt * 18) * 3;
      ctx.save();
      ctx.translate(650 + shake, 675);
      ctx.fillStyle = "#2b4772";
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-94, 124); ctx.lineTo(-56, -42); ctx.lineTo(56, -42); ctx.lineTo(100, 124); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#2b4772";
      ctx.lineWidth = 24;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-36, -12); ctx.lineTo(-156, -72); ctx.stroke();
      ctx.fillStyle = "#e6c6b5";
      ctx.beginPath(); ctx.arc(8, -98, 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1e2536";
      ctx.beginPath(); ctx.arc(8, -110, 52, Math.PI, 0); ctx.fill();
      const talk = Math.abs(Math.sin(lt * 16));
      ctx.fillStyle = "#5a1a22";
      ctx.beginPath(); ctx.ellipse(28, -80, 13, 4 + talk * 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      // Dramatic Extreme Low-Angle Cliffhanger: Villain atop the white royal steps
      this._drawSky(ctx, "#04060d", "#111b30", "#30466b");
      const g = ctx.createRadialGradient(960, 550, 60, 960, 550, 680);
      g.addColorStop(0, "rgba(195, 220, 255, 0.36)");
      g.addColorStop(0.45, "rgba(210, 28, 46, 0.16)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.W, this.H);

      // Gleaming white marble royal stairs below
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = s % 2 === 0 ? "#e6eef8" : "#c6d3e6";
        ctx.fillRect(0, 745 + s * 66, this.W, 66);
      }

      this._drawDetailedVillain(ctx, 960, 622, 1.56, "stand", lt);
      this._drawCoolAir(ctx, lt, 1.05);
      this._drawLightRain(ctx, lt, 0.55);

      if (lt > 15.6) {
        const a = clamp((lt - 15.6) / 1.2);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(217, 38, 56, 0.7)";
        ctx.shadowBlur = 20;
        ctx.fillStyle = "#e02438";
        ctx.font = "700 34px 'Segoe UI', sans-serif";
        ctx.fillText("TO BE CONTINUED…", this.W / 2, 238);
        ctx.restore();
      }
    }
  }
}
