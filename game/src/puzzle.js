// The puzzle itself: three rings around a sleeping moon, each carrying one
// firefly light. Turn a ring until its light rests at the top of the dial,
// where the moonbeam waits. A ring that settles stays settled — the night only
// ever deepens — and when all three lights are home, the session closes on
// three slow breaths. There is no score, no timer and no way to fail.

import {
  BREATH_COUNT,
  BREATH_DELAY,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  DUSK_PER_RING,
  DUSK_TIME_SECONDS,
  DUSK_TIME_SHARE,
  EASE_RATE,
  MAX_TURN_SPEED,
  RINGS,
  SETTLE_TOLERANCE,
  SNAP_STEP,
  STEP,
} from './config.js';
import { range } from './random.js';

/** Phases of one session, in the order they arrive. */
export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_GOODNIGHT = 'goodnight';

/** Events the world hands back each step, for sound and announcements. */
export const EVENT_NONE = 0;
export const EVENT_SETTLED = 1;
export const EVENT_BREATH = 2;
export const EVENT_GOODNIGHT = 4;

/** Wrap an angle to (-PI, PI]. */
function wrapAngle(angle) {
  let wrapped = angle % (2 * Math.PI);
  if (wrapped > Math.PI) wrapped -= 2 * Math.PI;
  if (wrapped <= -Math.PI) wrapped += 2 * Math.PI;
  return wrapped;
}

/** The nearest rest angle (a multiple of SNAP_STEP) to `angle`. */
function nearestSnap(angle) {
  return Math.round(angle / SNAP_STEP) * SNAP_STEP;
}

/** Create the puzzle: rings start scattered, the moonbeam waits at the top. */
export function createPuzzle(random) {
  const rings = RINGS.map((ring) => ({
    radius: ring.radius,
    trail: ring.trail,
    hue: ring.hue,
    label: ring.label,
    // Home is the top of the dial (angle 0); the light starts far from it.
    angle: range(random, Math.PI * 0.6, Math.PI * 1.4) * (random() < 0.5 ? -1 : 1),
    settled: false,
    // A slow personal drift, so no two rings ever feel identical.
    drift: range(random, -0.02, 0.02),
  }));
  return {
    rings,
    phase: PHASE_TITLE,
    dusk: 0,
    elapsed: 0,
    breathElapsed: 0,
    breathPhaseTime: 0,
    breathsDone: 0,
    selected: 1,
    dragging: -1,
    dragLastAngle: 0,
  };
}

/** The dusk now: settled rings carry most of it, time alone a small share. */
export function duskOf(puzzle) {
  const settled = puzzle.rings.filter((ring) => ring.settled).length;
  const byRings = settled * DUSK_PER_RING * (1 - DUSK_TIME_SHARE);
  const byTime = Math.min(puzzle.elapsed / DUSK_TIME_SECONDS, 1) * DUSK_TIME_SHARE;
  return Math.min(byRings + byTime, 1);
}

