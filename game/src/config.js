/** Tunable constants for Driftline Survey. */

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 3200;
export const WORLD_H = 2400;

export const PLANET_COUNT = 12;
export const CACHE_COUNT = 5;
export const BELT_COUNT = 4;
export const ASTEROIDS_PER_BELT = [11, 17];
export const STAR_COUNTS = [420, 260, 110];
export const STAR_PARALLAX = [0.12, 0.28, 0.48];

export const SCAN_HOLD = 1.2;
export const SCAN_RING_PAD = 38;
export const SCAN_RING_SCALE = 1.72;

export const FUEL_START = 100;
export const HULL_START = 100;
export const FUEL_THRUST_RATE = 5.4;
export const FUEL_DRIFT_RATE = 0.32;
export const FUEL_CACHE_RESTORE = 30;
export const FUEL_EMPTY_GRACE = 5;
export const FUEL_MAX = 100;
export const HULL_MAX = 100;
export const HULL_HIT_MIN = 8;
export const HULL_HIT_MAX = 14;
export const INVULN_TIME = 0.95;

export const SHIP_RADIUS = 13;
export const SHIP_THRUST = 240;
export const SHIP_MAX_SPEED = 310;
export const SHIP_DAMP = 0.42;
export const SHIP_BRAKE = 3.35;
export const SHIP_BOUNCE = 180;

export const CACHE_RADIUS = 16;
export const ASTEROID_MIN_R = 7;
export const ASTEROID_MAX_R = 18;

export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;
export const SHOT_MOTION_STEPS = 240;

export const LOG_LIMIT = 8;

export const COLORS = {
  bgTop: "#070b16",
  bgBot: "#0b1020",
  vignette: "rgba(2, 4, 10, 0.55)",
  hud: "rgba(6, 10, 22, 0.78)",
  hudEdge: "rgba(124, 224, 255, 0.28)",
  fuel: "#e8a84a",
  fuelDim: "#5a3d18",
  hull: "#5ad4c8",
  hullDim: "#163834",
  hullLow: "#e25c6c",
  data: "#d8ecff",
  accent: "#7ce0ff",
  accent2: "#c9f36a",
  warn: "#ffb35c",
  danger: "#ff6b7a",
  good: "#8eeba0",
  text: "#e8eef8",
  dim: "#8b97ad",
  mute: "#4d5870",
  logBg: "rgba(5, 9, 20, 0.82)",
  surveyed: "#6fe3c0",
  ship: "#e7f4ff",
  shipAccent: "#ffd37a",
  flame: "#ffb36a",
  cache: "#ffe27a",
  asteroid: "#6d645c",
  title: "#f4fbff",
};

export const FONT =
  'ui-sans-serif, "Segoe UI", "Helvetica Neue", Tahoma, sans-serif';
