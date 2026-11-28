// The look of Lullock: one canvas, painted in soft dusk colours. The sky
// deepens with the dusk, stars come out as the light goes down, the moon
// sleeps in the middle, and three rings turn their firefly lights toward the
// moonbeam at the top. Nothing flashes, nothing hurries.

import { PALETTE, RING_HALF_WIDTH } from './config.js';
import { BREATH_COUNT } from './config.js';
import { PHASE_BREATH, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE, breathOf } from './puzzle.js';
import { range } from './random.js';

/** Stars scattered across the sky, seeded so a seed always shows the same night. */
function makeStars(random, count) {
  const stars = [];
  for (let index = 0; index < count; index += 1) {
    stars.push({
      x: random(),
      y: random() * 0.98,
      size: range(random, 0.6, 1.9),
      twinkle: range(random, 0.2, 0.7),
      phase: range(random, 0, Math.PI * 2),
    });
  }
  return stars;
}

/** Blend two hex colours by `amount` (0 keeps the first, 1 takes the second). */
function blend(first, second, amount) {
  const a = Number.parseInt(first.slice(1), 16);
  const b = Number.parseInt(second.slice(1), 16);
  const mix = (shift) => {
    const x = (a >> shift) & 0xff;
    const y = (b >> shift) & 0xff;
    return Math.round(x + (y - x) * amount);
  };
  return `rgb(${mix(16)}, ${mix(8)}, ${mix(0)})`;
}

