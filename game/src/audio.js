// Sound — Web Audio only, no files. One beep() helper plus a tiny
// chiptune loop (day major, night minor). Lazy AudioContext on the
// first gesture, so it never blocks loading.

let AC = null;
let muted = false;
export function toggleMute() { muted = !muted; return muted; }

export function beep(freq, dur, type = "sine", vol = 0.07, slideTo = null) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, AC.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, AC.currentTime + dur);
    g.gain.setValueAtTime(vol, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
    o.connect(g); g.connect(AC.destination);
    o.start(); o.stop(AC.currentTime + dur);
  } catch { /* sound is a bonus, never a failure */ }
}

export const sfx = {
  chop: () => { beep(180, 0.08, "square", 0.08); beep(90, 0.1, "triangle", 0.06); },
  pickup: () => beep(660, 0.1, "sine", 0.07),
  eat: () => { beep(440, 0.1, "sine", 0.07); setTimeout(() => beep(560, 0.12, "sine", 0.07), 90); },
  craft: () => { beep(523, 0.12, "triangle", 0.08); setTimeout(() => beep(784, 0.18, "triangle", 0.08), 110); },
  hurt: () => beep(140, 0.25, "sawtooth", 0.09),
  growl: () => beep(90, 0.5, "sawtooth", 0.06, 55),
  wolfDie: () => beep(220, 0.4, "sawtooth", 0.07, 60),
  win: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.25, "triangle", 0.08), i * 140)); },
  lose: () => { [330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.35, "sine", 0.08), i * 200)); },
};

// A tiny music loop: square bass + triangle plucks, day major / night minor.
let musicTimer = null;
export function startMusic(isNight) {
  if (musicTimer) return;
  const dayNotes = [262, 330, 392, 330, 294, 330, 392, 494];
  const nightNotes = [220, 262, 196, 262, 175, 196, 220, 175];
  let i = 0;
  musicTimer = setInterval(() => {
    const notes = isNight() ? nightNotes : dayNotes;
    beep(notes[i % notes.length], 0.22, "triangle", 0.025);
    if (i % 2 === 0) beep(notes[i % notes.length] / 2, 0.3, "square", 0.015);
    i++;
  }, 260);
}
export function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
