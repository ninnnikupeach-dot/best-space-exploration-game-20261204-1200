import {
  COLORS,
  FONT,
  VIEW_H,
  VIEW_W,
  WORLD_H,
  WORLD_W,
} from "./config.js";
import { cameraFromShip } from "./world.js";

function hsla(h, s, l, a = 1) {
  return `hsla(${h}, ${s}%, ${l}%, ${a})`;
}

function wrapText(ctx, text, maxW) {
  const words = String(text).split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function onScreen(x, y, r) {
  return x > -r && y > -r && x < VIEW_W + r && y < VIEW_H + r;
}

function drawRounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function worldToView(wx, wy, cam) {
  return { x: wx - cam.x + VIEW_W / 2, y: wy - cam.y + VIEW_H / 2 };
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawStars(ctx, world, cam, t) {
  for (const layer of world.stars) {
    const px = cam.x * layer.parallax;
    const py = cam.y * layer.parallax;
    for (const star of layer.stars) {
      const sx = (((star.x - px) % VIEW_W) + VIEW_W) % VIEW_W;
      const sy = (((star.y - py) % VIEW_H) + VIEW_H) % VIEW_H;
      const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + star.tw);
      ctx.fillStyle = hsla(star.hue, 42, 90, star.a * tw);
      const s = star.s;
      ctx.fillRect(sx, sy, s, s);
      if (s > 1.6) {
        ctx.fillStyle = hsla(star.hue, 30, 96, star.a * tw * 0.35);
        ctx.fillRect(sx - 1.2, sy + s * 0.3, s + 2.4, 0.7);
        ctx.fillRect(sx + s * 0.3, sy - 1.2, 0.7, s + 2.4);
      }
    }
  }
}

function drawNebulae(ctx, world, cam) {
  for (const n of world.nebulae) {
    const p = worldToView(n.x, n.y, cam);
    if (!onScreen(p.x, p.y, n.r)) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, n.r);
    g.addColorStop(0, hsla(n.hue, 55, 48, n.a));
    g.addColorStop(0.55, hsla(n.hue + 20, 40, 32, n.a * 0.45));
    g.addColorStop(1, hsla(n.hue, 30, 20, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanet(ctx, planet, cam, t) {
  const p = worldToView(planet.x, planet.y, cam);
  if (!onScreen(p.x, p.y, planet.scanR + 40)) return;

  const hue = planet.surveyed ? (planet.hue + 28) % 360 : planet.hue;
  const sat = planet.surveyed ? planet.sat * 0.72 : planet.sat;

  const glow = ctx.createRadialGradient(p.x, p.y, planet.r * 0.2, p.x, p.y, planet.scanR);
  glow.addColorStop(0, hsla(hue, sat, 55, 0.28));
  glow.addColorStop(0.45, hsla(hue, sat, 45, 0.1));
  glow.addColorStop(1, hsla(hue, sat, 40, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.scanR, 0, Math.PI * 2);
  ctx.fill();

  if (planet.hasRings) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(planet.bandTilt * 0.35);
    ctx.scale(1, planet.ringTilt);
    ctx.strokeStyle = hsla(planet.ringHue, 40, 70, 0.28);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.r * 1.85, planet.r * 1.85, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.r, 0, Math.PI * 2);
  ctx.clip();

  const body = ctx.createRadialGradient(
    p.x - planet.r * 0.35,
    p.y - planet.r * 0.4,
    planet.r * 0.12,
    p.x,
    p.y,
    planet.r,
  );
  body.addColorStop(0, hsla(hue, sat, planet.light + 18, 1));
  body.addColorStop(0.45, hsla(hue, sat, planet.light, 1));
  body.addColorStop(1, hsla(hue, sat + 8, planet.light - 22, 1));
  ctx.fillStyle = body;
  ctx.fillRect(p.x - planet.r, p.y - planet.r, planet.r * 2, planet.r * 2);

  ctx.translate(p.x, p.y);
  ctx.rotate(planet.bandTilt + t * planet.spin * 0.15);
  if (planet.classId === "ocean" || planet.classId === "storm" || planet.classId === "gas" || planet.classId === "ice") {
    for (let i = 0; i < planet.bands; i++) {
      const yy = -planet.r + (i + 0.5) * ((planet.r * 2) / planet.bands);
      ctx.fillStyle = hsla(hue + (i % 2 === 0 ? 8 : -6), sat, planet.light + (i % 2 === 0 ? 6 : -8), 0.28);
      ctx.fillRect(-planet.r, yy - planet.r * 0.08, planet.r * 2, planet.r * 0.16);
    }
  }
  if (planet.classId === "garden" || planet.classId === "fungal") {
    for (let i = 0; i < 7; i++) {
      const ox = Math.cos(i * 1.7 + planet.phase) * planet.r * 0.45;
      const oy = Math.sin(i * 1.3 + planet.phase) * planet.r * 0.4;
      ctx.fillStyle = hsla(hue + i * 6, sat + 10, planet.light - 6, 0.35);
      ctx.beginPath();
      ctx.arc(ox, oy, planet.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const c of planet.craters) {
    ctx.fillStyle = hsla(hue, sat, planet.light - 18, 0.4);
    ctx.beginPath();
    ctx.arc(c.ox * planet.r, c.oy * planet.r, c.rr * planet.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (planet.classId === "ice") {
    ctx.fillStyle = hsla(hue, 20, 88, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, -planet.r * 0.72, planet.r * 0.55, planet.r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const shade = ctx.createRadialGradient(
    p.x + planet.r * 0.45,
    p.y + planet.r * 0.5,
    planet.r * 0.1,
    p.x,
    p.y,
    planet.r * 1.05,
  );
  shade.addColorStop(0, "rgba(4, 8, 18, 0)");
  shade.addColorStop(1, "rgba(4, 8, 18, 0.42)");
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.r, 0, Math.PI * 2);
  ctx.fill();

  if (planet.cityLights) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, planet.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "rgba(255, 210, 120, 0.55)";
    for (let i = 0; i < 14; i++) {
      const a = planet.phase + i * 0.7;
      const rr = planet.r * (0.18 + (i % 5) * 0.12);
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i);
      ctx.fillRect(p.x + Math.cos(a) * rr - 1, p.y + Math.sin(a) * rr * 0.7 - 1, 2, 2);
    }
    ctx.restore();
  }
  if (planet.sparkle) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, planet.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const a = planet.phase + i * 1.047 + t * 0.4;
      const rr = planet.r * 0.45;
      const sx = p.x + Math.cos(a) * rr;
      const sy = p.y + Math.sin(a) * rr * 0.8;
      ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 3 + i));
      ctx.beginPath();
      ctx.moveTo(sx - 3, sy);
      ctx.lineTo(sx + 3, sy);
      ctx.moveTo(sx, sy - 3);
      ctx.lineTo(sx, sy + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.strokeStyle = hsla(hue, 50, 82, 0.55);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.r + 1.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = hsla(hue, 40, 80, 0.2);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.r + 4, 0, Math.PI * 2);
  ctx.stroke();

  if (planet.hasRings) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(planet.bandTilt * 0.35);
    ctx.scale(1, planet.ringTilt);
    ctx.strokeStyle = hsla(planet.ringHue, 45, 78, 0.55);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.r * 1.85, planet.r * 1.85, 0, 0, Math.PI);
    ctx.stroke();
    ctx.strokeStyle = hsla(planet.ringHue, 30, 60, 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.r * 1.55, planet.r * 1.55, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + planet.phase));
  ctx.save();
  ctx.strokeStyle = planet.surveyed ? hsla(160, 60, 70, 0.55) : hsla(hue, 50, 70, 0.35 + pulse * 0.25);
  ctx.lineWidth = 1.4;
  ctx.setLineDash([6, 8]);
  ctx.lineDashOffset = -t * 18;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.scanR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  if (planet.surveyed) {
    ctx.fillStyle = COLORS.surveyed;
    ctx.beginPath();
    ctx.arc(p.x + planet.r * 0.62, p.y - planet.r * 0.62, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#072018";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + planet.r * 0.62 - 4, p.y - planet.r * 0.62);
    ctx.lineTo(p.x + planet.r * 0.62 - 1, p.y - planet.r * 0.62 + 3.5);
    ctx.lineTo(p.x + planet.r * 0.62 + 5, p.y - planet.r * 0.62 - 4);
    ctx.stroke();
  }
}

function drawAsteroid(ctx, a, cam) {
  const p = worldToView(a.x, a.y, cam);
  if (!onScreen(p.x, p.y, a.r + 8)) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  ctx.moveTo(a.verts[0].x, a.verts[0].y);
  for (let i = 1; i < a.verts.length; i++) ctx.lineTo(a.verts[i].x, a.verts[i].y);
  ctx.closePath();
  ctx.fillStyle = `rgba(${90 + a.shade * 40}, ${82 + a.shade * 30}, ${74 + a.shade * 20}, 1)`;
  ctx.fill();
  ctx.strokeStyle = "rgba(20, 16, 14, 0.7)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 230, 200, 0.12)";
  ctx.beginPath();
  ctx.arc(-a.r * 0.25, -a.r * 0.25, a.r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCache(ctx, c, cam, t) {
  if (c.taken) return;
  const p = worldToView(c.x, c.y, cam);
  if (!onScreen(p.x, p.y, 40)) return;
  const bob = Math.sin(t * 2.4 + c.phase) * 3;
  const y = p.y + bob;
  const glow = ctx.createRadialGradient(p.x, y, 2, p.x, y, 26);
  glow.addColorStop(0, "rgba(255, 226, 122, 0.55)");
  glow.addColorStop(1, "rgba(255, 226, 122, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(p.x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = COLORS.cache;
  ctx.fillRect(-8, -8, 16, 16);
  ctx.strokeStyle = "#7a5a10";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-8, -8, 16, 16);
  ctx.restore();
  ctx.fillStyle = "#3a2a08";
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("+", p.x, y + 0.5);
}

function drawShip(ctx, ship, cam, t) {
  const p = worldToView(ship.x, ship.y, cam);
  const blink = ship.invuln > 0 && Math.floor(t * 18) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  ctx.globalAlpha = blink ? 0.35 : 1;

  if (ship.thrusting) {
    const flick = 10 + Math.sin(t * 38) * 4;
    const flame = ctx.createLinearGradient(-18, 0, -18 - flick, 0);
    flame.addColorStop(0, "rgba(255, 240, 180, 0.95)");
    flame.addColorStop(0.45, "rgba(255, 150, 70, 0.8)");
    flame.addColorStop(1, "rgba(255, 80, 40, 0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.lineTo(-18 - flick, 0);
    ctx.lineTo(-16, 6);
    ctx.closePath();
    ctx.fill();
  }

  const lantern = ctx.createRadialGradient(16, 0, 1, 16, 0, 22);
  lantern.addColorStop(0, "rgba(255, 220, 120, 0.85)");
  lantern.addColorStop(1, "rgba(255, 220, 120, 0)");
  ctx.fillStyle = lantern;
  ctx.beginPath();
  ctx.arc(16, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(20, 40, 70, 0.85)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = COLORS.shipAccent;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(2, 4);
  ctx.lineTo(2, -4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#7ce0ff";
  ctx.beginPath();
  ctx.ellipse(4, 0, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#9aa8be";
  ctx.fillRect(-14, -3.5, 6, 7);
  ctx.restore();
}

function drawPulses(ctx, pulses, cam) {
  for (const pulse of pulses) {
    const p = worldToView(pulse.x, pulse.y, cam);
    ctx.strokeStyle = hsla(pulse.hue, 70, 70, pulse.life * 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pulse.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFloaters(ctx, floaters, cam) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 13px ${FONT}`;
  for (const f of floaters) {
    const p = worldToView(f.x, f.y, cam);
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, p.x, p.y - (1 - f.life) * 18);
  }
  ctx.globalAlpha = 1;
}

function edgePoint(x0, y0, x1, y1, m) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t = 1;
  if (dx !== 0 && x1 < m) t = Math.min(t, (m - x0) / dx);
  if (dx !== 0 && x1 > VIEW_W - m) t = Math.min(t, (VIEW_W - m - x0) / dx);
  if (dy !== 0 && y1 < m) t = Math.min(t, (m - y0) / dy);
  if (dy !== 0 && y1 > VIEW_H - m) t = Math.min(t, (VIEW_H - m - y0) / dy);
  t = Math.max(0, Math.min(1, t));
  return { x: x0 + dx * t, y: y0 + dy * t, ang: Math.atan2(dy, dx), t };
}

function drawNav(ctx, state, cam) {
  const target = state.navTarget;
  if (!target) return;
  const ship = worldToView(state.ship.x, state.ship.y, cam);
  const dest = worldToView(target.x, target.y, cam);
  const dist = Math.hypot(target.x - state.ship.x, target.y - state.ship.y);
  const edge = edgePoint(ship.x, ship.y, dest.x, dest.y, 42);
  ctx.save();
  if (edge.t < 0.995) {
    ctx.translate(edge.x, edge.y);
    ctx.rotate(edge.ang);
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, 9);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, -9);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-edge.ang);
    ctx.fillStyle = COLORS.text;
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const label = target.name ? target.name : "MARK";
    ctx.fillText(`${label}  ${Math.round(dist)} su`, 0, 16);
  } else {
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(dest.x, dest.y, 16, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, fill, dim) {
  drawRounded(ctx, x, y, w, h, 4);
  ctx.fillStyle = dim;
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, fw, h, 4);
    ctx.clip();
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, fw, h);
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.stroke();
}

function drawHUD(ctx, state) {
  const fuelFrac = state.fuel / 100;
  const hullFrac = state.hull / 100;
  ctx.save();
  ctx.fillStyle = COLORS.hud;
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 1;
  drawRounded(ctx, 16, 14, 520, 64, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = `700 11px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("FUEL", 32, 30);
  const fuelFill =
    fuelFrac < 0.22
      ? `rgba(255, 179, 92, ${0.7 + 0.3 * Math.sin(state.simTime * 6)})`
      : COLORS.fuel;
  bar(ctx, 72, 24, 180, 12, fuelFrac, fuelFill, COLORS.fuelDim);
  ctx.fillStyle = COLORS.text;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(String(Math.ceil(state.fuel)), 260, 30);

  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 11px ${FONT}`;
  ctx.fillText("HULL", 32, 54);
  bar(
    ctx,
    72,
    48,
    180,
    12,
    hullFrac,
    hullFrac < 0.28 ? COLORS.danger : COLORS.hull,
    COLORS.hullDim,
  );
  ctx.fillStyle = COLORS.text;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(String(Math.ceil(state.hull)), 260, 54);

  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText("DATA", 320, 30);
  ctx.fillStyle = COLORS.data;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(String(state.data), 320, 52);

  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText("SURVEYED", 410, 30);
  ctx.fillStyle = COLORS.accent2;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(`${state.surveyed}/12`, 410, 48);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i < state.surveyed ? COLORS.accent2 : "rgba(139, 151, 173, 0.35)";
    ctx.beginPath();
    ctx.arc(416 + i * 9, 64, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = COLORS.hud;
  drawRounded(ctx, VIEW_W - 210, 14, 194, 36, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.stroke();
  ctx.fillStyle = COLORS.dim;
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText(`SEED ${state.seed}`, VIEW_W - 196, 32);
  ctx.textAlign = "right";
  ctx.fillStyle = state.muted ? COLORS.warn : COLORS.accent;
  ctx.fillText(state.muted ? "MUTED" : "AUDIO", VIEW_W - 24, 32);

  drawLog(ctx, state);
  drawMinimap(ctx, state);
  ctx.restore();
}

function drawLog(ctx, state) {
  const entries = state.log.slice(-5).reverse();
  const h = 32 + (entries.length === 0 ? 28 : entries.length * 58);
  const x = 16;
  const y = VIEW_H - 18 - Math.max(h, 78);
  ctx.fillStyle = COLORS.logBg;
  ctx.strokeStyle = COLORS.hudEdge;
  drawRounded(ctx, x, y, 318, Math.max(h, 78), 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("DISCOVERY LOG", x + 12, y + 8);
  if (entries.length === 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = `400 12px ${FONT}`;
    ctx.fillText("Close a scan ring and hold E.", x + 12, y + 32);
    return;
  }
  let yy = y + 26;
  for (const e of entries) {
    ctx.fillStyle = hsla(e.hue, 55, 72, 1);
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(e.name, x + 12, yy);
    ctx.fillStyle = COLORS.accent2;
    ctx.font = `700 10px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText(`+${e.data}`, x + 306, yy);
    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.dim;
    ctx.font = `600 10px ${FONT}`;
    const rarity = (e.rarity || "logged").toUpperCase();
    ctx.fillText(`${e.className}  ·  ${rarity}`, x + 12, yy + 14);
    ctx.fillStyle = COLORS.text;
    ctx.font = `400 11px ${FONT}`;
    const lines = wrapText(ctx, e.find, 290);
    ctx.fillText(lines[0], x + 12, yy + 28);
    ctx.fillStyle = COLORS.mute;
    ctx.font = `400 10px ${FONT}`;
    ctx.fillText(e.atmosphere, x + 12, yy + 42);
    yy += 58;
  }
}

function drawMinimap(ctx, state) {
  const w = 176;
  const h = 132;
  const x = VIEW_W - 16 - w;
  const y = VIEW_H - 16 - h;
  ctx.fillStyle = "rgba(5, 9, 20, 0.82)";
  ctx.strokeStyle = COLORS.hudEdge;
  drawRounded(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 10px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("SECTOR", x + 10, y + 8);

  const mx = x + 10;
  const my = y + 24;
  const mw = w - 20;
  const mh = h - 36;
  ctx.fillStyle = "rgba(12, 18, 36, 0.9)";
  ctx.fillRect(mx, my, mw, mh);
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  const cam = cameraFromShip(state.ship);
  ctx.strokeStyle = "rgba(124, 224, 255, 0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(
    mx + (cam.x - VIEW_W / 2) * sx,
    my + (cam.y - VIEW_H / 2) * sy,
    VIEW_W * sx,
    VIEW_H * sy,
  );
  for (const p of state.world.planets) {
    ctx.fillStyle = p.surveyed ? COLORS.surveyed : hsla(p.hue, 55, 62, 0.95);
    ctx.beginPath();
    ctx.arc(mx + p.x * sx, my + p.y * sy, p.surveyed ? 3.2 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const c of state.world.caches) {
    if (c.taken) continue;
    ctx.fillStyle = COLORS.cache;
    ctx.fillRect(mx + c.x * sx - 1.5, my + c.y * sy - 1.5, 3, 3);
  }
  const ship = state.ship;
  ctx.save();
  ctx.translate(mx + ship.x * sx, my + ship.y * sy);
  ctx.rotate(ship.angle);
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-4, 3.5);
  ctx.lineTo(-4, -3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (state.navTarget) {
    ctx.strokeStyle = "rgba(124, 224, 255, 0.45)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(mx + ship.x * sx, my + ship.y * sy);
    ctx.lineTo(mx + state.navTarget.x * sx, my + state.navTarget.y * sy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(mx + state.navTarget.x * sx, my + state.navTarget.y * sy, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanPrompt(ctx, state, cam) {
  const scan = state.scan;
  if (!scan || !scan.planet) return;
  const planet = scan.planet;
  const p = worldToView(planet.x, planet.y, cam);
  const hold = scan.progress;
  ctx.save();
  ctx.strokeStyle = "rgba(8, 14, 28, 0.55)";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.r + 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.r + 18, -Math.PI / 2, -Math.PI / 2 + hold * Math.PI * 2);
  ctx.stroke();

  const ship = worldToView(state.ship.x, state.ship.y, cam);
  ctx.fillStyle = "rgba(6, 10, 22, 0.82)";
  drawRounded(ctx, ship.x - 92, ship.y + 28, 184, 28, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = hold > 0 ? `SCANNING  ${Math.round(hold * 100)}%` : "HOLD E TO SCAN";
  ctx.fillText(label, ship.x, ship.y + 42);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = "rgba(4, 8, 16, 0.42)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panelW = 640;
  const panelH = 470;
  const x = (VIEW_W - panelW) / 2;
  const y = (VIEW_H - panelH) / 2;
  ctx.fillStyle = "rgba(6, 10, 22, 0.88)";
  ctx.strokeStyle = COLORS.hudEdge;
  drawRounded(ctx, x, y, panelW, panelH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.accent;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText("SECTOR SURVEY PROTOCOL", VIEW_W / 2, y + 48);
  ctx.fillStyle = COLORS.title;
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText("DRIFTLINE SURVEY", VIEW_W / 2, y + 108);
  ctx.fillStyle = COLORS.shipAccent;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText("Pilot SV Lantern. Chart every world before the tanks run dry.", VIEW_W / 2, y + 148);

  const controls = [
    ["WASD / Arrows", "Thrust (inertia)"],
    ["Shift", "Brake"],
    ["E  (hold)", "Scan a planet"],
    ["Click", "Set nav target"],
    ["M / P", "Mute / Pause"],
  ];
  ctx.textAlign = "left";
  let yy = y + 196;
  for (const [k, v] of controls) {
    ctx.fillStyle = COLORS.accent;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(k, x + 88, yy);
    ctx.fillStyle = COLORS.text;
    ctx.font = `400 14px ${FONT}`;
    ctx.fillText(v, x + 280, yy);
    yy += 28;
  }

  const blink = 0.55 + 0.45 * Math.sin(state.simTime * 3);
  ctx.textAlign = "center";
  ctx.fillStyle = `rgba(232, 238, 248, ${blink})`;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText("Press Enter to launch", VIEW_W / 2, y + panelH - 42);
}

function drawEnd(ctx, state) {
  const won = state.mode === "won";
  ctx.fillStyle = "rgba(4, 8, 16, 0.62)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panelW = 980;
  const panelH = 620;
  const x = (VIEW_W - panelW) / 2;
  const y = (VIEW_H - panelH) / 2;
  ctx.fillStyle = "rgba(6, 10, 22, 0.92)";
  ctx.strokeStyle = won ? "rgba(201, 243, 106, 0.4)" : "rgba(255, 107, 122, 0.4)";
  drawRounded(ctx, x, y, panelW, panelH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = won ? COLORS.accent2 : COLORS.danger;
  ctx.font = `800 36px ${FONT}`;
  ctx.fillText(won ? "EXPEDITION COMPLETE" : "EXPEDITION LOST", VIEW_W / 2, y + 52);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `400 15px ${FONT}`;
  const line = won
    ? "All twelve worlds of the sector are logged. The lantern holds."
    : state.loseReason === "hull"
      ? "Hull breached among the belts. The survey ends here."
      : "Tanks dry. SV Lantern drifts dark.";
  ctx.fillText(line, VIEW_W / 2, y + 86);

  const stats = [
    ["DATA", String(state.data)],
    ["FUEL", String(Math.max(0, Math.ceil(state.fuel)))],
    ["HULL", String(Math.max(0, Math.ceil(state.hull)))],
    ["TIME", formatTime(state.playTime)],
    ["SURVEYED", `${state.surveyed}/12`],
  ];
  stats.forEach((pair, i) => {
    const sx = x + 70 + i * 180;
    ctx.fillStyle = COLORS.dim;
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(pair[0], sx, y + 128);
    ctx.fillStyle = COLORS.text;
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(pair[1], sx, y + 158);
  });

  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.accent;
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText("DISCOVERY LOG", x + 40, y + 198);

  const colW = 450;
  state.log.forEach((e, i) => {
    const col = i < 6 ? 0 : 1;
    const row = i % 6;
    const lx = x + 40 + col * (colW + 20);
    const ly = y + 220 + row * 52;
    ctx.fillStyle = hsla(e.hue, 55, 70, 1);
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(e.name, lx, ly);
    ctx.fillStyle = COLORS.dim;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText(`${e.className}  ·  ${(e.rarity || "").toUpperCase()}  ·  ${e.atmosphere}`, lx, ly + 16);
    ctx.fillStyle = COLORS.text;
    ctx.font = `400 12px ${FONT}`;
    const findLine = wrapText(ctx, e.find, colW - 24)[0];
    ctx.fillText(findLine, lx, ly + 32);
    ctx.fillStyle = COLORS.accent2;
    ctx.textAlign = "right";
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(`+${e.data}`, lx + colW - 8, ly);
    ctx.textAlign = "left";
  });

  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText("Press Enter to play again  ·  new sector", VIEW_W / 2, y + panelH - 32);
}

function drawPause(ctx) {
  ctx.fillStyle = "rgba(4, 8, 16, 0.35)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 42px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PAUSED", VIEW_W / 2, VIEW_H / 2);
  ctx.font = `400 16px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText("Press P to continue", VIEW_W / 2, VIEW_H / 2 + 36);
}

function drawVignette(ctx, state) {
  const g = ctx.createRadialGradient(
    VIEW_W / 2,
    VIEW_H / 2,
    VIEW_H * 0.35,
    VIEW_W / 2,
    VIEW_H / 2,
    VIEW_W * 0.72,
  );
  const danger = state.mode === "play" && state.hull < 28 ? 0.22 : 0;
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, danger ? "rgba(80, 8, 16, 0.5)" : COLORS.vignette);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawFuelGrace(ctx, state) {
  if (state.mode !== "play" || state.fuel > 0) return;
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.warn;
  ctx.font = `700 16px ${FONT}`;
  const left = Math.max(0, 5 - state.fuelEmptyTime);
  ctx.fillText(`TANKS DRY  ·  ${left.toFixed(1)}s of drift`, VIEW_W / 2, 96);
}

export function render(ctx, state) {
  const cam = cameraFromShip(state.ship);
  const t = state.simTime;
  drawBackground(ctx);
  drawStars(ctx, state.world, cam, t);
  drawNebulae(ctx, state.world, cam);
  for (const p of state.world.planets) drawPlanet(ctx, p, cam, t);
  for (const a of state.world.asteroids) drawAsteroid(ctx, a, cam);
  for (const c of state.world.caches) drawCache(ctx, c, cam, t);
  drawPulses(ctx, state.pulses, cam);
  drawShip(ctx, state.ship, cam, t);
  drawFloaters(ctx, state.floaters, cam);
  if (state.mode === "play" || state.mode === "paused") {
    drawNav(ctx, state, cam);
    drawScanPrompt(ctx, state, cam);
    drawHUD(ctx, state);
    drawFuelGrace(ctx, state);
  }
  drawVignette(ctx, state);
  if (state.mode === "title") drawTitle(ctx, state);
  if (state.mode === "won" || state.mode === "lost") drawEnd(ctx, state);
  if (state.mode === "paused") drawPause(ctx);
}

export { formatTime, worldToView };
