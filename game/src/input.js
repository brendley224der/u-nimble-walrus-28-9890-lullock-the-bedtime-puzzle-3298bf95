// Input: pointer and keyboard, both slow on purpose. A ring is caught by
// pressing on its band and turned by dragging around the dial; the arrow keys
// turn the selected ring a little at a time, and 1, 2, 3 choose a ring.
// Space or a click begins the session, and begins it again after goodnight.

import { RING_HALF_WIDTH, RINGS } from './config.js';
import { dragRing, grabRing, nudgeRing, releaseRing } from './puzzle.js';

/** Action bits the loop reads each frame. */
export const ACTION_BEGIN = 1;
export const ACTION_LEFT = 2;
export const ACTION_RIGHT = 4;

/** The pointer angle around the dial centre, where 0 is the top. */
function pointerAngle(clientX, clientY, centre) {
  return Math.atan2(clientY - centre.y, clientX - centre.x) + Math.PI / 2;
}

/** Which ring band a point falls on, or -1 when it falls on none. */
function ringAt(clientX, clientY, centre, scale) {
  const distance = Math.hypot(clientX - centre.x, clientY - centre.y);
  for (let index = 0; index < RINGS.length; index += 1) {
    const radius = RINGS[index].radius * scale;
    if (Math.abs(distance - radius) <= (RING_HALF_WIDTH + 8) * scale) return index;
  }
  return -1;
}

/**
 * Wire the canvas up: pointer drags turn rings, keys turn the selected one,
 * and every press reports the actions the loop should act on.
 */
export function createInput(canvas, renderer, puzzle) {
  let actions = 0;
  let pointerDown = false;

  function dialScale() {
    return Math.min(window.innerWidth, window.innerHeight) / 640;
  }

  canvas.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    canvas.setPointerCapture(event.pointerId);
    const centre = renderer.centre();
    const ring = ringAt(event.clientX, event.clientY, centre, dialScale());
    if (ring >= 0) {
      grabRing(puzzle, ring, pointerAngle(event.clientX, event.clientY, centre));
    } else {
      // A press anywhere else is a wish to begin, or to begin again.
      actions |= ACTION_BEGIN;
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointerDown) return;
    const centre = renderer.centre();
    dragRing(puzzle, pointerAngle(event.clientX, event.clientY, centre));
  });

  function endPointer() {
    pointerDown = false;
    releaseRing(puzzle);
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'ArrowLeft') {
      actions |= ACTION_LEFT;
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      actions |= ACTION_RIGHT;
      event.preventDefault();
    } else if (event.key === '1' || event.key === '2' || event.key === '3') {
      const index = Number(event.key) - 1;
      if (!puzzle.rings[index].settled) puzzle.selected = index;
    }
  });

  /** The arrows nudge the selected ring: a small turn, once per key press. */
  function applyHeldKeys() {
    if (actions & ACTION_LEFT) nudgeRing(puzzle, -0.09);
    if (actions & ACTION_RIGHT) nudgeRing(puzzle, 0.09);
  }

  /** Take the actions gathered since the last frame, and clear them. */
  function takeActions() {
    applyHeldKeys();
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { takeActions };
}
