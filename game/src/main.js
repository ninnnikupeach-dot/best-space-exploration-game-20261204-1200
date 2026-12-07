import {
  CACHE_RADIUS,
  FIXED_DT,
  FUEL_CACHE_RESTORE,
  FUEL_DRIFT_RATE,
  FUEL_EMPTY_GRACE,
  FUEL_MAX,
  FUEL_START,
  FUEL_THRUST_RATE,
  HULL_HIT_MAX,
  HULL_HIT_MIN,
  HULL_MAX,
  HULL_START,
  INVULN_TIME,
  MAX_FRAME_DT,
  SCAN_HOLD,
  SHIP_BOUNCE,
  SHIP_BRAKE,
  SHIP_DAMP,
  SHIP_MAX_SPEED,
  SHIP_RADIUS,
  SHIP_THRUST,
  VIEW_H,
  VIEW_W,
  WORLD_H,
  WORLD_W,
} from "./config.js";
import {
  isMuted,
  playCollision,
  playDiscovery,
  playLose,
  playPickup,
  playScanSweep,
  playScanTick,
  playUi,
  playWin,
  startAudio,
  toggleMute,
} from "./audio.js";
import { createInput } from "./input.js";
import { mulberry32, rngInt } from "./random.js";
import { render } from "./render.js";
import { applyShot } from "./shots.js";
import { createWorld, dist, tickMotion } from "./world.js";

const canvas = document.querySelector("#game");
const statusEl = document.querySelector("#status");
const input = createInput(canvas);

function parseParams() {
  const params = new URLSearchParams(window.location.search);
  const rawSeed = params.get("seed");
  let seed = 7;
  if (rawSeed != null && rawSeed !== "") {
    const n = Number.parseInt(rawSeed, 10);
    if (Number.isFinite(n)) seed = n >>> 0;
  }
  const shot = params.get("shot");
  const shotKind = shot === "start" || shot === "play" || shot === "end" ? shot : null;
  return { seed, shotKind };
}

function makeShip(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    angle: 0,
    r: SHIP_RADIUS,
    thrusting: false,
    braking: false,
    invuln: 0,
  };
}

function createState(seed, mode = "title") {
  const world = createWorld(seed);
  return {
    seed,
    rng: mulberry32((seed ^ 0x9e3779b9) >>> 0),
    world,
    ship: makeShip(world.spawn),
    fuel: FUEL_START,
    hull: HULL_START,
    data: 0,
    surveyed: 0,
    log: [],
    navTarget: null,
    scan: null,
    mode,
    simTime: 0,
    playTime: 0,
    fuelEmptyTime: 0,
    muted: isMuted(),
    loseReason: "",
    pulses: [],
    floaters: [],
    shot: false,
  };
}

let state = createState(parseParams().seed);
const { shotKind } = parseParams();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function setTitle(mode) {
  if (mode === "title") document.title = "DRIFTLINE SURVEY";
  else if (mode === "play" || mode === "paused") document.title = "Survey underway · DRIFTLINE SURVEY";
  else if (mode === "won") document.title = "Expedition complete · DRIFTLINE SURVEY";
  else if (mode === "lost") document.title = "Expedition lost · DRIFTLINE SURVEY";
}

function addFloater(x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1 });
}

function addPulse(x, y, hue) {
  state.pulses.push({ x, y, r: 12, hue, life: 1 });
}

