import {
  ASTEROID_MAX_R,
  ASTEROID_MIN_R,
  ASTEROIDS_PER_BELT,
  BELT_COUNT,
  CACHE_COUNT,
  CACHE_RADIUS,
  PLANET_COUNT,
  SCAN_RING_PAD,
  SCAN_RING_SCALE,
  STAR_COUNTS,
  STAR_PARALLAX,
  WORLD_H,
  WORLD_W,
} from "./config.js";
import {
  ATMOSPHERES,
  CLASS_NOTES,
  FINDS,
  GENERIC_FINDS,
  SIGNALS,
  makePlanetName,
  mulberry32,
  rngChance,
  rngInt,
  rngPick,
  rngRange,
  rngShuffle,
} from "./random.js";

export const PLANET_CLASSES = [
  { id: "rocky", name: "Rocky World", rarity: "common", dataMin: 70, dataMax: 110, hue: [18, 38] },
  { id: "desert", name: "Desert World", rarity: "common", dataMin: 75, dataMax: 118, hue: [26, 46] },
  { id: "ocean", name: "Ocean World", rarity: "common", dataMin: 82, dataMax: 124, hue: [188, 218] },
  { id: "ice", name: "Ice World", rarity: "uncommon", dataMin: 130, dataMax: 182, hue: [186, 210] },
  { id: "volcanic", name: "Volcanic World", rarity: "uncommon", dataMin: 138, dataMax: 192, hue: [6, 22] },
  { id: "garden", name: "Garden World", rarity: "uncommon", dataMin: 148, dataMax: 204, hue: [108, 146] },
  { id: "ash", name: "Ash World", rarity: "uncommon", dataMin: 120, dataMax: 172, hue: [0, 18] },
  { id: "fungal", name: "Fungal World", rarity: "rare", dataMin: 210, dataMax: 278, hue: [278, 322] },
  { id: "crystal", name: "Crystal World", rarity: "rare", dataMin: 222, dataMax: 304, hue: [248, 292] },
  { id: "storm", name: "Storm World", rarity: "rare", dataMin: 198, dataMax: 268, hue: [42, 68] },
  { id: "glass", name: "Glass Sea", rarity: "rare", dataMin: 228, dataMax: 312, hue: [158, 186] },
  { id: "relic", name: "Relic World", rarity: "legendary", dataMin: 320, dataMax: 440, hue: [168, 196] },
];

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function asteroidShape(rng, radius) {
  const n = rngInt(rng, 6, 10);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rngRange(rng, -0.22, 0.22);
    const rr = radius * rngRange(rng, 0.7, 1.18);
    pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
  }
  return pts;
}

function classDeck(rng) {
  const commons = PLANET_CLASSES.filter((c) => c.rarity === "common");
  const uncommons = PLANET_CLASSES.filter((c) => c.rarity === "uncommon");
  const rares = PLANET_CLASSES.filter((c) => c.rarity === "rare");
  const legends = PLANET_CLASSES.filter((c) => c.rarity === "legendary");
  const deck = [];
  for (let i = 0; i < 4; i++) deck.push(rngPick(rng, commons));
  for (let i = 0; i < 4; i++) deck.push(rngPick(rng, uncommons));
  for (let i = 0; i < 3; i++) deck.push(rngPick(rng, rares));
  deck.push(rngPick(rng, legends));
  return rngShuffle(rng, deck);
}

export function makeDiscovery(rng, planet) {
  const finds = FINDS[planet.classId] || GENERIC_FINDS;
  const find = rngPick(rng, finds);
  const atmosphere = rngPick(rng, ATMOSPHERES);
  const note = CLASS_NOTES[planet.classId] || "";
  const signal = rngPick(rng, SIGNALS);
  return {
    name: planet.name,
    className: planet.className,
    rarity: planet.rarity,
    atmosphere,
    find: find.trim(),
    note,
    signal,
    data: planet.dataValue,
    hue: planet.hue,
  };
}

