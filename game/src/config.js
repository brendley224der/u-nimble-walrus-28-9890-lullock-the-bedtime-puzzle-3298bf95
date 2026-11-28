// Lullock's constants: one calm palette, one slow pace, one session shape.
// Nothing here is a score, a timer or a fail state: the numbers only say how
// slowly the rings turn, how gently the night deepens, and how long a breath is.

/** Fixed step for the world, in seconds. */
export const STEP = 1 / 60;

/** The three rings, innermost first: radius in dial units, trail length, voice. */
export const RINGS = [
  { radius: 112, trail: 1.9, hue: 42, label: 'inner' },
  { radius: 168, trail: 2.6, hue: 36, label: 'middle' },
  { radius: 224, trail: 3.3, hue: 30, label: 'outer' },
];

/** Ring band half-width, in dial units. */
export const RING_HALF_WIDTH = 15;

/** How far, in radians, a light may sit from the top and still settle home. */
export const SETTLE_TOLERANCE = 0.12;

/** The fastest a ring is ever allowed to turn, radians per second: a slow walk. */
export const MAX_TURN_SPEED = 0.9;

/** How quickly a released ring eases toward its nearest rest angle. */
export const EASE_RATE = 1.4;

/** Rest angles are every 30 degrees: a released ring always finds a soft stop. */
export const SNAP_STEP = Math.PI / 6;

/** Dusk gained per settled ring (three rings carry the night from 0 to 1). */
export const DUSK_PER_RING = 1 / 3;

/** The small share of dusk that arrives with time alone, over four minutes. */
export const DUSK_TIME_SHARE = 0.15;
export const DUSK_TIME_SECONDS = 240;

/** The pause, in seconds, between the last ring settling and the breathing cue. */
export const BREATH_DELAY = 1.6;

/** One slow breath: seconds in, seconds out, and how many breaths close a session. */
export const BREATH_IN_SECONDS = 5;
export const BREATH_OUT_SECONDS = 5;
export const BREATH_COUNT = 3;

/** The lullaby pad's gain at dusk 0 and at dusk 1: the sound quiets as the night deepens. */
export const PAD_GAIN_START = 0.085;
export const PAD_GAIN_END = 0.018;

/** Palette: a low-contrast dusk that stays readable as it darkens. */
export const PALETTE = {
  skyTop: '#2c3358',
  skyBottom: '#141a33',
  skyTopDim: '#141828',
  skyBottomDim: '#070912',
  moon: '#f2dfae',
  moonGlow: '#e8cf8e',
  ring: '#8d94b8',
  ringSettled: '#d9c48a',
  beam: '#d9c48a',
  text: '#e6e2d4',
  textDim: '#a9aec9',
  star: '#dfe4f5',
  breath: '#cbb98a',
};