function planetAt(wx, wy) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.world.planets) {
    const d = dist(p, { x: wx, y: wy });
    if (d < p.scanR + 12 && d < bestD) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

function viewToWorld(vx, vy, ship) {
  const camX = Math.max(VIEW_W / 2, Math.min(WORLD_W - VIEW_W / 2, ship.x));
  const camY = Math.max(VIEW_H / 2, Math.min(WORLD_H - VIEW_H / 2, ship.y));
  return {
    x: camX - VIEW_W / 2 + vx,
    y: camY - VIEW_H / 2 + vy,
  };
}

function completeScan(planet) {
  if (planet.surveyed) return;
  planet.surveyed = true;
  state.surveyed += 1;
  state.data += planet.dataValue;
  const entry = { ...planet.discovery };
  state.log.push(entry);
  addFloater(planet.x, planet.y - planet.r - 10, `+${planet.dataValue} DATA`, "#c9f36a");
  addPulse(planet.x, planet.y, planet.hue);
  playDiscovery();
  announce(`Logged ${planet.name}, ${planet.className}. Data ${state.data}. Surveyed ${state.surveyed} of 12.`);
  state.scan = null;
  if (state.surveyed >= 12) {
    state.mode = "won";
    setTitle("won");
    playWin();
    announce("Expedition complete. All twelve worlds surveyed.");
  }
}

function hitAsteroid(asteroid) {
  const dmg = rngInt(state.rng, HULL_HIT_MIN, HULL_HIT_MAX);
  state.hull = Math.max(0, state.hull - dmg);
  state.ship.invuln = INVULN_TIME;
  const d = Math.max(0.001, dist(state.ship, asteroid));
  const nx = (state.ship.x - asteroid.x) / d;
  const ny = (state.ship.y - asteroid.y) / d;
  state.ship.vx += nx * SHIP_BOUNCE;
  state.ship.vy += ny * SHIP_BOUNCE;
  state.ship.x += nx * 8;
  state.ship.y += ny * 8;
  addFloater(state.ship.x, state.ship.y - 18, `HULL -${dmg}`, "#ff6b7a");
  playCollision();
  if (state.hull <= 0) {
    state.hull = 0;
    state.mode = "lost";
    state.loseReason = "hull";
    setTitle("lost");
    playLose();
    announce("Expedition lost. Hull breached.");
  }
}

function update(dt) {
  const ship = state.ship;
  const thrust = input.thrustingVector();
  const braking = input.braking();
  ship.thrusting = false;
  ship.braking = braking;

  if (thrust.active && state.fuel > 0) {
    ship.vx += thrust.x * SHIP_THRUST * dt;
    ship.vy += thrust.y * SHIP_THRUST * dt;
    ship.angle = Math.atan2(thrust.y, thrust.x);
    ship.thrusting = true;
    state.fuel = Math.max(0, state.fuel - FUEL_THRUST_RATE * dt);
  } else {
    const spd = Math.hypot(ship.vx, ship.vy);
    if (spd > 8) ship.angle = Math.atan2(ship.vy, ship.vx);
    if (state.fuel > 0) state.fuel = Math.max(0, state.fuel - FUEL_DRIFT_RATE * dt);
  }

  const damp = braking ? SHIP_BRAKE : SHIP_DAMP;
  const keep = Math.exp(-damp * dt);
  ship.vx *= keep;
  ship.vy *= keep;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx *= SHIP_MAX_SPEED / speed;
    ship.vy *= SHIP_MAX_SPEED / speed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < ship.r) {
    ship.x = ship.r;
    ship.vx = Math.abs(ship.vx) * 0.4;
  } else if (ship.x > WORLD_W - ship.r) {
    ship.x = WORLD_W - ship.r;
    ship.vx = -Math.abs(ship.vx) * 0.4;
  }
  if (ship.y < ship.r) {
    ship.y = ship.r;
    ship.vy = Math.abs(ship.vy) * 0.4;
  } else if (ship.y > WORLD_H - ship.r) {
    ship.y = WORLD_H - ship.r;
    ship.vy = -Math.abs(ship.vy) * 0.4;
  }

  if (ship.invuln > 0) ship.invuln -= dt;
  tickMotion(state.world, dt);

  for (const a of state.world.asteroids) {
    if (ship.invuln > 0) break;
    if (dist(ship, a) < ship.r + a.r) {
      hitAsteroid(a);
      break;
    }
  }

  for (const c of state.world.caches) {
    if (c.taken) continue;
    if (dist(ship, c) < ship.r + CACHE_RADIUS) {
      c.taken = true;
      state.fuel = Math.min(FUEL_MAX, state.fuel + FUEL_CACHE_RESTORE);
      addFloater(c.x, c.y, `FUEL +${FUEL_CACHE_RESTORE}`, "#ffe27a");
      playPickup();
      announce("Fuel cache recovered.");
    }
  }

  for (const p of state.world.planets) {
    const d = dist(ship, p);
    if (d < p.r + ship.r * 0.4) {
      const nx = (ship.x - p.x) / Math.max(d, 0.001);
      const ny = (ship.y - p.y) / Math.max(d, 0.001);
      ship.x = p.x + nx * (p.r + ship.r * 0.4);
      ship.y = p.y + ny * (p.r + ship.r * 0.4);
      ship.vx *= 0.7;
      ship.vy *= 0.7;
    }
  }

  const near = state.world.planets.find((p) => !p.surveyed && dist(ship, p) <= p.scanR);
  if (near) {
    if (!state.scan || state.scan.planet !== near) {
      state.scan = { planet: near, progress: 0, ticking: false };
    }
    if (input.scanning()) {
      if (state.scan.progress === 0) playScanSweep();
      state.scan.progress = Math.min(1, state.scan.progress + dt / SCAN_HOLD);
      if (!state.scan.ticking && state.scan.progress > 0.08 && state.scan.progress < 1) {
        playScanTick();
        state.scan.ticking = true;
      }
      if (state.scan.progress >= 1) completeScan(near);
    } else {
      state.scan.progress = Math.max(0, state.scan.progress - dt * 0.7);
      state.scan.ticking = false;
    }
  } else if (state.scan) {
    state.scan.progress = Math.max(0, state.scan.progress - dt * 0.9);
    if (state.scan.progress <= 0) state.scan = null;
  }

  if (state.fuel <= 0) {
    state.fuel = 0;
    state.fuelEmptyTime += dt;
    if (state.fuelEmptyTime >= FUEL_EMPTY_GRACE) {
      state.mode = "lost";
      state.loseReason = "fuel";
      setTitle("lost");
      playLose();
      announce("Expedition lost. Fuel exhausted.");
    }
  } else {
    state.fuelEmptyTime = 0;
  }

  state.playTime += dt;
  state.simTime += dt;
  state.hull = Math.min(HULL_MAX, state.hull);

  for (const f of state.floaters) f.life -= dt * 0.8;
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const p of state.pulses) {
    p.life -= dt * 0.7;
    p.r += dt * 90;
  }
  state.pulses = state.pulses.filter((p) => p.life > 0);
}