/** Create the renderer for a canvas: sizing, stars, and the one draw call. */
export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const stars = makeStars(random, 130);
  let width = 0;
  let height = 0;
  let scale = 1;

  /** Fit the canvas to its window, keeping the drawing crisp. */
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = Math.min(width, height) / 640;
  }
  resize();
  window.addEventListener('resize', resize);

  /** The dial's centre, in screen pixels. */
  function centre() {
    return { x: width / 2, y: height / 2 - 10 * scale };
  }

  /** An angle on the dial (0 = the top) as a screen point on a ring. */
  function pointOnRing(angle, radius) {
    const c = centre();
    const a = angle - Math.PI / 2;
    return { x: c.x + Math.cos(a) * radius * scale, y: c.y + Math.sin(a) * radius * scale };
  }

  function drawSky(dusk, time) {
    const top = blend(PALETTE.skyTop, PALETTE.skyTopDim, dusk);
    const bottom = blend(PALETTE.skyBottom, PALETTE.skyBottomDim, dusk);
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    // Stars come out as the night deepens, and twinkle very slowly.
    for (const star of stars) {
      const glow = 0.25 + dusk * 0.75;
      const twinkle = 0.75 + 0.25 * Math.sin(time * star.twinkle + star.phase);
      context.globalAlpha = glow * twinkle * 0.9;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x * width, star.y * height, star.size * scale, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(dusk, time) {
    const c = centre();
    const radius = 46 * scale;
    const breathe = 1 + 0.02 * Math.sin(time * 0.4);
    const glow = context.createRadialGradient(c.x, c.y, radius * 0.4, c.x, c.y, radius * 2.6);
    glow.addColorStop(0, PALETTE.moonGlow + '55');
    glow.addColorStop(1, PALETTE.moonGlow + '00');
    context.fillStyle = glow;
    context.fillRect(c.x - radius * 3, c.y - radius * 3, radius * 6, radius * 6);
    // A crescent moon, asleep: two closed eyes and a soft mouth.
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(c.x, c.y, radius * breathe, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = blend(PALETTE.skyTop, PALETTE.skyTopDim, dusk);
    context.beginPath();
    context.arc(c.x + radius * 0.55, c.y - radius * 0.18, radius * 0.86, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#5c5238';
    context.lineWidth = 1.6 * scale;
    context.lineCap = 'round';
    for (const eye of [-0.32, 0.28]) {
      context.beginPath();
      context.arc(c.x + eye * radius, c.y - radius * 0.12, radius * 0.16, Math.PI * 0.15, Math.PI * 0.85);
      context.stroke();
    }
    context.beginPath();
    context.arc(c.x + radius * 0.02, c.y + radius * 0.3, radius * 0.14, Math.PI * 0.2, Math.PI * 0.8);
    context.stroke();
  }

  function drawBeam(dusk) {
    // The moonbeam: a small diamond at the top of the dial, where lights rest.
    const c = centre();
    const outer = 224 + RING_HALF_WIDTH + 26;
    const top = { x: c.x, y: c.y - outer * scale };
    const size = 9 * scale;
    context.fillStyle = PALETTE.beam;
    context.globalAlpha = 0.55 + dusk * 0.45;
    context.beginPath();
    context.moveTo(top.x, top.y - size);
    context.lineTo(top.x + size * 0.7, top.y);
    context.lineTo(top.x, top.y + size);
    context.lineTo(top.x - size * 0.7, top.y);
    context.closePath();
    context.fill();
    context.globalAlpha = 1;
  }

  function drawRing(ring, dusk, time, selected) {
    const c = centre();
    const radius = ring.radius * scale;
    const settled = ring.settled;
    const base = settled ? PALETTE.ringSettled : PALETTE.ring;
    // The band itself, brighter while it is the one being turned.
    context.strokeStyle = base;
    context.globalAlpha = selected ? 0.95 : settled ? 0.85 : 0.55;
    context.lineWidth = 2 * scale;
    context.beginPath();
    context.arc(c.x, c.y, radius, 0, Math.PI * 2);
    context.stroke();
    // The firefly's trail: a fading arc behind the light.
    const trailAlpha = 0.35 + dusk * 0.25;
    for (let step = 0; step < 14; step += 1) {
      const behind = (step / 14) * ring.trail;
      const point = pointOnRing(ring.angle - behind, ring.radius);
      context.globalAlpha = trailAlpha * (1 - step / 14) * (settled ? 1 : 0.7);
      context.fillStyle = `hsl(${ring.hue} 70% 72%)`;
      context.beginPath();
      context.arc(point.x, point.y, (5 - step * 0.22) * scale, 0, Math.PI * 2);
      context.fill();
    }
    // The light itself: warm, round, and gently pulsing.
    const light = pointOnRing(ring.angle, ring.radius);
    const pulse = 1 + 0.12 * Math.sin(time * 1.1 + ring.radius);
    const glow = context.createRadialGradient(light.x, light.y, 1, light.x, light.y, 22 * scale * pulse);
    glow.addColorStop(0, `hsl(${ring.hue} 85% 78% / 0.9)`);
    glow.addColorStop(1, `hsl(${ring.hue} 85% 78% / 0)`);
    context.globalAlpha = 1;
    context.fillStyle = glow;
    context.fillRect(light.x - 24 * scale, light.y - 24 * scale, 48 * scale, 48 * scale);
    context.fillStyle = `hsl(${ring.hue} 90% 82%)`;
    context.beginPath();
    context.arc(light.x, light.y, 6.5 * scale * pulse, 0, Math.PI * 2);
    context.fill();
    // A settled light wears a soft halo at the top, so the eye can count them.
    if (settled) {
      context.strokeStyle = PALETTE.ringSettled;
      context.globalAlpha = 0.8;
      context.lineWidth = 1.4 * scale;
      context.beginPath();
      context.arc(light.x, light.y, 12 * scale, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
    context.globalAlpha = 1;
  }

  function drawHint(puzzle) {
    const settled = puzzle.rings.filter((ring) => ring.settled).length;
    const line = settled === 0
      ? 'turn the rings — rest each light at the top'
      : settled < 3
        ? `${settled} light${settled === 1 ? '' : 's'} home — the night is deepening`
        : 'all three lights are home';
    context.fillStyle = PALETTE.textDim;
    context.font = `${Math.round(17 * scale + 4)}px Georgia, serif`;
    context.textAlign = 'center';
    context.fillText(line, width / 2, height - 34);
  }

  function drawTitle(dusk, time) {
    context.textAlign = 'center';
    context.fillStyle = PALETTE.text;
    context.font = `300 ${Math.round(64 * scale + 10)}px Georgia, serif`;
    context.fillText('Lullock', width / 2, height * 0.16);
    context.fillStyle = PALETTE.textDim;
    context.font = `italic ${Math.round(19 * scale + 4)}px Georgia, serif`;
    context.fillText('the bedtime puzzle that dims you to sleep', width / 2, height * 0.16 + 34);
    const glow = 0.6 + 0.4 * Math.sin(time * 0.8);
    context.globalAlpha = glow;
    context.fillStyle = PALETTE.text;
    context.font = `${Math.round(17 * scale + 4)}px Georgia, serif`;
    context.fillText('click, or press space, to begin — no hurry', width / 2, height - 34);
    context.globalAlpha = 1;
  }

  function drawBreath(puzzle) {
    const c = centre();
    const { breathIndex, breathingIn, progress } = breathOf(puzzle);
    const ease = breathingIn ? progress : 1 - progress;
    const smooth = ease * ease * (3 - 2 * ease);
    const radius = (34 + smooth * 56) * scale;
    // The breathing circle, drawn clear of the dial's lights and words: it
    // grows and shrinks around the sleeping moon, and its pace is the pace.
    context.fillStyle = PALETTE.breath;
    context.globalAlpha = 0.07;
    context.beginPath();
    context.arc(c.x, c.y, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.breath;
    context.globalAlpha = 0.95;
    context.lineWidth = 2.2 * scale;
    context.beginPath();
    context.arc(c.x, c.y, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 0.3;
    context.lineWidth = 1.2 * scale;
    context.beginPath();
    context.arc(c.x, c.y, radius * 0.8, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    // The words sit below the dial, where nothing crosses them.
    context.fillStyle = PALETTE.text;
    context.textAlign = 'center';
    context.font = `300 ${Math.round(30 * scale + 6)}px Georgia, serif`;
    context.fillText(breathingIn ? 'breathe in…' : 'breathe out…', width / 2, height - 96);
    context.fillStyle = PALETTE.textDim;
    context.font = `${Math.round(16 * scale + 4)}px Georgia, serif`;
    const left = BREATH_COUNT - breathIndex;
    context.fillText(left === 1 ? 'one slow breath left' : `${left} slow breaths`, width / 2, height - 66);
  }

  function drawGoodnight() {
    // The words sit below the dial, where the three home lights stay visible.
    context.textAlign = 'center';
    context.fillStyle = PALETTE.text;
    context.font = `300 ${Math.round(44 * scale + 8)}px Georgia, serif`;
    context.fillText('goodnight.', width / 2, height - 100);
    context.fillStyle = PALETTE.textDim;
    context.font = `italic ${Math.round(18 * scale + 4)}px Georgia, serif`;
    context.fillText('the night is yours now — sleep well', width / 2, height - 68);
    context.fillStyle = PALETTE.text;
    context.font = `${Math.round(16 * scale + 4)}px Georgia, serif`;
    context.fillText('click, or press space, to begin again', width / 2, height - 34);
  }

  function drawVignette(dusk) {
    // The last of the dimming: a soft dark edge that gathers as the night deepens.
    const gradient = context.createRadialGradient(
      width / 2, height / 2, Math.min(width, height) * 0.32,
      width / 2, height / 2, Math.max(width, height) * 0.75,
    );
    gradient.addColorStop(0, 'rgba(4, 6, 16, 0)');
    gradient.addColorStop(1, `rgba(4, 6, 16, ${0.25 + dusk * 0.45})`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  }

  /**
   * Paint one frame of the session: sky, stars, moon, beam, rings, then the
   * words the phase calls for, and the vignette that gathers the dark.
   */
  function draw(puzzle, time) {
    const dusk = puzzle.dusk;
    drawSky(dusk, time);
    drawMoon(dusk, time);
    drawBeam(dusk);
    for (let index = 0; index < puzzle.rings.length; index += 1) {
      drawRing(puzzle.rings[index], dusk, time, puzzle.selected === index && puzzle.phase === PHASE_PLAY);
    }
    if (puzzle.phase === PHASE_TITLE) drawTitle(dusk, time);
    else if (puzzle.phase === PHASE_PLAY) drawHint(puzzle);
    else if (puzzle.phase === PHASE_BREATH) drawBreath(puzzle);
    else if (puzzle.phase === PHASE_GOODNIGHT) drawGoodnight();
    drawVignette(dusk);
  }

  return { draw, resize, centre, pointOnRing };
}
