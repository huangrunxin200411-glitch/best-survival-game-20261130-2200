// Ashenwood — 7 Nights: tuning numbers and palette.
//
// One place for every number the game balances on, so a reader can see
// the whole design at a glance. Day is ~90 s, night ~45 s; hunger
// drains always, warmth drains at night away from fire; either at zero
// drains health. Survive 5 nights, light the signal fire, and the
// rescue ship comes at dawn of day 6.

export const CFG = {
  W: 960,
  H: 540,
  DAY_LEN: 90, // seconds of daylight
  NIGHT_LEN: 45, // seconds of night
  NIGHTS_TO_WIN: 5,
  PLAYER_SPEED: 2.6,
  PLAYER_RUN_SPEED: 4.0,
  HUNGER_DRAIN: 0.045, // per second
  WARMTH_DRAIN_NIGHT: 0.09, // per second, away from fire
  WARMTH_DRAIN_DAY: 0.012,
  HEALTH_DRAIN: 0.35, // per second while hungry or freezing
  HEALTH_REGEN_SHELTER: 0.25, // per second while resting in shelter
  WOLF_SPEED_PROWL: 0.7,
  WOLF_SPEED_STALK: 1.3,
  WOLF_SPEED_CHASE: 2.5,
  WOLF_BITE: 12, // health per bite
  FIRE_RADIUS: 110, // warmth radius of a campfire
  FIRE_FUEL: 60, // seconds a campfire burns per wood added
  SIGNAL_WOOD: 10,
  SIGNAL_STONE: 5,
  COSTS: {
    campfire: { wood: 3, stone: 2 },
    shelter: { wood: 6, stone: 3 },
    torch: { wood: 1 },
    spear: { wood: 2, stone: 1 },
    signal: { wood: 10, stone: 5 },
  },
};

export const PAL = {
  grassDay: "#4d7c0f",
  grassNight: "#1e3a1e",
  tree: "#166534",
  treeTrunk: "#78350f",
  rock: "#78716c",
  berry: "#dc2626",
  player: "#f59e0b",
  wolf: "#475569",
  fire: "#f97316",
  fireCore: "#fde047",
  water: "#0c4a6e",
  hudBg: "rgba(12, 20, 32, 0.82)",
  hudGold: "#fde68a",
};