function makePlanet(rng, id, cls, others) {
  const r = rngRange(rng, 26, 58);
  const scanR = r * SCAN_RING_SCALE + SCAN_RING_PAD;
  let x = WORLD_W * 0.5;
  let y = WORLD_H * 0.5;
  for (let tries = 0; tries < 90; tries++) {
    x = rngRange(rng, 200, WORLD_W - 200);
    y = rngRange(rng, 180, WORLD_H - 180);
    const ok = others.every((p) => dist(p, { x, y }) > p.scanR + scanR + 36);
    if (ok) break;
  }
  const hue = rngRange(rng, cls.hue[0], cls.hue[1]);
  const bands = rngInt(rng, 2, 6);
  const hasRings = cls.id === "relic" || cls.id === "crystal" || rngChance(rng, 0.22);
  const craters = [];
  const craterCount = cls.id === "rocky" || cls.id === "ash" ? rngInt(rng, 4, 8) : rngInt(rng, 1, 4);
  for (let i = 0; i < craterCount; i++) {
    craters.push({
      ox: rngRange(rng, -0.55, 0.55),
      oy: rngRange(rng, -0.55, 0.55),
      rr: rngRange(rng, 0.08, 0.22),
    });
  }
  const planet = {
    id,
    x,
    y,
    r,
    scanR,
    classId: cls.id,
    className: cls.name,
    rarity: cls.rarity,
    hue,
    sat: rngRange(rng, 38, 62),
    light: rngRange(rng, 38, 56),
    bands,
    bandTilt: rngRange(rng, -0.45, 0.45),
    hasRings,
    ringTilt: rngRange(rng, 0.22, 0.55),
    ringHue: hue + rngRange(rng, -18, 28),
    craters,
    spin: rngRange(rng, 0.04, 0.16) * (rngChance(rng, 0.5) ? 1 : -1),
    phase: rngRange(rng, 0, Math.PI * 2),
    cityLights: cls.id === "relic" || (cls.id === "garden" && rngChance(rng, 0.35)),
    sparkle: cls.id === "crystal" || cls.id === "glass" || cls.id === "ice",
    surveyed: false,
    name: makePlanetName(rng),
    dataValue: rngInt(rng, cls.dataMin, cls.dataMax),
  };
  planet.discovery = makeDiscovery(rng, planet);
  planet.discovery.data = planet.dataValue;
  return planet;
}

function makeBelts(rng, planets) {
  const asteroids = [];
  for (let b = 0; b < BELT_COUNT; b++) {
    let cx = rngRange(rng, 420, WORLD_W - 420);
    let cy = rngRange(rng, 360, WORLD_H - 360);
    for (let tries = 0; tries < 24; tries++) {
      cx = rngRange(rng, 420, WORLD_W - 420);
      cy = rngRange(rng, 360, WORLD_H - 360);
      if (planets.every((p) => dist(p, { x: cx, y: cy }) > p.r + 160)) break;
    }
    const br = rngRange(rng, 170, 310);
    const count = rngInt(rng, ASTEROIDS_PER_BELT[0], ASTEROIDS_PER_BELT[1]);
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = br * rngRange(rng, 0.62, 1.18);
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) continue;
      const r = rngRange(rng, ASTEROID_MIN_R, ASTEROID_MAX_R);
      const spd = rngRange(rng, 16, 48);
      asteroids.push({
        x,
        y,
        r,
        vx: -Math.sin(ang) * spd + rngRange(rng, -10, 10),
        vy: Math.cos(ang) * spd + rngRange(rng, -10, 10),
        rot: rngRange(rng, 0, Math.PI * 2),
        rotSpeed: rngRange(rng, -1.4, 1.4),
        verts: asteroidShape(rng, r),
        shade: rngRange(rng, 0.42, 0.72),
      });
    }
  }
  const extras = rngInt(rng, 4, 8);
  for (let i = 0; i < extras; i++) {
    const r = rngRange(rng, ASTEROID_MIN_R, ASTEROID_MAX_R);
    asteroids.push({
      x: rngRange(rng, 80, WORLD_W - 80),
      y: rngRange(rng, 80, WORLD_H - 80),
      r,
      vx: rngRange(rng, -40, 40),
      vy: rngRange(rng, -40, 40),
      rot: rngRange(rng, 0, Math.PI * 2),
      rotSpeed: rngRange(rng, -1.2, 1.2),
      verts: asteroidShape(rng, r),
      shade: rngRange(rng, 0.4, 0.7),
    });
  }
  return asteroids;
}

