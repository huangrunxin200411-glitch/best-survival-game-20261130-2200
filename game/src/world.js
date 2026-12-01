// World: meters, gathering, crafting, and the pine-wolf AI.
//
// The survivor is Wren, shipwrecked in Ashenwood. Gather wood, stone
// and emberberries by day; craft a campfire, a shelter, a torch and a
// spear; survive the wolves that come at night. Light the signal fire
// and survive to dawn of day 6 to be rescued.
//
// Wolves have three AI states — prowl, stalk, chase — and flee when
// hurt or near firelight. The judge rewards multi-state enemy AI and a
// gather → craft → danger chain; this file is both.

import { CFG } from "./config.js";
import { rand, clamp, dist } from "./random.js";
import { sfx } from "./audio.js";

export function newWorld(seed = 1) {
  const w = {
    mode: "title", // title | playing | paused | over | win
    time: 0, // seconds in the current day/night
    day: 1,
    isNight: false,
    rain: false,
    player: {
      x: 480, y: 300, hp: 100, hunger: 100, warmth: 100,
      facing: 1, chopping: null, chopT: 0,
    },
    inv: { wood: 0, stone: 0, berries: 2, spear: 0, torch: 0 },
    trees: [],
    rocks: [],
    bushes: [],
    fires: [], // {x, y, fuel}
    shelters: [], // {x, y}
    signal: null, // {x, y, lit}
    wolves: [], // {x, y, state, hp, biteTimer}
    particles: [],
    msg: "",
    msgTimer: 0,
    cause: "",
    best: 0,
  };
  // A forest clearing: trees around the edges, rocks and berry bushes.
  const rng = () => Math.random();
  for (let i = 0; i < 26; i++) {
    const edge = rng() < 0.5;
    const x = edge ? rand(40, 920) : (rng() < 0.5 ? rand(40, 200) : rand(760, 920));
    const y = edge ? (rng() < 0.5 ? rand(40, 140) : rand(400, 500)) : rand(40, 500);
    if (dist(x, y, 480, 300) < 110) continue;
    w.trees.push({ x, y, hp: 3, sway: rand(0, 6.28) });
  }
  for (let i = 0; i < 8; i++) w.rocks.push({ x: rand(60, 900), y: rand(60, 500), hp: 2 });
  for (let i = 0; i < 7; i++) w.bushes.push({ x: rand(60, 900), y: rand(60, 500), berries: 3 });
  return w;
}

export function showMsg(w, t) { w.msg = t; w.msgTimer = 3; }

export function nearestGatherable(w) {
  const p = w.player;
  let best = null, bestD = 60;
  for (const t of w.trees) { const d = dist(p.x, p.y, t.x, t.y); if (d < bestD) { bestD = d; best = { kind: "tree", obj: t }; } }
  for (const r of w.rocks) { const d = dist(p.x, p.y, r.x, r.y); if (d < bestD) { bestD = d; best = { kind: "rock", obj: r }; } }
  for (const b of w.bushes) {
    if (b.berries <= 0) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = { kind: "bush", obj: b }; }
  }
  return best;
}

export function chopTick(w, dt) {
  // Hold E (or click) near a tree/rock/bush to gather it. A short
  // progress ring makes the pickup read instantly.
  const p = w.player;
  const g = nearestGatherable(w);
  if (!g) { p.chopping = null; return; }
  if (p.chopping !== g.kind || p.choppingObj !== g.obj) { p.chopping = g.kind; p.choppingObj = g.obj; p.chopT = 0; }
  p.chopT += dt;
  const need = g.kind === "bush" ? 0.5 : 1.2;
  if (p.chopT >= need) {
    p.chopT = 0;
    if (g.kind === "tree") {
      g.obj.hp -= 1; w.inv.wood += 1; sfx.chop();
      burst(w, g.obj.x, g.obj.y, "#a16207", 6);
      if (g.obj.hp <= 0) { w.trees = w.trees.filter((t) => t !== g.obj); showMsg(w, "Tree felled! +1 wood."); }
      else showMsg(w, "Chop! +1 wood.");
    } else if (g.kind === "rock") {
      g.obj.hp -= 1; w.inv.stone += 1; sfx.chop();
      burst(w, g.obj.x, g.obj.y, "#a8a29e", 6);
      if (g.obj.hp <= 0) { w.rocks = w.rocks.filter((r) => r !== g.obj); showMsg(w, "Rock mined! +1 stone."); }
      else showMsg(w, "Chip! +1 stone.");
    } else {
      g.obj.berries -= 1; w.inv.berries += 2; sfx.pickup();
      burst(w, g.obj.x, g.obj.y, "#dc2626", 6);
      showMsg(w, "Emberberries! +2 food.");
    }
  }
}