function handleGlobalInput() {
  if (input.consume("KeyM")) {
    startAudio();
    toggleMute();
    state.muted = isMuted();
  }

  if (state.mode === "title") {
    const go = input.consume("Enter") || input.consumeClick();
    if (go) {
      startAudio();
      playUi();
      state.mode = "play";
      setTitle("play");
      announce("Survey underway. Scan all twelve planets.");
    }
    return;
  }

  if (state.mode === "won" || state.mode === "lost") {
    if (input.consume("Enter")) {
      startAudio();
      playUi();
      const nextSeed = (state.seed + 1) >>> 0;
      state = createState(nextSeed, "play");
      setTitle("play");
      announce("New sector. Survey underway.");
    }
    input.consumeClick();
    return;
  }

  if (state.mode === "paused") {
    if (input.consume("KeyP")) {
      state.mode = "play";
      setTitle("play");
    }
    input.consumeClick();
    return;
  }

  if (state.mode === "play") {
    if (input.consume("KeyP")) {
      state.mode = "paused";
      setTitle("paused");
      return;
    }
    if (input.consumeClick()) {
      startAudio();
      const w = viewToWorld(input.mouse.x, input.mouse.y, state.ship);
      const planet = planetAt(w.x, w.y);
      if (planet) {
        state.navTarget = { x: planet.x, y: planet.y, name: planet.name, planetId: planet.id };
        announce(`Nav lock ${planet.name}.`);
      } else {
        state.navTarget = { x: w.x, y: w.y, name: "MARK", planetId: -1 };
      }
    }
  }
}

function fitCanvas() {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(w / VIEW_W, 0, 0, h / VIEW_H, 0, 0);
  ctx.imageSmoothingEnabled = true;
  return ctx;
}

if (shotKind) {
  state.shot = true;
  applyShot(shotKind, state);
  state.muted = true;
  setTitle(state.mode);
}

setTitle(state.mode);

let acc = 0;
let last = 0;
let hasLast = false;

function frame(now) {
  const ctx = fitCanvas();
  if (state.shot) {
    render(ctx, state);
    requestAnimationFrame(frame);
    return;
  }
  handleGlobalInput();
  state.muted = isMuted();

  const ms = now * 0.001;
  if (!hasLast) {
    last = ms;
    hasLast = true;
  }
  let delta = ms - last;
  last = ms;
  if (delta > MAX_FRAME_DT) delta = MAX_FRAME_DT;

  if (state.mode === "title") {
    state.simTime += delta;
  } else if (state.mode === "play") {
    acc += delta;
    while (acc >= FIXED_DT) {
      update(FIXED_DT);
      acc -= FIXED_DT;
    }
  } else {
    acc = 0;
  }

  render(ctx, state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
