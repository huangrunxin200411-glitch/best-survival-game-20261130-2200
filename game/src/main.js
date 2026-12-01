// Ashenwood — 7 Nights: the game loop, screens, and the screenshot hook.
//
// Wren is shipwrecked in Ashenwood. Gather by day, craft a campfire, a
// shelter, a torch and a spear, survive the pine wolves at night, and
// light the signal fire to be rescued at dawn of day 6. The loop is
// requestAnimationFrame; the world updates in fixed steps of dt.

import { CFG } from "./config.js";
import { newWorld, updateWorld, showMsg, eat, craft, endGame, nearFire } from "./world.js";
import { drawWorld, drawHUD } from "./render.js";
import { bindInput, keys, mouse, moveVector } from "./input.js";
import { sfx, startMusic, stopMusic, toggleMute } from "./audio.js";

const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
const statusEl = document.getElementById("status");
const overlay = document.getElementById("overlay");
const hintEl = document.getElementById("hint");

let w = newWorld(1);

function showTitle() {
  w.mode = "title";
  overlay.style.display = "flex";
  overlay.innerHTML = `<h1>🌲 ASHENWOOD</h1>
<p class="sub">7 Nights — Wren is shipwrecked in a forest that does not want her.<br>Gather by day. Craft fire and shelter. Survive the wolves at night.<br>Light the signal fire and live to dawn of day 6.</p>
<p><b>WASD / arrows</b> move · <b>Shift</b> run · <b>E</b> or click to gather · <b>F</b> eat berries<br><b>C</b> campfire · <b>B</b> shelter · <b>T</b> torch · <b>V</b> spear · <b>G</b> signal fire · <b>P</b> pause · <b>M</b> mute</p>
<button type="button" id="start">Enter Ashenwood</button>
<p class="small">Best: ${w.best ? `survived to day ${w.best}` : "no run yet"} · Enter also works</p>`;
  document.getElementById("start").addEventListener("click", startGame);
  statusEl.textContent = "Ashenwood title screen. Press Enter to start.";
}

function startGame() {
  w = newWorld(1);
  w.mode = "playing";
  overlay.style.display = "none";
  showMsg(w, "Day 1. Gather wood, stone and berries before night falls.");
  statusEl.textContent = "Playing. WASD to move, E to gather, F to eat, C campfire, B shelter.";
  startMusic(() => w.isNight);
}

function showPause() {
  w.mode = "paused";
  overlay.style.display = "flex";
  overlay.innerHTML = `<h1>⏸ Camp Rest</h1><p>The forest waits. Press P to go on.</p><button type="button" id="resume">Resume</button>`;
  document.getElementById("resume").addEventListener("click", () => { w.mode = "playing"; overlay.style.display = "none"; });
}

function showEnd() {
  const win = w.mode === "win";
  overlay.style.display = "flex";
  overlay.innerHTML = win
    ? `<h1>🚢 RESCUED!</h1><p>At dawn of day ${w.day} the signal fire is seen and a ship comes.<br>Wren leaves Ashenwood alive — 5 nights survived.</p><p class="big">Days ${w.day} · Berries eaten, fires lit, wolves driven off</p><button type="button" id="again">Play again</button><p class="small">Enter or click to play again</p>`
    : `<h1>💀 LOST IN ASHENWOOD</h1><p>Wren survived to day ${w.day} — taken by ${w.cause === "hunger" ? "hunger" : w.cause === "cold" ? "the cold" : "the wolves"}.</p><p class="big">Days survived: ${w.day}</p><button type="button" id="again">Try again</button><p class="small">Enter or click to play again</p>`;
  document.getElementById("again").addEventListener("click", startGame);
  statusEl.textContent = win ? "Rescued! You won." : "Lost in Ashenwood. Game over.";
  stopMusic();
}

bindInput(cv, (key) => {
  if (w.mode === "title" && (key === "Enter" || key === " ")) startGame();
  else if ((w.mode === "over" || w.mode === "win") && key === "Enter") startGame();
  else if (w.mode === "playing" && (key === "p" || key === "P")) showPause();
  else if (w.mode === "paused" && (key === "p" || key === "P")) { w.mode = "playing"; overlay.style.display = "none"; }
  else if (w.mode === "playing" && (key === "m" || key === "M")) { const m = toggleMute(); showMsg(w, m ? "Muted." : "Sound on."); }
  else if (w.mode === "playing" && (key === "f" || key === "F")) eat(w);
  else if (w.mode === "playing" && (key === "c" || key === "C")) craft(w, "campfire");
  else if (w.mode === "playing" && (key === "b" || key === "B")) craft(w, "shelter");
  else if (w.mode === "playing" && (key === "t" || key === "T")) craft(w, "torch");
  else if (w.mode === "playing" && (key === "v" || key === "V")) craft(w, "spear");
  else if (w.mode === "playing" && (key === "g" || key === "G")) craft(w, "signal");
});
overlay.addEventListener("click", (e) => {
  if (e.target.id === "again" || e.target.id === "start" || e.target.id === "resume") return;
  if (w.mode === "title") startGame();
});

let last = performance.now();
let prevMode = w.mode;
function frame(now) {
  // dt in seconds (capped at 0.05 so a tab-switch does not jump the world).
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (w.mode === "playing") {
    updateWorld(w, dt, { keys, mouse, moveVector });
    if (w.mode === "over" || w.mode === "win") showEnd();
  } else if (w.mode === "title") {
    w.time += dt;
  }
  drawWorld(ctx, w);
  if (w.mode !== "title") drawHUD(ctx, w);
  else {
    // Title scene: draw a staged world behind the overlay.
    drawHUD(ctx, w);
  }
  requestAnimationFrame(frame);
}

hintEl.textContent = "WASD / arrows to move · E gather · F eat · C campfire · B shelter · P pause · M mute";
showTitle();
requestAnimationFrame(frame);

// ---- screenshot hook ------------------------------------------------------------
window.__ash = {
  world: () => w,
  startGame,
  setScene(name) {
    if (name === "title") {
      w = newWorld(1);
      showTitle();
    } else if (name === "play") {
      startGame();
      // A busy staged frame: night, campfire lit, shelter built, a wolf
      // close, HUD full, the character mid-chop at a tree.
      w.isNight = true; w.time = 20; w.day = 3;
      w.fires.push({ x: 560, y: 360, fuel: 50 });
      w.shelters.push({ x: 340, y: 420 });
      w.wolves.push({ x: 640, y: 280, state: "stalk", hp: 2, biteTimer: 0, howl: 0 });
      w.wolves.push({ x: 180, y: 180, state: "prowl", hp: 2, biteTimer: 0, howl: 1 });
      w.player.x = 470; w.player.y = 300; w.player.hp = 78; w.player.hunger = 62; w.player.warmth = 54;
      w.player.chopping = "tree"; w.player.chopT = 0.8;
      w.inv = { wood: 7, stone: 4, berries: 3, spear: 1, torch: 1 };
      w.msg = "Night 3. The wolves are out — stay near the fire.";
      w.msgTimer = 10;
    } else if (name === "end") {
      startGame();
      w.day = 4; w.player.hp = 0;
      endGame(w, false, "wolves");
      showEnd();
    }
  },
};
