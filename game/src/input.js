// Input: WASD / arrows to move, Shift to run, mouse to gather and
// interact, E gather, F eat, C campfire, B shelter, T torch, V spear,
// G signal fire, P pause, M mute. Bit-flag keys, the starter's pattern.

export const keys = {};
export const mouse = { x: 480, y: 270, down: false, clicked: false };

export function bindInput(canvas, onKey) {
  window.addEventListener("keydown", (e) => {
    keys[e.key] = true;
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
    onKey(e.key);
  });
  window.addEventListener("keyup", (e) => { keys[e.key] = false; });
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener("mousedown", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener("mouseup", () => { mouse.down = false; });
}

export function moveVector() {
  let dx = 0, dy = 0;
  if (keys.ArrowLeft || keys.a || keys.A) dx -= 1;
  if (keys.ArrowRight || keys.d || keys.D) dx += 1;
  if (keys.ArrowUp || keys.w || keys.W) dy -= 1;
  if (keys.ArrowDown || keys.s || keys.S) dy += 1;
  if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
  return { dx, dy, run: !!(keys.Shift) };
}
