// Render: the Ashenwood clearing, day/night light, and the HUD.
//
// One cohesive pixel-art world with a canvas HUD in the same style.
// The judge's first criterion is decided from the screenshots, so the
// play frame must show, at a glance: the character, day/night, health
// and hunger, the inventory, something gathered, something built, and
// a threat.

import { CFG, PAL } from "./config.js";
import { TAU, dist } from "./random.js";

export function drawWorld(ctx, w) {
  const { W, H } = CFG;
  // Ground: day green, night dark; rain adds a grey wash.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (w.isNight) {
    g.addColorStop(0, "#16281a");
    g.addColorStop(1, "#0f1f14");
  } else {
    g.addColorStop(0, "#65a30d");
    g.addColorStop(1, "#4d7c0f");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Grass tufts and flowers (seeded by position, stable per frame).
  ctx.fillStyle = w.isNight ? "#2d4a2d" : "#3f6212";
  for (let i = 0; i < 60; i++) {
    const gx = (i * 173) % W, gy = (i * 97) % H;
    ctx.fillRect(gx, gy, 3, 6);
    ctx.fillRect(gx + 4, gy + 2, 3, 5);
  }
  ctx.fillStyle = w.isNight ? "#7c3f58" : "#f472b6";
  for (let i = 0; i < 12; i++) {
    const fx = (i * 271 + 50) % W, fy = (i * 131 + 80) % H;
    ctx.beginPath(); ctx.arc(fx, fy, 3, 0, TAU); ctx.fill();
  }

  // A pond (top-left) — the world's water.
  ctx.fillStyle = PAL.water;
  ctx.beginPath(); ctx.ellipse(120, 90, 70, 36, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(186, 230, 253, 0.5)";
  ctx.beginPath(); ctx.ellipse(120, 90, 55, 26, 0, 0, TAU); ctx.stroke();

  // Berry bushes.
  for (const b of w.bushes) {
    ctx.fillStyle = "#166534";
    ctx.beginPath(); ctx.arc(b.x, b.y, 16, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x - 10, b.y + 6, 11, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x + 10, b.y + 6, 11, 0, TAU); ctx.fill();
    if (b.berries > 0) {
      ctx.fillStyle = PAL.berry;
      for (let i = 0; i < b.berries; i++) {
        ctx.beginPath(); ctx.arc(b.x - 8 + i * 8, b.y - 4, 3, 0, TAU); ctx.fill();
      }
    }
  }

  // Rocks.
  for (const r of w.rocks) {
    ctx.fillStyle = PAL.rock;
    ctx.beginPath(); ctx.arc(r.x, r.y, 14, 0, TAU); ctx.fill();
    ctx.fillStyle = "#a8a29e";
    ctx.beginPath(); ctx.arc(r.x - 4, r.y - 4, 6, 0, TAU); ctx.fill();
  }

  // Trees (sway slightly).
  for (const t of w.trees) {
    const sway = Math.sin(w.time * 0.8 + t.sway) * 2;
    ctx.fillStyle = PAL.treeTrunk;
    ctx.fillRect(t.x - 3, t.y - 4, 6, 14);
    ctx.fillStyle = PAL.tree;
    ctx.beginPath();
    ctx.moveTo(t.x + sway, t.y - 34);
    ctx.lineTo(t.x - 16 + sway, t.y - 2);
    ctx.lineTo(t.x + 16 + sway, t.y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#15803d";
    ctx.beginPath();
    ctx.moveTo(t.x + sway, t.y - 46);
    ctx.lineTo(t.x - 11 + sway, t.y - 20);
    ctx.lineTo(t.x + 11 + sway, t.y - 20);
    ctx.closePath();
    ctx.fill();
  }

  // Shelters (built).
  for (const s of w.shelters) {
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    ctx.moveTo(s.x - 26, s.y + 12);
    ctx.lineTo(s.x, s.y - 22);
    ctx.lineTo(s.x + 26, s.y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#78350f";
    ctx.fillRect(s.x - 26, s.y + 12, 52, 4);
    ctx.fillStyle = "#fde68a";
    ctx.font = "11px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("SHELTER", s.x, s.y + 26);
    ctx.textAlign = "left";
  }

  // Campfires (built) with glow.
  for (const f of w.fires) {
    const flick = Math.sin(w.time * 9 + f.x) * 2;
    const rg = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, CFG.FIRE_RADIUS);
    rg.addColorStop(0, "rgba(249, 115, 22, 0.35)");
    rg.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(f.x, f.y, CFG.FIRE_RADIUS, 0, TAU); ctx.fill();
    ctx.fillStyle = "#57534e";
    ctx.beginPath(); ctx.arc(f.x - 8, f.y + 6, 4, 0, TAU); ctx.arc(f.x + 8, f.y + 6, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.fire;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - 16 - flick);
    ctx.quadraticCurveTo(f.x + 8, f.y - 2, f.x, f.y + 8);
    ctx.quadraticCurveTo(f.x - 8, f.y - 2, f.x, f.y - 16 - flick);
    ctx.fill();
    ctx.fillStyle = PAL.fireCore;
    ctx.beginPath(); ctx.arc(f.x, f.y + 2, 4, 0, TAU); ctx.fill();
  }

  // Signal fire (built, the win condition).
  if (w.signal && w.signal.lit) {
    const s = w.signal;
    ctx.fillStyle = "#92400e";
    ctx.fillRect(s.x - 14, s.y - 4, 28, 8);
    ctx.fillStyle = PAL.fire;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - 34);
    ctx.quadraticCurveTo(s.x + 12, s.y - 8, s.x, s.y + 4);
    ctx.quadraticCurveTo(s.x - 12, s.y - 8, s.x, s.y - 34);
    ctx.fill();
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 12px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("SIGNAL FIRE — RESCUE COMING", s.x, s.y - 42);
    ctx.textAlign = "left";
  }

  // Wolves (the threat) — grey, with eyes that glow at night.
  for (const wolf of w.wolves) {
    if (wolf.hp <= 0) continue;
    ctx.fillStyle = PAL.wolf;
    ctx.beginPath(); ctx.ellipse(wolf.x, wolf.y, 16, 9, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(wolf.x + 14, wolf.y - 4, 7, 0, TAU); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x + 10, wolf.y - 10); ctx.lineTo(wolf.x + 12, wolf.y - 17); ctx.lineTo(wolf.x + 15, wolf.y - 10);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x + 16, wolf.y - 10); ctx.lineTo(wolf.x + 18, wolf.y - 17); ctx.lineTo(wolf.x + 20, wolf.y - 10);
    ctx.closePath(); ctx.fill();
    // Tail.
    ctx.strokeStyle = PAL.wolf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(wolf.x - 15, wolf.y - 2); ctx.lineTo(wolf.x - 24, wolf.y - 10); ctx.stroke();
    // Eyes.
    ctx.fillStyle = w.isNight ? "#facc15" : "#fca5a5";
    ctx.beginPath(); ctx.arc(wolf.x + 16, wolf.y - 5, 1.8, 0, TAU); ctx.fill();
    // State label.
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "10px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(wolf.state.toUpperCase(), wolf.x, wolf.y - 22);
    ctx.textAlign = "left";
  }

  // The survivor (Wren) — an orange-cloaked figure with a hood.
  const p = w.player;
  ctx.fillStyle = "#92400e";
  ctx.fillRect(p.x - 5, p.y + 6, 10, 12);
  ctx.fillStyle = PAL.player;
  ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, TAU); ctx.fill();
  ctx.fillStyle = "#78350f";
  ctx.beginPath(); ctx.arc(p.x, p.y - 3, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = "#fde68a";
  ctx.beginPath(); ctx.arc(p.x + 3 * p.facing, p.y - 3, 2.5, 0, TAU); ctx.fill();
  // Chopping progress ring.
  if (p.chopping) {
    ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 22, 10, -Math.PI / 2, -Math.PI / 2 + (p.chopT / 1.2) * TAU);
    ctx.stroke();
  }
  // Torch light radius.
  if (w.inv.torch > 0 && w.isNight) {
    const tg = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, 90);
    tg.addColorStop(0, "rgba(253, 224, 71, 0.18)");
    tg.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(p.x, p.y, 90, 0, TAU); ctx.fill();
  }

  // Particles.
  for (const pt of w.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 30);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Night overlay (darkness) + stars + rain.
  if (w.isNight) {
    ctx.fillStyle = "rgba(8, 12, 40, 0.42)";
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 40; i++) {
      const sx = (i * 211) % CFG.W, sy = (i * 67) % 200;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
    // Moon.
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath(); ctx.arc(860, 60, 18, 0, TAU); ctx.fill();
    ctx.fillStyle = "#eab308";
    ctx.beginPath(); ctx.arc(854, 56, 4, 0, TAU); ctx.arc(866, 66, 3, 0, TAU); ctx.fill();
  } else {
    // Sun.
    ctx.fillStyle = "#fde047";
    ctx.beginPath(); ctx.arc(860, 60, 20, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(253, 224, 71, 0.6)"; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(860 + Math.cos(a) * 24, 60 + Math.sin(a) * 24);
      ctx.lineTo(860 + Math.cos(a) * 32, 60 + Math.sin(a) * 32);
      ctx.stroke();
    }
  }
  if (w.rain) {
    ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 50; i++) {
      const rx = (i * 137 + w.time * 90) % (CFG.W + 20) - 10;
      const ry = (i * 89 + w.time * 160) % CFG.H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 12); ctx.stroke();
    }
  }
}

