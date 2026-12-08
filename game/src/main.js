// NEON FUTSAL — browser loop, screenshot presets, sound hooks.
// The match logic lives in game.js (pure, DOM-free); this file only wires
// input, the animation frame loop and the ?shot= presets the screenshots
// use. The first frame is painted synchronously at load so a headless
// screenshot never catches a blank canvas.
import { PITCH } from './config.js';
import { createMatch, startMatch, step } from './game.js';
import { createInput, attachInput, clearEdges } from './input.js';
import { render } from './render.js';
import { playWhistle, playGoal } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';
const seed = Number(params.get('seed') || '1');

const input = attachInput(createInput(), canvas);
const state = createMatch(seed);

// ---- Screenshot presets: fixed, believable match states ----
function applyShot(name) {
  if (name === 'start') return; // title screen over the court
  startMatch(state);
  if (name === 'play') {
    // Mid-match: 1-0, 1:12 left, ball in midfield, log with two entries.
    state.scoreHome = 1;
    state.clock = 72;
    state.ball.x = PITCH.x + PITCH.w * 0.55;
    state.ball.y = PITCH.y + PITCH.h * 0.42;
    state.ball.vx = 60;
    state.ball.vy = -30;
    state.home[1].x = PITCH.x + PITCH.w * 0.5;
    state.home[1].y = PITCH.y + PITCH.h * 0.42;
    state.home[2].x = PITCH.x + PITCH.w * 0.36;
    state.home[2].y = PITCH.y + PITCH.h * 0.68;
    state.away[1].x = PITCH.x + PITCH.w * 0.62;
    state.away[1].y = PITCH.y + PITCH.h * 0.5;
    state.away[2].x = PITCH.x + PITCH.w * 0.7;
    state.away[2].y = PITCH.y + PITCH.h * 0.3;
    state.log = [
      'Kickoff! NEON STRIKERS vs ROOFTOP ROVERS.',
      'GOAL — NOVA #7 scores! 1–0',
      'COMET #8 shoots wide — keeper collects.',
    ];
  } else if (name === 'shoot') {
    // NOVA charging a power shot at the Rovers' goal, 1-1, 0:54 left.
    state.scoreHome = 1;
    state.scoreAway = 1;
    state.clock = 54;
    state.charge = 0.72;
    state.ball.x = PITCH.x + PITCH.w - 260;
    state.ball.y = PITCH.y + PITCH.h * 0.46;
    state.home[1].x = PITCH.x + PITCH.w - 300;
    state.home[1].y = PITCH.y + PITCH.h * 0.46;
    state.home[2].x = PITCH.x + PITCH.w * 0.55;
    state.home[2].y = PITCH.y + PITCH.h * 0.7;
    state.away[0].x = PITCH.x + PITCH.w - 56;
    state.away[0].y = PITCH.y + PITCH.h * 0.46;
    state.away[1].x = PITCH.x + PITCH.w - 200;
    state.away[1].y = PITCH.y + PITCH.h * 0.3;
    state.log = [
      'GOAL — NOVA #7 scores! 1–0',
      'GOAL — COMET #8 scores for the Rovers. 1–1',
      'NOVA #7 charges a power shot…',
    ];
  } else if (name === 'end') {
    // Full time: 3-2 to the Strikers, log tells the story.
    state.scoreHome = 3;
    state.scoreAway = 2;
    state.clock = 0;
    state.phase = 'end';
    state.banner = 'FULL TIME — NEON STRIKERS WIN';
    state.stats.shotsHome = 9;
    state.stats.shotsAway = 7;
    state.stats.saves = 4;
    state.log = [
      'GOAL — NOVA #7 scores! 1–0',
      'GOAL — COMET #8 scores for the Rovers. 1–1',
      'GOAL — JINX #9 from the edge! 2–1',
      'GOAL — COMET #8 again. 2–2',
      'GOAL — NOVA #7 wins it at the death! 3–2',
      'Full time: NEON STRIKERS 3–2 ROOFTOP ROVERS.',
    ];
  }
}

applyShot(shot);

// Paint the first frame synchronously: headless --screenshot can fire
// before the first animation frame, which used to leave a blank canvas.
render(ctx, state);

// ---- Main loop: fixed 1/60 steps, edges cleared after each step ----
let last = performance.now();
let acc = 0;
let prevScoreHome = state.scoreHome;
let prevScoreAway = state.scoreAway;
let prevPhase = state.phase;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= 1 / 60) {
    input._poll();
    step(state, input, 1 / 60);
    // Sound hooks on transitions.
    if (state.scoreHome !== prevScoreHome || state.scoreAway !== prevScoreAway) {
      playGoal();
      prevScoreHome = state.scoreHome;
      prevScoreAway = state.scoreAway;
    }
    if (state.phase !== prevPhase) {
      if (state.phase === 'play' && prevPhase === 'title') playWhistle();
      if (state.phase === 'end') playWhistle();
      prevPhase = state.phase;
    }
    clearEdges(input);
    acc -= 1 / 60;
  }
  render(ctx, state);
  requestAnimationFrame(frame);
}

// With a ?shot= preset the synchronous first paint IS the screenshot:
// the loop stays off so the composed state cannot drift before capture.
if (!shot) requestAnimationFrame(frame);
