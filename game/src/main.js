// Boot and the one loop: input is read every frame, the puzzle advances in
// fixed 1/60 s steps, and the renderer paints what is there. The session moves
// through four phases: title, play, the breathing cue, and goodnight.
//
// ?seed=N fixes the night's stars and starting angles. ?shot=start|play|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  EVENT_BREATH,
  EVENT_GOODNIGHT,
  EVENT_SETTLED,
  PHASE_GOODNIGHT,
  PHASE_TITLE,
  beginSession,
  createPuzzle,
  resetSession,
  stepPuzzle,
} from './puzzle.js';
import { ACTION_BEGIN, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const puzzle = createPuzzle(random);
const audio = createAudio();
const renderer = createRenderer(canvas, createRandom(seed ^ 0x9e3779b9));

function runShot(name) {
  stageShot(name, puzzle);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer, puzzle);
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  // Screen readers (and anyone watching the page's text) hear the phase
  // changes and each light coming home.
  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_BEGIN) {
      audio.begin();
      if (puzzle.phase === PHASE_TITLE) {
        beginSession(puzzle);
        announce('Lullock. Turn the rings until each light rests at the top.');
      } else if (puzzle.phase === PHASE_GOODNIGHT) {
        resetSession(puzzle, createRandom(Math.floor(Math.random() * 4294967296)));
        announce('A new night. Turn the rings until each light rests at the top.');
      }
    }
    while (accumulator >= STEP) {
      const events = stepPuzzle(puzzle, (ringIndex) => {
        audio.chime(ringIndex);
        const settled = puzzle.rings.filter((ring) => ring.settled).length;
        announce(settled === 3 ? 'All three lights are home. Breathe with the circle.' : `A light is home. ${settled} of 3.`);
      });
      audio.setDusk(puzzle.dusk);
      if (events & EVENT_BREATH) announce('All three lights are home. Breathe with the circle.');
      if (events & EVENT_GOODNIGHT) announce('Goodnight. The night is yours now.');
      accumulator -= STEP;
      time += STEP;
    }
    renderer.draw(puzzle, time);
  }

  // Leaving the tab does nothing harsh: there is no timer to lose and no
  // score to keep, so the night simply waits for the player to return.
  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