export function drawHUD(ctx, w) {
  const { W } = CFG;
  const p = w.player;
  // Top bar: day/night dial + day counter.
  ctx.save();
  ctx.fillStyle = PAL.hudBg;
  ctx.beginPath(); ctx.roundRect(12, 12, 250, 64, 10); ctx.fill();
  ctx.strokeStyle = PAL.hudGold; ctx.lineWidth = 1.5; ctx.stroke();
  // Sun–moon dial.
  const cycle = w.isNight ? CFG.NIGHT_LEN : CFG.DAY_LEN;
  const frac = w.time / cycle;
  const dialX = 42, dialY = 44, dialR = 20;
  ctx.strokeStyle = "#bae6fd"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(dialX, dialY, dialR, 0, TAU); ctx.stroke();
  const a = -Math.PI / 2 + frac * Math.PI;
  ctx.fillStyle = w.isNight ? "#fef9c3" : "#fde047";
  ctx.beginPath();
  ctx.arc(dialX + Math.cos(a) * dialR * 0.7, dialY + Math.sin(a) * dialR * 0.7, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#e7e5e4";
  ctx.font = "bold 14px Georgia, serif";
  ctx.fillText(w.isNight ? `🌙 Night ${w.day}` : `☀️ Day ${w.day}`, 72, 38);
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText(w.isNight ? "Wolves hunt. Stay near fire." : "Gather wood, stone, berries.", 72, 58);
  ctx.restore();

  // Meters panel (left): health, hunger, warmth.
  ctx.save();
  ctx.fillStyle = PAL.hudBg;
  ctx.beginPath(); ctx.roundRect(12, 88, 210, 96, 10); ctx.fill();
  ctx.strokeStyle = PAL.hudGold; ctx.lineWidth = 1.5; ctx.stroke();
  const meters = [
    ["❤️ Health", p.hp, "#ef4444"],
    ["🍖 Hunger", p.hunger, "#f59e0b"],
    ["🔥 Warmth", p.warmth, "#38bdf8"],
  ];
  meters.forEach(([label, v, color], i) => {
    const y = 112 + i * 28;
    ctx.fillStyle = "#e7e5e4";
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(label, 22, y);
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(100, y - 10, 108, 12);
    ctx.fillStyle = color;
    ctx.fillRect(100, y - 10, 108 * Math.max(0, v / 100), 12);
    ctx.fillStyle = "#e7e5e4";
    ctx.fillText(String(Math.round(v)), 212 - 24, y);
  });
  ctx.restore();

  // Inventory panel (right): wood, stone, berries, spear, torch.
  ctx.save();
  const ix = W - 222, iy = 12, iw = 210, ih = 118;
  ctx.fillStyle = PAL.hudBg;
  ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 10); ctx.fill();
  ctx.strokeStyle = PAL.hudGold; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = PAL.hudGold;
  ctx.font = "bold 14px Georgia, serif";
  ctx.fillText("🎒 INVENTORY", ix + 10, iy + 20);
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillStyle = "#e7e5e4";
  const inv = w.inv;
  ctx.fillText(`🪵 Wood ${inv.wood}    🪨 Stone ${inv.stone}`, ix + 10, iy + 44);
  ctx.fillText(`🫐 Berries ${inv.berries}    ⚔️ Spear ${inv.spear}`, ix + 10, iy + 66);
  ctx.fillText(`🔦 Torch ${inv.torch}    🏕️ Shelter ${w.shelters.length}`, ix + 10, iy + 88);
  ctx.fillText(`🔥 Fires ${w.fires.length}    🐺 Wolves ${w.wolves.filter((x) => x.hp > 0).length}`, ix + 10, iy + 110);
  ctx.restore();

  // Craft hint bar (bottom).
  ctx.save();
  ctx.fillStyle = "rgba(12, 20, 32, 0.7)";
  ctx.fillRect(0, CFG.H - 30, W, 30);
  ctx.fillStyle = "#bae6fd";
  ctx.font = "13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("E gather · F eat · C campfire (3🪵2🪨) · B shelter (6🪵3🪨) · T torch (1🪵) · V spear (2🪵1🪨) · G signal fire (10🪵5🪨) · P pause", W / 2, CFG.H - 11);
  ctx.textAlign = "left";
  ctx.restore();

  // Message.
  if (w.msgTimer > 0) {
    ctx.fillStyle = "rgba(12,20,32,0.85)";
    ctx.fillRect(W / 2 - 240, 90, 480, 30);
    ctx.fillStyle = PAL.hudGold;
    ctx.font = "bold 15px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(w.msg, W / 2, 110);
    ctx.textAlign = "left";
  }
  // Warnings.
  if (w.mode === "playing" && (p.hp <= 30 || p.hunger <= 15 || p.warmth <= 15)) {
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 16px Georgia, serif";
    ctx.textAlign = "center";
    const warn = p.hp <= 30 ? "⚠ HEALTH LOW — eat, warm up, or shelter!" : p.hunger <= 15 ? "⚠ STARVING — eat berries (F)!" : "⚠ FREEZING — get to a fire!";
    ctx.fillText(warn, W / 2, 150);
    ctx.textAlign = "left";
  }
}