function makeCaches(rng, planets, asteroids) {
  const caches = [];
  for (let i = 0; i < CACHE_COUNT; i++) {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 60; tries++) {
      if (i < 3 && asteroids.length > 0) {
        const a = rngPick(rng, asteroids);
        const ang = rngRange(rng, 0, Math.PI * 2);
        x = a.x + Math.cos(ang) * rngRange(rng, 36, 90);
        y = a.y + Math.sin(ang) * rngRange(rng, 36, 90);
      } else {
        x = rngRange(rng, 140, WORLD_W - 140);
        y = rngRange(rng, 140, WORLD_H - 140);
      }
      const inWorld = x > 120 && y > 120 && x < WORLD_W - 120 && y < WORLD_H - 120;
      const farPlanet = planets.every((p) => dist(p, { x, y }) > p.scanR + 50);
      const farCache = caches.every((c) => dist(c, { x, y }) > 180);
      if (inWorld && farPlanet && farCache) break;
    }
    caches.push({
      id: i,
      x,
      y,
      r: CACHE_RADIUS,
      vx: rngRange(rng, -12, 12),
      vy: rngRange(rng, -12, 12),
      taken: false,
      phase: rngRange(rng, 0, Math.PI * 2),
    });
  }
  return caches;
}

function makeStars(rng) {
  const layers = [];
  for (let i = 0; i < STAR_COUNTS.length; i++) {
    const stars = [];
    const count = STAR_COUNTS[i];
    for (let s = 0; s < count; s++) {
      stars.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        s: rngRange(rng, 0.5, 1.4 + i * 0.7),
        a: rngRange(rng, 0.25, 0.95),
        tw: rngRange(rng, 0, Math.PI * 2),
        hue: rngChance(rng, 0.18) ? rngRange(rng, 190, 230) : rngChance(rng, 0.12) ? rngRange(rng, 28, 50) : 210,
      });
    }
    layers.push({ parallax: STAR_PARALLAX[i], stars });
  }
  return layers;
}

function makeNebulae(rng) {
  const n = rngInt(rng, 4, 7);
  const blobs = [];
  for (let i = 0; i < n; i++) {
    blobs.push({
      x: rngRange(rng, 200, WORLD_W - 200),
      y: rngRange(rng, 160, WORLD_H - 160),
      r: rngRange(rng, 220, 520),
      hue: rngPick(rng, [210, 265, 175, 320, 28]),
      a: rngRange(rng, 0.05, 0.13),
    });
  }
  return blobs;
}

function findSpawn(rng, planets, asteroids) {
  for (let i = 0; i < 50; i++) {
    const x = rngRange(rng, 240, WORLD_W - 240);
    const y = rngRange(rng, 220, WORLD_H - 220);
    const clearP = planets.every((p) => dist(p, { x, y }) > p.scanR + 70);
    const clearA = asteroids.every((a) => dist(a, { x, y }) > 90);
    if (clearP && clearA) return { x, y };
  }
  return { x: 420, y: WORLD_H * 0.5 };
}

export function createWorld(seed) {
  const rng = mulberry32(seed >>> 0);
  const deck = classDeck(rng);
  const planets = [];
  for (let i = 0; i < PLANET_COUNT; i++) {
    planets.push(makePlanet(rng, i, deck[i % deck.length], planets));
  }
  const asteroids = makeBelts(rng, planets);
  const caches = makeCaches(rng, planets, asteroids);
  const stars = makeStars(rng);
  const nebulae = makeNebulae(rng);
  const spawn = findSpawn(rng, planets, asteroids);
  return { seed, planets, asteroids, caches, stars, nebulae, spawn };
}

export function tickMotion(world, dt) {
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotSpeed * dt;
    if (a.x < a.r) {
      a.x = a.r;
      a.vx = Math.abs(a.vx);
    } else if (a.x > WORLD_W - a.r) {
      a.x = WORLD_W - a.r;
      a.vx = -Math.abs(a.vx);
    }
    if (a.y < a.r) {
      a.y = a.r;
      a.vy = Math.abs(a.vy);
    } else if (a.y > WORLD_H - a.r) {
      a.y = WORLD_H - a.r;
      a.vy = -Math.abs(a.vy);
    }
  }
  for (const c of world.caches) {
    if (c.taken) continue;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.x < 80 || c.x > WORLD_W - 80) c.vx *= -1;
    if (c.y < 80 || c.y > WORLD_H - 80) c.vy *= -1;
  }
}

export function cameraFromShip(ship) {
  return {
    x: clamp(ship.x, VIEW_HALF_W, WORLD_W - VIEW_HALF_W),
    y: clamp(ship.y, VIEW_HALF_H, WORLD_H - VIEW_HALF_H),
  };
}

const VIEW_HALF_W = 640;
const VIEW_HALF_H = 360;

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export { dist };
