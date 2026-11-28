// The sound of Lullock: a low lullaby pad that never hurries and only ever
// gets quieter, plus one soft chime each time a ring settles home. Everything
// is synthesized with WebAudio (no audio files, no network); the pad starts
// only after the player's first gesture, as browsers require, and a session
// that never begins stays silent.

import { PAD_GAIN_END, PAD_GAIN_START } from './config.js';

/** The pad's two voices: a low root and a soft fifth, both gentle triangles. */
const PAD_FREQUENCIES = [110.0, 164.81];

/** Chime notes, one per ring from the inside out: low, lower, lowest. */
const CHIME_FREQUENCIES = [659.25, 587.33, 523.25];

/** How long a settle chime is allowed to linger, in seconds. */
const CHIME_SECONDS = 3.5;

/**
 * Create the sound world. Nothing is audible until `begin()` runs from a user
 * gesture; before that the context does not even exist.
 */
export function createAudio() {
  let context = null;
  let master = null;
  let padFilter = null;
  let started = false;

  /** Build the context and start the pad, from the player's first gesture. */
  function begin() {
    if (started) return;
    started = true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = PAD_GAIN_START;
      padFilter = context.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 620;
      padFilter.connect(master);
      master.connect(context.destination);
      for (const frequency of PAD_FREQUENCIES) {
        const voice = context.createOscillator();
        voice.type = 'triangle';
        voice.frequency.value = frequency;
        voice.detune.value = frequency === PAD_FREQUENCIES[0] ? -4 : 3;
        const voiceGain = context.createGain();
        voiceGain.gain.value = 0.5;
        voice.connect(voiceGain);
        voiceGain.connect(padFilter);
        voice.start();
      }
      // A slow, barely-there swell: the pad breathes at the pace of the room.
      const swell = context.createOscillator();
      swell.type = 'sine';
      swell.frequency.value = 0.07;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.012;
      swell.connect(swellGain);
      swellGain.connect(master.gain);
      swell.start();
    } catch {
      context = null;
      master = null;
    }
  }

  /** Let the pad fade with the dusk: dusk 0 is the full hush, dusk 1 a whisper. */
  function setDusk(dusk) {
    if (!context || !master) return;
    const target = PAD_GAIN_START + (PAD_GAIN_END - PAD_GAIN_START) * dusk;
    master.gain.setTargetAtTime(target, context.currentTime, 1.2);
  }

  /** One soft chime for a settled ring: a sine that arrives and lets go slowly. */
  function chime(ringIndex) {
    if (!context || !master) return;
    try {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = CHIME_FREQUENCIES[ringIndex] ?? CHIME_FREQUENCIES[0];
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + CHIME_SECONDS);
      voice.connect(gain);
      gain.connect(master);
      voice.start(now);
      voice.stop(now + CHIME_SECONDS + 0.1);
    } catch {
      // A chime that cannot sound is a silence, never an error the player sees.
    }
  }

  return { begin, setDusk, chime };
}
