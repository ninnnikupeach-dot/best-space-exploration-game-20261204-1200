import { FIXED_DT, SHOT_MOTION_STEPS } from "./config.js";
import { tickMotion } from "./world.js";

function completePlanet(state, planet) {
  if (planet.surveyed) return;
  planet.surveyed = true;
  state.surveyed += 1;
  state.data += planet.dataValue;
  state.log.push({ ...planet.discovery });
}

function placeNearPlanet(ship, planet, angle, distScale) {
  const d = planet.scanR * distScale;
  ship.x = planet.x + Math.cos(angle) * d;
  ship.y = planet.y + Math.sin(angle) * d;
  ship.vx = Math.cos(angle + 0.4) * 18;
  ship.vy = Math.sin(angle + 0.4) * 12;
  ship.angle = angle + 0.15;
  ship.thrusting = false;
  ship.braking = false;
}

export function applyShot(kind, state) {
  const planets = state.world.planets;
  for (let i = 0; i < SHOT_MOTION_STEPS; i++) tickMotion(state.world, FIXED_DT);
  state.simTime = SHOT_MOTION_STEPS * FIXED_DT;

  if (kind === "start") {
    const ringed = planets.find((p) => p.hasRings) || planets[2] || planets[0];
    placeNearPlanet(state.ship, ringed, -0.35, 2.4);
    state.ship.thrusting = true;
    state.mode = "title";
    state.navTarget = {
      x: ringed.x,
      y: ringed.y,
      name: ringed.name,
      planetId: ringed.id,
    };
    return;
  }

  if (kind === "play") {
    for (let i = 0; i < 5; i++) completePlanet(state, planets[i]);
    const sixth = planets[5];
    placeNearPlanet(state.ship, sixth, Math.PI, 0.55);
    state.fuel = 63;
    state.hull = 88;
    state.playTime = 312;
    const mark = planets[8] || planets[6];
    state.navTarget = {
      x: mark.x,
      y: mark.y,
      name: mark.name,
      planetId: mark.id,
    };
    state.scan = { planet: sixth, progress: 0, ticking: false };
    state.mode = "play";
    return;
  }

  if (kind === "end") {
    for (const p of planets) completePlanet(state, p);
    state.fuel = 27;
    state.hull = 61;
    state.playTime = 548;
    state.mode = "won";
    const last = planets[planets.length - 1];
    placeNearPlanet(state.ship, last, 0.8, 1.6);
  }
}
