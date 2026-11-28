// The screenshot scenes behind ?shot=start|play|end. Each one stages the real
// puzzle at a point a real session passes through — the title before a first
// turn, the night half deepened with two lights home, and the closing breath
// in the dark — so the frame is what the game truly looks like at that moment,
// and the same seed always gives the same frame.

import { PHASE_BREATH, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';

/** How far into the breathing cue the end scene sits, in seconds. */
const END_BREATH_SECONDS = 2.5;

/**
 * Set `puzzle` to the named scene (start, play or end; any other name is
 * start) and return the phase to draw over it.
 */
export function stageShot(name, puzzle) {
  if (name === 'play') {
    puzzle.phase = PHASE_PLAY;
    puzzle.rings[0].angle = 0;
    puzzle.rings[0].settled = true;
    puzzle.rings[1].angle = 0;
    puzzle.rings[1].settled = true;
    puzzle.rings[2].angle = 0.9;
    puzzle.rings[2].settled = false;
    puzzle.selected = 2;
    puzzle.elapsed = 95;
    puzzle.dusk = 0.66;
    return PHASE_PLAY;
  }
  if (name === 'end') {
    puzzle.phase = PHASE_BREATH;
    for (const ring of puzzle.rings) {
      ring.angle = 0;
      ring.settled = true;
    }
    puzzle.dusk = 1;
    puzzle.breathPhaseTime = 10;
    puzzle.breathElapsed = END_BREATH_SECONDS;
    return PHASE_BREATH;
  }
  puzzle.phase = PHASE_TITLE;
  puzzle.dusk = 0;
  return PHASE_TITLE;
}