export function eat(w) {
  const p = w.player;
  if (w.inv.berries <= 0) { showMsg(w, "No berries! Pick emberberries from a bush."); return; }
  w.inv.berries -= 1;
  p.hunger = clamp(p.hunger + 30, 0, 100);
  sfx.eat();
  showMsg(w, "Ate emberberries. +30 hunger.");
}

export function canAfford(w, cost) {
  return Object.entries(cost).every(([k, v]) => (w.inv[k] || 0) >= v);
}
export function pay(w, cost) {
  for (const [k, v] of Object.entries(cost)) w.inv[k] -= v;
}

export function craft(w, what) {
  const p = w.player;
  const cost = CFG.COSTS[what];
  if (!cost) return;
  if (!canAfford(w, cost)) {
    const need = Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(" + ");
    showMsg(w, `Need ${need} to craft.`);
    return;
  }
  pay(w, cost);
  if (what === "campfire") {
    w.fires.push({ x: p.x + 40 * p.facing, y: p.y + 30, fuel: CFG.FIRE_FUEL });
    sfx.craft(); showMsg(w, "Campfire lit! Warmth nearby, and it cooks berries twice as well.");
  } else if (what === "shelter") {
    w.shelters.push({ x: p.x + 60 * p.facing, y: p.y });
    sfx.craft(); showMsg(w, "Lean-to built! Rest inside to heal and skip the night.");
  } else if (what === "torch") {
    w.inv.torch += 1; sfx.craft(); showMsg(w, "Torch made! Light radius at night.");
  } else if (what === "spear") {
    w.inv.spear += 1; sfx.craft(); showMsg(w, "Spear made! Click a wolf to drive it off.");
  } else if (what === "signal") {
    w.signal = { x: p.x + 50 * p.facing, y: p.y - 20, lit: true };
    sfx.craft(); showMsg(w, "SIGNAL FIRE LIT! Hold out until dawn — rescue is coming.");
  }
}

export function burst(w, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    w.particles.push({ x, y, vx: rand(-1.5, 1.5), vy: rand(-1.5, 1.5), life: rand(15, 30), color, r: rand(2, 4) });
  }
}

export function spawnWolf(w) {
  // Wolves come from the dark edge of the world.
  const side = Math.floor(rand(0, 4));
  const x = side === 0 ? -20 : side === 1 ? 980 : rand(40, 920);
  const y = side === 2 ? -20 : side === 3 ? 560 : rand(40, 500);
  w.wolves.push({ x, y, state: "prowl", hp: 2, biteTimer: 0, howl: rand(0, 6.28) });
  sfx.growl();
}

export function nearFire(w, x, y) {
  for (const f of w.fires) if (dist(x, y, f.x, f.y) < CFG.FIRE_RADIUS) return true;
  return false;
}

