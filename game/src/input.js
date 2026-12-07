import { VIEW_H, VIEW_W } from "./config.js";

const GAME_CODES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ShiftLeft",
  "ShiftRight",
  "KeyE",
  "KeyM",
  "KeyP",
  "Enter",
  "Space",
]);

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const mouse = {
    x: VIEW_W / 2,
    y: VIEW_H / 2,
    down: false,
    clicked: false,
  };

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    mouse.x = ((event.clientX - rect.left) / w) * VIEW_W;
    mouse.y = ((event.clientY - rect.top) / h) * VIEW_H;
  }

  window.addEventListener("keydown", (event) => {
    if (GAME_CODES.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    down.add(event.code);
    pressed.add(event.code);
  });

  window.addEventListener("keyup", (event) => {
    down.delete(event.code);
  });

  window.addEventListener("blur", () => {
    down.clear();
  });

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      toView(event);
      mouse.down = true;
      mouse.clicked = true;
      canvas.setPointerCapture?.(event.pointerId);
    },
    { passive: true },
  );

  canvas.addEventListener(
    "pointermove",
    (event) => {
      toView(event);
    },
    { passive: true },
  );

  canvas.addEventListener(
    "pointerup",
    (event) => {
      toView(event);
      mouse.down = false;
    },
    { passive: true },
  );

  return {
    mouse,
    isDown(code) {
      return down.has(code);
    },
    consume(code) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
    consumeClick() {
      if (mouse.clicked) {
        mouse.clicked = false;
        return true;
      }
      return false;
    },
    thrustingVector() {
      let x = 0;
      let y = 0;
      if (down.has("ArrowLeft") || down.has("KeyA")) x -= 1;
      if (down.has("ArrowRight") || down.has("KeyD")) x += 1;
      if (down.has("ArrowUp") || down.has("KeyW")) y -= 1;
      if (down.has("ArrowDown") || down.has("KeyS")) y += 1;
      const len = Math.hypot(x, y);
      if (len === 0) return { x: 0, y: 0, active: false };
      return { x: x / len, y: y / len, active: true };
    },
    braking() {
      return down.has("ShiftLeft") || down.has("ShiftRight");
    },
    scanning() {
      return down.has("KeyE");
    },
  };
}
