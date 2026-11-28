// A small seeded random source, so the same seed always deals the same night:
// the same stars, the same starting angles, the same firefly trails.

/** Mulberry32: a tiny deterministic generator from a 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from the generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of an array from the generator. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