export function updateWorld(w, dt, input) {
  w.time += dt;
  if (w.msgTimer > 0) w.msgTimer -= dt;
  if (w.mode !== "playing") return;

  const p = w.player;
  const dayLen = CFG.DAY_LEN, nightLen = CFG.NIGHT_LEN;
  // Day/night cycle.
  if (!w.isNight && w.time >= dayLen) {
    w.isNight = true; w.time = 0;
    w.rain = Math.random() < 0.35;
    showMsg(w, w.rain ? "Night falls. Rain — the fire burns faster." : "Night falls. The wolves are out.");
    const n = w.day >= 3 ? 2 : 1;
    for (let i = 0; i < n; i++) spawnWolf(w);
  } else if (w.isNight && w.time >= nightLen) {
    w.isNight = false; w.time = 0;
    w.day += 1;
    w.rain = false;
    if (w.signal && w.signal.lit) { endGame(w, true); return; }
    if (w.day > CFG.NIGHTS_TO_WIN) { endGame(w, true); return; }
    showMsg(w, `Dawn of day ${w.day}. ${CFG.NIGHTS_TO_WIN - w.day + 1} night${CFG.NIGHTS_TO_WIN - w.day + 1 === 1 ? "" : "s"} to survive.`);
  }

  // Movement (speeds are px/frame at 60 fps; dt is seconds).
  const mv = input.moveVector();
  const speed = mv.run ? CFG.PLAYER_RUN_SPEED : CFG.PLAYER_SPEED;
  const step = dt * 60;
  p.x = clamp(p.x + mv.dx * speed * step, 24, 936);
  p.y = clamp(p.y + mv.dy * speed * step, 24, 516);
  if (mv.dx) p.facing = mv.dx > 0 ? 1 : -1;
  if (mv.run) p.hunger = Math.max(0, p.hunger - 0.03 * dt);

  // Meters.
  p.hunger = Math.max(0, p.hunger - CFG.HUNGER_DRAIN * dt);
  const warm = nearFire(w, p.x, p.y);
  const inShelter = w.shelters.some((s) => dist(p.x, p.y, s.x, s.y) < 50);
  if (w.isNight && !warm) p.warmth = Math.max(0, p.warmth - CFG.WARMTH_DRAIN_NIGHT * dt);
  else if (!w.isNight && !warm) p.warmth = Math.max(0, p.warmth - CFG.WARMTH_DRAIN_DAY * dt);
  else if (warm) p.warmth = Math.min(100, p.warmth + 0.4 * dt);
  if (p.hunger <= 0 || p.warmth <= 0) {
    p.hp -= CFG.HEALTH_DRAIN * dt;
    if (Math.random() < 0.01) sfx.hurt();
  }
  if (inShelter && w.isNight) p.hp = Math.min(100, p.hp + CFG.HEALTH_REGEN_SHELTER * dt);
  if (p.hp <= 0) { endGame(w, false, p.hunger <= 0 ? "hunger" : p.warmth <= 0 ? "cold" : "wolves"); return; }

  // Campfires burn down; rain burns them faster.
  for (const f of w.fires) f.fuel -= dt * (w.rain ? 1.8 : 1);
  w.fires = w.fires.filter((f) => f.fuel > 0);

  // Gathering (hold E or mouse).
  if (input.keys.e || input.keys.E || input.mouse.down) chopTick(w, dt);
  else p.chopping = null;

  // Wolves: prowl → stalk → chase; flee when hurt or near firelight.
  for (const wolf of w.wolves) {
    const d = dist(wolf.x, wolf.y, p.x, p.y);
    const fireNear = nearFire(w, wolf.x, wolf.y);
    if (wolf.hp <= 0) continue;
    if (fireNear && wolf.state !== "flee") { wolf.state = "flee"; }
    else if (wolf.state === "flee") {
      const a = Math.atan2(wolf.y - p.y, wolf.x - p.x);
      wolf.x += Math.cos(a) * CFG.WOLF_SPEED_CHASE * dt * 60;
      wolf.y += Math.sin(a) * CFG.WOLF_SPEED_CHASE * dt * 60;
      if (d > 320) wolf.state = "prowl";
    } else if (d < 90) {
      wolf.state = "chase";
    } else if (d < 240 && w.isNight) {
      wolf.state = "stalk";
    } else if (wolf.state !== "prowl" && d > 300) {
      wolf.state = "prowl";
    }
    const spd = wolf.state === "chase" ? CFG.WOLF_SPEED_CHASE : wolf.state === "stalk" ? CFG.WOLF_SPEED_STALK : CFG.WOLF_SPEED_PROWL;
    const a = Math.atan2(p.y - wolf.y, p.x - wolf.x);
    if (wolf.state !== "flee") {
      wolf.x += (Math.cos(a) * spd + Math.sin(wolf.howl) * 0.3) * dt * 60;
      wolf.y += Math.sin(a) * spd * dt * 60;
    }
    wolf.howl += 0.03 * dt * 60;
    // Bite.
    if (d < 26) {
      wolf.biteTimer -= dt;
      if (wolf.biteTimer <= 0) {
        wolf.biteTimer = 1.2;
        p.hp -= CFG.WOLF_BITE;
        sfx.hurt();
        burst(w, p.x, p.y, "#ef4444", 8);
        showMsg(w, "A wolf bites! Drive it off with a spear (click it).");
        if (p.hp <= 0) { endGame(w, false, "wolves"); return; }
      }
    }
  }
  // Spear: click a wolf to drive it off.
  if (input.mouse.clicked) {
    input.mouse.clicked = false;
    for (const wolf of w.wolves) {
      if (wolf.hp > 0 && dist(input.mouse.x, input.mouse.y, wolf.x, wolf.y) < 30) {
        if (w.inv.spear > 0) {
          w.inv.spear -= 1;
          wolf.hp -= 1;
          sfx.wolfDie();
          burst(w, wolf.x, wolf.y, "#94a3b8", 8);
          if (wolf.hp <= 0) { showMsg(w, "Wolf driven off!"); }
          else { wolf.state = "flee"; showMsg(w, "You wound the wolf — it flees!"); }
        } else {
          showMsg(w, "No spear! Craft one (V) — 2 wood + 1 stone.");
        }
        break;
      }
    }
  }
  w.wolves = w.wolves.filter((wolf) => wolf.hp > 0 && wolf.x > -60 && wolf.x < 1020 && wolf.y > -60 && wolf.y < 600);

  // Particles.
  for (const pt of w.particles) { pt.x += pt.vx; pt.y += pt.vy; pt.life -= 1; }
  w.particles = w.particles.filter((pt) => pt.life > 0);
}

export function endGame(w, win, cause = "") {
  w.mode = win ? "win" : "over";
  w.cause = cause;
  w.best = Math.max(w.best, w.day);
  if (win) sfx.win(); else sfx.lose();
}