/** Which breath the cue is on, and whether it is breathing in or out. */
export function breathOf(puzzle) {
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const within = puzzle.breathElapsed % cycle;
  const breathIndex = Math.floor(puzzle.breathElapsed / cycle);
  const breathingIn = within < BREATH_IN_SECONDS;
  const progress = breathingIn ? within / BREATH_IN_SECONDS : (within - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  return { breathIndex, breathingIn, progress };
}

/** Begin the session from the title screen. */
export function beginSession(puzzle) {
  if (puzzle.phase === PHASE_TITLE) puzzle.phase = PHASE_PLAY;
}

/** Start over after goodnight: the same night, dealt fresh. */
export function resetSession(puzzle, random) {
  const fresh = createPuzzle(random);
  puzzle.rings = fresh.rings;
  puzzle.phase = PHASE_PLAY;
  puzzle.dusk = 0;
  puzzle.elapsed = 0;
  puzzle.breathElapsed = 0;
  puzzle.breathPhaseTime = 0;
  puzzle.breathsDone = 0;
  puzzle.selected = 1;
  puzzle.dragging = -1;
}

/**
 * Turn the selected ring by `delta` radians (keyboard): slowly, and never
 * past its rest while it is still turning. A settled ring does not move.
 */
export function nudgeRing(puzzle, delta) {
  const ring = puzzle.rings[puzzle.selected];
  if (!ring || ring.settled || puzzle.phase !== PHASE_PLAY) return;
  const capped = Math.max(-MAX_TURN_SPEED * STEP * 4, Math.min(MAX_TURN_SPEED * STEP * 4, delta));
  ring.angle = wrapAngle(ring.angle + capped);
}

/** Take hold of a ring for dragging; returns true when a ring was caught. */
export function grabRing(puzzle, ringIndex, pointerAngle) {
  if (puzzle.phase !== PHASE_PLAY) return false;
  const ring = puzzle.rings[ringIndex];
  if (!ring || ring.settled) return false;
  puzzle.dragging = ringIndex;
  puzzle.dragLastAngle = pointerAngle;
  puzzle.selected = ringIndex;
  return true;
}

/** Follow the pointer while dragging, capped at the gentle maximum speed. */
export function dragRing(puzzle, pointerAngle) {
  if (puzzle.dragging < 0 || puzzle.phase !== PHASE_PLAY) return;
  const ring = puzzle.rings[puzzle.dragging];
  if (!ring || ring.settled) return;
  let delta = wrapAngle(pointerAngle - puzzle.dragLastAngle);
  const maxStep = MAX_TURN_SPEED * STEP * 4;
  delta = Math.max(-maxStep, Math.min(maxStep, delta));
  ring.angle = wrapAngle(ring.angle + delta);
  puzzle.dragLastAngle = pointerAngle;
}

/** Let go of the ring being dragged. */
export function releaseRing(puzzle) {
  puzzle.dragging = -1;
}

/**
 * Advance the puzzle one fixed step. Rings drift almost imperceptibly, a
 * released ring eases toward its nearest rest, and a light that comes home
 * settles: it snaps softly to the top, the night deepens, and when the third
 * light is home the breathing cue begins after a short pause.
 */
export function stepPuzzle(puzzle, onSettled) {
  let events = EVENT_NONE;
  if (puzzle.phase === PHASE_PLAY) puzzle.elapsed += STEP;
  // During the closing breath the night finishes deepening to full dark.
  const baseDusk = duskOf(puzzle);
  puzzle.dusk = puzzle.phase === PHASE_PLAY || puzzle.phase === PHASE_TITLE
    ? baseDusk
    : Math.min(1, baseDusk + puzzle.breathElapsed * 0.005);

  for (let index = 0; index < puzzle.rings.length; index += 1) {
    const ring = puzzle.rings[index];
    if (ring.settled) continue;
    ring.angle = wrapAngle(ring.angle + ring.drift * STEP);
    if (puzzle.dragging === index) continue;
    // Ease toward the nearest rest angle, gently, never in a jump.
    const target = nearestSnap(ring.angle);
    const diff = wrapAngle(target - ring.angle);
    ring.angle = wrapAngle(ring.angle + diff * Math.min(1, EASE_RATE * STEP));
    // Home is the top of the dial: a light that drifts within tolerance settles.
    if (Math.abs(wrapAngle(ring.angle)) <= SETTLE_TOLERANCE) {
      ring.angle = 0;
      ring.settled = true;
      events |= EVENT_SETTLED;
      if (onSettled) onSettled(index);
      puzzle.dusk = duskOf(puzzle);
    }
  }

  if (puzzle.phase === PHASE_PLAY && puzzle.rings.every((ring) => ring.settled)) {
    puzzle.phase = PHASE_BREATH;
    puzzle.breathPhaseTime = 0;
    puzzle.breathElapsed = 0;
    puzzle.breathsDone = 0;
    events |= EVENT_BREATH;
  }

  if (puzzle.phase === PHASE_BREATH) {
    puzzle.breathPhaseTime += STEP;
    if (puzzle.breathPhaseTime >= BREATH_DELAY) {
      puzzle.breathElapsed += STEP;
      const total = BREATH_COUNT * (BREATH_IN_SECONDS + BREATH_OUT_SECONDS);
      if (puzzle.breathElapsed >= total) {
        puzzle.phase = PHASE_GOODNIGHT;
        events |= EVENT_GOODNIGHT;
      }
    }
  }
  return events;
}
